import "server-only";
import { crmConfig } from "@/config/crm";
import { offerOfRegistration } from "@/config/offers";
import type { Registration } from "@/lib/db";
import { env } from "@/lib/env";

/** Thrown for Google Sheets sync failures; always retryable via the CRM queue. */
export class SheetSyncError extends Error {
  constructor(
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "SheetSyncError";
  }
}

/** "2026-11-30 22:10:05" in India time */
function ist(iso: string | null) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  return d.toISOString().slice(0, 19).replace("T", " ");
}

export function buildSheetRecord(r: Registration) {
  const offer = offerOfRegistration(r);
  return {
    registrationId: r.id,
    registeredAt: ist(r.createdAt),
    fullName: r.fullName,
    phone: r.phone,
    email: r.email,
    businessName: r.businessName,
    industry: r.industry,
    city: r.city,
    // Include the workshop date so rows from different dates are easy to tell apart.
    eventName: r.eventDate ? `${r.eventName} – ${r.eventDate}` : r.eventName,
    fee: String(r.amountPaise / 100),
    paymentStatus: crmConfig.paymentStatusLabels[r.status],
    razorpayOrderId: r.razorpayOrderId ?? "",
    razorpayPaymentId: r.razorpayPaymentId ?? "",
    paidAt: ist(r.paidAt),
    leadSource: offer.sheetLeadSource,
    updatedAt: ist(r.updatedAt),
    // The website sends the email (Resend) and reports when.
    confirmationEmailSentAt: ist(r.confirmationEmailSentAt ?? null),
    topic: r.topic ?? "",
  };
}

/**
 * Sheet tab and columns for a registration. The Apps Script writes exactly
 * these headers and values, so adding or renaming a column here needs no
 * script change. Column A must stay "Registration ID" (rows are matched on it).
 */
export function buildSheetRow(r: Registration) {
  const offer = offerOfRegistration(r);
  const rec = buildSheetRecord(r);
  const columns: [string, string][] = [
    ["Registration ID", rec.registrationId],
    ["Registered At (IST)", rec.registeredAt],
    ["Full Name", rec.fullName],
    ["Phone", rec.phone],
    ["Email", rec.email],
    ["Business Name", rec.businessName],
    ["Industry", rec.industry],
    ["City", rec.city],
    [offer.id === "workshop" ? "Event" : "Service", rec.eventName],
    ["Fee (₹)", rec.fee],
    ["Payment Status", rec.paymentStatus],
    ["Razorpay Order ID", rec.razorpayOrderId],
    ["Razorpay Payment ID", rec.razorpayPaymentId],
    ["Paid At (IST)", rec.paidAt],
    ["Lead Source", rec.leadSource],
    ["Last Updated (IST)", rec.updatedAt],
    ["Confirmation Email Sent (IST)", rec.confirmationEmailSentAt],
  ];
  if (offer.askTopic) columns.push(["Discussion Topic", rec.topic]);
  return {
    sheet: offer.sheetTab,
    headers: columns.map(([h]) => h),
    values: columns.map(([, v]) => v),
  };
}

/**
 * Sends the registration to the Google Apps Script web app attached to the
 * sheet (scripts/google-apps-script/Code.gs), which inserts or updates the
 * row keyed by Registration ID.
 */
export async function upsertSheetRow(r: Registration) {
  const { url, secret } = env.gsheet;
  if (!url || !secret) throw new SheetSyncError("Google Sheet sync is not configured");

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // "row" (tab + headers + values) is used by the current Code.gs; "record" keeps
    // older script versions working until the script is updated.
    body: JSON.stringify({ secret, row: buildSheetRow(r), record: buildSheetRecord(r) }),
    redirect: "follow", // Apps Script answers via a redirect to googleusercontent.com
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });
  const text = await res.text();
  let json: { ok?: boolean; error?: string; action?: string; row?: number } = {};
  try {
    json = JSON.parse(text);
  } catch {
    throw new SheetSyncError(`Google Sheet returned a non-JSON response (HTTP ${res.status}). Check the web app deployment and access ("Anyone").`, text.slice(0, 300));
  }
  if (!res.ok || !json.ok) {
    throw new SheetSyncError(`Google Sheet sync failed: ${json.error ?? `HTTP ${res.status}`}`, json);
  }
  return { action: json.action ?? "upsert", row: json.row };
}
