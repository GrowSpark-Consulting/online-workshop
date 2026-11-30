import "server-only";
import { crmConfig, type CrmFieldKey } from "@/config/crm";
import { eventConfig } from "@/config/event";
import { getStore, type Registration } from "@/lib/db";
import { isZohoConfigured } from "@/lib/env";
import { logger, maskEmail } from "@/lib/logger";
import { upsertRecord, ZohoError } from "@/lib/zoho";

/** Zoho DateTime format in IST, e.g. 2027-03-14T10:30:00+05:30 */
function toZohoDateTime(iso: string) {
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  return `${d.toISOString().slice(0, 19)}+05:30`;
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  if (parts.length === 1) return { first: "", last: parts[0] };
  return { first: parts.slice(0, -1).join(" "), last: parts[parts.length - 1] };
}

export function buildCrmRecord(r: Registration): Record<string, unknown> {
  const { first, last } = splitName(r.fullName);
  const values: Record<CrmFieldKey, unknown> = {
    firstName: first || undefined,
    lastName: last,
    email: r.email,
    phone: r.phone,
    company: r.businessName,
    industry: r.industry,
    city: r.city,
    eventName: r.eventName,
    registrationFee: r.amountPaise / 100,
    paymentStatus: crmConfig.paymentStatusLabels[r.status],
    razorpayOrderId: r.razorpayOrderId ?? undefined,
    razorpayPaymentId: r.razorpayPaymentId ?? undefined,
    registrationDate: toZohoDateTime(r.createdAt),
    paidDate: r.paidAt ? toZohoDateTime(r.paidAt) : undefined,
    leadSource: crmConfig.leadSourceValue,
  };
  const record: Record<string, unknown> = {};
  if (r.crmRecordId) record.id = r.crmRecordId;
  for (const [key, apiName] of Object.entries(crmConfig.fields) as [CrmFieldKey, string | null][]) {
    if (apiName && values[key] !== undefined) record[apiName] = values[key];
  }
  return record;
}

function backoffMs(attempt: number) {
  return Math.min(2 ** attempt * 60_000, 6 * 3600_000); // 2m, 4m, 8m … capped at 6h
}

const inflight = new Map<string, Promise<void>>();

/** Syncs one registration to Zoho CRM. Safe to call concurrently and repeatedly. */
export function syncRegistrationToCrm(id: string): Promise<void> {
  const existing = inflight.get(id);
  if (existing) return existing.then(() => syncRegistrationToCrm(id));
  const run = doSync(id).finally(() => inflight.delete(id));
  inflight.set(id, run);
  return run;
}

async function doSync(id: string, depth = 0): Promise<void> {
  const store = getStore();
  const reg = await store.get(id);
  if (!reg || reg.crmSyncStatus !== "pending") return;

  if (!isZohoConfigured()) {
    logger.warn("Zoho CRM not configured – registration kept in CRM queue", { registrationId: id });
    await store.update(id, (cur) => ({
      ...cur,
      crmNextAttemptAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      crmLastError: "Zoho CRM not configured",
    }));
    return;
  }

  const version = reg.version;
  try {
    const result = await upsertRecord(buildCrmRecord(reg));
    const after = await store.update(id, (cur) => ({
      ...cur,
      crmRecordId: result.id,
      ...(cur.version === version
        ? { crmSyncStatus: "synced" as const, crmSyncedVersion: version, crmSyncAttempts: 0, crmNextAttemptAt: null, crmLastError: null }
        : {}),
    }));
    logger.info("CRM sync ok", { registrationId: id, crmId: result.id, action: result.action, status: reg.status });
    // The registration changed while we were syncing (e.g. payment confirmed) – sync again.
    if (after && after.crmSyncStatus === "pending" && depth < 3) await doSync(id, depth + 1);
  } catch (err) {
    const retryable = !(err instanceof ZohoError) || err.retryable;
    const updated = await store.update(id, (cur) => {
      const attempts = cur.crmSyncAttempts + 1;
      const giveUp = !retryable || attempts >= crmConfig.maxSyncAttempts;
      return {
        ...cur,
        crmSyncAttempts: attempts,
        crmSyncStatus: giveUp ? "failed" : "pending",
        crmNextAttemptAt: giveUp ? null : new Date(Date.now() + backoffMs(attempts)).toISOString(),
        crmLastError: (err as Error).message.slice(0, 500),
      };
    });
    logger.error("CRM sync failed", {
      registrationId: id,
      email: maskEmail(reg.email),
      attempts: updated?.crmSyncAttempts,
      willRetry: updated?.crmSyncStatus === "pending",
      err,
      details: err instanceof ZohoError ? err.details : undefined,
    });
  }
}

/** Processes due CRM jobs. Called by the cron endpoint and opportunistically after requests. */
export async function processCrmQueue(limit = 20) {
  const due = await getStore().listCrmDue(new Date().toISOString(), limit);
  for (const reg of due) await syncRegistrationToCrm(reg.id);
  return { processed: due.length, event: eventConfig.slug };
}
