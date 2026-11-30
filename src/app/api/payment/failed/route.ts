import { after } from "next/server";
import { z } from "zod";
import { syncRegistrationToCrm } from "@/lib/crm-sync";
import { getStore } from "@/lib/db";
import { logger } from "@/lib/logger";
import { markUnpaid } from "@/lib/registration-service";
import { clientIp, isSameOrigin, jsonError, jsonOk, rateLimit } from "@/lib/request";

export const dynamic = "force-dynamic";

const schema = z.object({
  registrationId: z.uuid(),
  orderId: z.string().min(1).max(64),
  outcome: z.enum(["failed", "cancelled"]),
  description: z.string().max(300).optional(),
  paymentId: z.string().max(64).optional(),
});

/**
 * Records a failed or cancelled checkout reported by the browser. This can only
 * ever set a NON-paid status and never overrides a confirmed payment.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Invalid request origin.");
  if (!rateLimit(`failed:${clientIp(req)}`, 30, 10 * 60_000)) return jsonError(429, "Too many requests.");

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Invalid request.");
  const { registrationId, orderId, outcome, description, paymentId } = parsed.data;

  const reg = await getStore().get(registrationId);
  if (!reg || reg.razorpayOrderId !== orderId) return jsonError(400, "Unknown registration.");

  const updated = await markUnpaid(
    registrationId,
    outcome === "cancelled" ? "payment_cancelled" : "payment_failed",
    description ?? (outcome === "cancelled" ? "Checkout closed by user" : "Payment failed"),
    paymentId ?? null,
  );
  logger.info("Checkout outcome recorded", { registrationId, outcome });
  after(() => syncRegistrationToCrm(registrationId));
  return jsonOk({ status: updated?.status ?? reg.status });
}
