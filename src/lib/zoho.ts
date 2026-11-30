import "server-only";
import { crmConfig } from "@/config/crm";
import { env } from "@/lib/env";

/** Thrown for Zoho failures; `retryable` tells the queue whether to try again. */
export class ZohoError extends Error {
  constructor(
    message: string,
    public retryable: boolean,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ZohoError";
  }
}

let tokenCache: { token: string; expiresAt: number } | null = null;
let tokenInflight: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const { clientId, clientSecret, refreshToken, accountsUrl } = env.zoho;
  if (!clientId || !clientSecret || !refreshToken) throw new ZohoError("Zoho CRM is not configured", false);

  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
  });
  const res = await fetch(`${accountsUrl}/oauth/v2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !json.access_token) {
    // invalid_client / invalid_code are configuration problems, but we still retry
    // later so registrations sync once credentials are fixed.
    throw new ZohoError(`Zoho token refresh failed: ${json.error ?? res.status}`, true, json);
  }
  tokenCache = { token: json.access_token, expiresAt: Date.now() + ((json.expires_in ?? 3600) - 120) * 1000 };
  return json.access_token;
}

async function getAccessToken(force = false) {
  if (!force && tokenCache && tokenCache.expiresAt > Date.now()) return tokenCache.token;
  tokenInflight ??= refreshAccessToken().finally(() => {
    tokenInflight = null;
  });
  return tokenInflight;
}

type UpsertResponse = {
  data?: Array<{
    code: string;
    status: string;
    message: string;
    action?: "insert" | "update";
    details?: { id?: string; [k: string]: unknown };
  }>;
  code?: string;
  message?: string;
};

/** Insert-or-update a record using Zoho's duplicate check (Email / Phone). */
export async function upsertRecord(record: Record<string, unknown>): Promise<{ id: string; action: string }> {
  const url = `${env.zoho.apiDomain}/crm/${env.zoho.apiVersion}/${crmConfig.module}/upsert`;
  const payload = JSON.stringify({
    data: [record],
    duplicate_check_fields: crmConfig.duplicateCheckFields,
    trigger: ["workflow"],
  });

  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAccessToken(attempt > 0);
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Zoho-oauthtoken ${token}`, "Content-Type": "application/json" },
      body: payload,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const json = (await res.json().catch(() => ({}))) as UpsertResponse;

    if (res.status === 401 && attempt === 0) {
      tokenCache = null;
      continue; // token expired/revoked – refresh once and retry
    }
    if (res.status === 429 || res.status >= 500) {
      throw new ZohoError(`Zoho API ${res.status}`, true, json);
    }
    const item = json.data?.[0];
    if (res.ok && item?.code === "SUCCESS" && item.details?.id) {
      return { id: item.details.id, action: item.action ?? "upsert" };
    }
    // Validation errors (e.g. missing custom field, bad picklist) need a config fix,
    // but retrying later is harmless and lets data flow once the CRM is fixed.
    throw new ZohoError(`Zoho upsert failed: ${item?.code ?? json.code ?? res.status} ${item?.message ?? json.message ?? ""}`.trim(), true, json);
  }
  throw new ZohoError("Zoho upsert failed after token refresh", true);
}
