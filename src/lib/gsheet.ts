import "server-only";
import { crmConfig } from "@/config/crm";
import { eventConfig, priceLabel } from "@/config/event";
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
    leadSource: crmConfig.leadSourceValue,
    updatedAt: ist(r.updatedAt),
    // Not stored in sheet columns: used by the Apps Script for the confirmation email.
    event: {
      name: r.eventName,
      organiser: eventConfig.organiser,
      date: r.eventDate ?? eventConfig.schedule.date,
      time: eventConfig.schedule.time,
      format: eventConfig.schedule.format,
      duration: eventConfig.schedule.duration,
      priceLabel,
      whatsappUrl: eventConfig.whatsappCommunityUrl,
      siteUrl: env.siteUrl,
    },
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
    body: JSON.stringify({ secret, record: buildSheetRecord(r) }),
    redirect: "follow", // Apps Script answers via a redirect to googleusercontent.com
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
  });
  const text = await res.text();
  let json: {
    ok?: boolean;
    error?: string;
    action?: string;
    row?: number;
    email?: "sent" | "already_sent" | "failed" | "not_applicable";
    emailError?: string;
  } = {};
  try {
    json = JSON.parse(text);
  } catch {
    throw new SheetSyncError(`Google Sheet returned a non-JSON response (HTTP ${res.status}). Check the web app deployment and access ("Anyone").`, text.slice(0, 300));
  }
  if (!res.ok || !json.ok) {
    throw new SheetSyncError(`Google Sheet sync failed: ${json.error ?? `HTTP ${res.status}`}`, json);
  }
  // The row is saved, but the confirmation email could not be sent (e.g. Gmail daily
  // quota). Fail this sync so the queue retries; the script never emails twice.
  if (json.email === "failed") {
    throw new SheetSyncError(`Confirmation email failed: ${json.emailError ?? "unknown error"}`, json);
  }
  return { action: json.action ?? "upsert", row: json.row, email: json.email };
}
