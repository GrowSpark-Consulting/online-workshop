import "server-only";
import { crmConfig, type CrmFieldKey } from "@/config/crm";
import { eventConfig } from "@/config/event";
import { offerOfRegistration } from "@/config/offers";
import { getStore, type Registration } from "@/lib/db";
import { sendConfirmationEmail } from "@/lib/email";
import { isEmailConfigured, isGsheetConfigured, isZohoConfigured } from "@/lib/env";
import { upsertSheetRow } from "@/lib/gsheet";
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

/** "30 Nov 2026, 7:25 PM IST" */
function istText(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }) + " IST";
}

/** Human-readable summary for Zoho's standard Description field. */
export function crmDescription(r: Registration) {
  const offer = offerOfRegistration(r);
  return [
    offer.id === "workshop"
      ? `Workshop: ${r.eventName}${r.eventDate ? ` – ${r.eventDate}` : ""}`
      : `Service: ${r.eventName} (${[offer.schedule.duration, offer.schedule.format].filter(Boolean).join(", ")})`,
    `${offer.id === "workshop" ? "Registration" : "Consultation"} fee: ₹${r.amountPaise / 100}`,
    `Payment status: ${crmConfig.paymentStatusLabels[r.status]}`,
    r.paidAt ? `Paid at: ${istText(r.paidAt)}` : null,
    r.razorpayPaymentId ? `Razorpay payment ID: ${r.razorpayPaymentId}` : null,
    r.razorpayOrderId ? `Razorpay order ID: ${r.razorpayOrderId}` : null,
    `Industry: ${r.industry}`,
    r.topic ? `Wants to discuss: ${r.topic}` : null,
    `Registered at: ${istText(r.createdAt)}`,
    `Registration ID: ${r.id}`,
    `Source: ${offer.sheetLeadSource}`,
  ]
    .filter(Boolean)
    .join("\n");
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
    leadSource: offerOfRegistration(r).zohoLeadSource,
    description: crmDescription(r),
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

/** Syncs one registration to the Google Sheet and/or Zoho CRM. Safe to call concurrently and repeatedly. */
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

  const useSheet = isGsheetConfigured();
  const useZoho = isZohoConfigured();
  const needsEmail = reg.status === "paid" && !reg.confirmationEmailSentAt;
  const useEmail = needsEmail && isEmailConfigured();
  if (needsEmail && !useEmail) logger.warn("RESEND_API_KEY not set – confirmation email not sent", { registrationId: id });
  if (!useSheet && !useZoho && !useEmail) {
    logger.warn("No CRM destination configured (Google Sheet / Zoho) – registration kept in queue", { registrationId: id });
    await store.update(id, (cur) => ({
      ...cur,
      crmNextAttemptAt: new Date(Date.now() + 30 * 60_000).toISOString(),
      crmLastError: "No CRM destination configured",
    }));
    return;
  }

  const version = reg.version;
  let current: Registration = reg;
  try {
    // 1. Confirmation email (once). A failure doesn't stop the sheet/CRM sync;
    //    it is re-thrown afterwards so the queue retries the email.
    let emailError: unknown = null;
    if (useEmail) {
      try {
        const sent = await sendConfirmationEmail(current);
        const sentAt = new Date().toISOString();
        // Not a registration change: no version bump, so it doesn't trigger another sync loop.
        current =
          (await store.update(id, (cur) => ({ ...cur, confirmationEmailSentAt: sentAt, confirmationEmailId: sent.id }))) ??
          current;
        logger.info("Confirmation email sent", { registrationId: id, emailId: sent.id, to: maskEmail(reg.email) });
      } catch (err) {
        emailError = err;
      }
    }

    // 2. Google Sheet and Zoho upserts are both idempotent, so retrying both after
    //    a partial failure never creates duplicates.
    if (useSheet) {
      const sheet = await upsertSheetRow(current);
      logger.info("Google Sheet sync ok", { registrationId: id, action: sheet.action, row: sheet.row, status: reg.status });
    }
    const zoho = useZoho ? await upsertRecord(buildCrmRecord(current)) : null;
    if (emailError) throw emailError;
    const after = await store.update(id, (cur) => ({
      ...cur,
      crmRecordId: zoho?.id ?? cur.crmRecordId,
      ...(cur.version === version
        ? { crmSyncStatus: "synced" as const, crmSyncedVersion: version, crmSyncAttempts: 0, crmNextAttemptAt: null, crmLastError: null }
        : {}),
    }));
    if (zoho) logger.info("Zoho CRM sync ok", { registrationId: id, crmId: zoho.id, action: zoho.action, status: reg.status });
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
