import { after } from "next/server";
import { z } from "zod";
import { syncRegistrationToCrm } from "@/lib/crm-sync";
import { getStore } from "@/lib/db";
import { logger } from "@/lib/logger";
import { fetchPayment, verifyCheckoutSignature } from "@/lib/razorpay";
import { confirmPayment } from "@/lib/registration-service";
import { clientIp, isSameOrigin, jsonError, jsonOk, rateLimit } from "@/lib/request";

export const dynamic = "force-dynamic";

const schema = z.object({
  registrationId: z.uuid(),
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().min(1).max(256),
});

/**
 * Called by the browser after Razorpay Checkout reports success.
 * We verify the signature AND re-fetch the payment from Razorpay's API before
 * marking anything as paid — the browser callback alone is never trusted.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Invalid request origin.");
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 10 * 60_000)) return jsonError(429, "Too many requests.");

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Invalid payment details.");
  const { registrationId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const reg = await getStore().get(registrationId);
  if (!reg || reg.razorpayOrderId !== razorpay_order_id) {
    logger.warn("Verify: order/registration mismatch", { registrationId, orderId: razorpay_order_id });
    return jsonError(400, "Payment does not match this registration.");
  }
  if (reg.status === "paid") return jsonOk({ status: "paid", registrationId });

  if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    logger.warn("Verify: invalid checkout signature", { registrationId, paymentId: razorpay_payment_id });
    return jsonError(400, "Payment verification failed.");
  }

  try {
    const payment = await fetchPayment(razorpay_payment_id);
    const status = await confirmPayment(reg, payment, "checkout-verify");
    after(() => syncRegistrationToCrm(registrationId));
    return jsonOk({ status, registrationId });
  } catch (err) {
    logger.error("Verify: could not confirm payment with Razorpay", { registrationId, err });
    // The webhook will still confirm it – tell the client to show a pending state.
    return jsonOk({ status: "payment_processing", registrationId });
  }
}
