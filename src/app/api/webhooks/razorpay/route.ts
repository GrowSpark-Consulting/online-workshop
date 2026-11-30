import { createHash } from "node:crypto";
import { after, NextResponse } from "next/server";
import { syncRegistrationToCrm } from "@/lib/crm-sync";
import { getStore, type Registration } from "@/lib/db";
import { logger } from "@/lib/logger";
import { verifyWebhookSignature, type RazorpayPayment } from "@/lib/razorpay";
import { confirmPayment, markUnpaid } from "@/lib/registration-service";

export const dynamic = "force-dynamic";

type WebhookBody = {
  event: string;
  payload: {
    payment?: { entity: RazorpayPayment & { notes?: Record<string, string> } };
    order?: { entity: { id: string; notes?: Record<string, string> } };
  };
};

/**
 * Razorpay webhook – the source of truth for payment confirmation.
 * Configure in Razorpay Dashboard → Webhooks with events:
 *   payment.captured, payment.authorized, payment.failed, order.paid
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !verifyWebhookSignature(raw, signature)) {
    logger.warn("Webhook: invalid signature");
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // Idempotency: Razorpay may deliver the same event more than once.
  const eventId = req.headers.get("x-razorpay-event-id") ?? createHash("sha256").update(raw).digest("hex");
  const store = getStore();
  if (!(await store.claimWebhookEvent(eventId))) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const body = JSON.parse(raw) as WebhookBody;
    const payment = body.payload.payment?.entity;
    const orderId = payment?.order_id ?? body.payload.order?.entity.id;
    const notesRegId = payment?.notes?.registration_id ?? body.payload.order?.entity.notes?.registration_id;

    let reg: Registration | null = orderId ? await store.findByOrderId(orderId) : null;
    if (!reg && notesRegId) reg = await store.get(notesRegId);
    if (!reg) {
      logger.warn("Webhook: no registration for event", { event: body.event, orderId });
      return NextResponse.json({ ok: true, ignored: true });
    }

    switch (body.event) {
      case "payment.captured":
      case "payment.authorized":
      case "order.paid":
        if (payment) await confirmPayment(reg, payment, `webhook:${body.event}`);
        break;
      case "payment.failed":
        if (payment) await markUnpaid(reg.id, "payment_failed", payment.error_description ?? "Payment failed", payment.id);
        break;
      default:
        logger.debug("Webhook: unhandled event", { event: body.event });
    }

    const regId = reg.id;
    after(() => syncRegistrationToCrm(regId));
    logger.info("Webhook processed", { event: body.event, registrationId: reg.id, eventId });
    return NextResponse.json({ ok: true });
  } catch (err) {
    // Release the event so Razorpay's automatic retry can process it again.
    await store.releaseWebhookEvent(eventId).catch(() => undefined);
    logger.error("Webhook processing failed", { eventId, err });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
