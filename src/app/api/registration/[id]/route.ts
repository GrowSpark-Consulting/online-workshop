import { after } from "next/server";
import { z } from "zod";
import { getOffer, offerForKey } from "@/config/offers";
import { syncRegistrationToCrm } from "@/lib/crm-sync";
import { getStore } from "@/lib/db";
import { isRazorpayConfigured } from "@/lib/env";
import { logger } from "@/lib/logger";
import { reconcileWithRazorpay } from "@/lib/registration-service";
import { clientIp, jsonError, jsonOk, rateLimit } from "@/lib/request";

export const dynamic = "force-dynamic";

/** Returns the payment status of a registration (minimal data, no PII beyond first name). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return jsonError(404, "Not found.");
  if (!rateLimit(`status:${clientIp(req)}`, 120, 10 * 60_000)) return jsonError(429, "Too many requests.");

  const store = getStore();
  let reg = await store.get(id);
  if (!reg) return jsonError(404, "Not found.");

  // If confirmation is still pending, ask Razorpay directly (covers delayed webhooks).
  if (reg.status === "payment_processing" && isRazorpayConfigured()) {
    try {
      const before = reg.status;
      await reconcileWithRazorpay(reg);
      reg = (await store.get(id)) ?? reg;
      if (reg.status !== before) after(() => syncRegistrationToCrm(id));
    } catch (err) {
      logger.warn("Status reconcile failed", { registrationId: id, err });
    }
  }

  return jsonOk({
    status: reg.status,
    firstName: reg.fullName.split(/\s+/)[0],
    eventName: reg.eventName,
    offer: (reg.offerId ? getOffer(reg.offerId) : offerForKey(reg.eventSlug)).id,
    paidAt: reg.paidAt,
  });
}
