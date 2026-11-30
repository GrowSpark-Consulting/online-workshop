import "server-only";
import { getStore, type PaymentStatus, type Registration } from "@/lib/db";
import { logger } from "@/lib/logger";
import {
  capturePayment,
  fetchOrderPayments,
  fetchPayment,
  type RazorpayPayment,
} from "@/lib/razorpay";

/** Applies a change and queues a CRM sync of the new state. */
export function withChange(cur: Registration, patch: Partial<Registration>): Registration {
  return {
    ...cur,
    ...patch,
    version: cur.version + 1,
    updatedAt: new Date().toISOString(),
    crmSyncStatus: "pending",
    crmSyncAttempts: 0,
    crmNextAttemptAt: null,
  };
}

/**
 * Marks a registration as paid. Idempotent: a registration that is already
 * paid is left untouched, so webhook retries and the checkout callback can
 * both call this safely.
 */
export async function markPaid(registrationId: string, paymentId: string, source: string) {
  let changed = false;
  const reg = await getStore().update(registrationId, (cur) => {
    if (cur.status === "paid") return null;
    changed = true;
    return withChange(cur, {
      status: "paid",
      razorpayPaymentId: paymentId,
      paymentFailureReason: null,
      paidAt: new Date().toISOString(),
    });
  });
  if (changed) logger.info("Registration marked as paid", { registrationId, paymentId, source });
  return { reg, changed };
}

/** Records a non-paid outcome. Never downgrades a paid registration. */
export async function markUnpaid(
  registrationId: string,
  status: Exclude<PaymentStatus, "paid" | "pending_payment">,
  reason: string | null,
  paymentId?: string | null,
) {
  return getStore().update(registrationId, (cur) => {
    if (cur.status === "paid") return null;
    if (cur.status === status && cur.paymentFailureReason === reason) return null;
    return withChange(cur, {
      status,
      paymentFailureReason: reason?.slice(0, 300) ?? null,
      razorpayPaymentId: paymentId ?? cur.razorpayPaymentId,
    });
  });
}

/**
 * Confirms a payment directly with Razorpay's API (never trusting the browser):
 * checks order id, amount and currency, captures if only authorised, and marks
 * the registration paid once Razorpay reports it captured.
 */
export async function confirmPayment(reg: Registration, payment: RazorpayPayment, source: string) {
  if (payment.order_id !== reg.razorpayOrderId) {
    logger.warn("Payment does not belong to registration order", { registrationId: reg.id, paymentId: payment.id });
    return reg.status;
  }
  if (payment.amount !== reg.amountPaise || payment.currency !== reg.currency) {
    logger.error("Payment amount/currency mismatch", {
      registrationId: reg.id,
      paymentId: payment.id,
      amount: payment.amount,
      currency: payment.currency,
    });
    return reg.status;
  }

  let p = payment;
  if (p.status === "authorized") {
    try {
      p = await capturePayment(p.id, reg.amountPaise, reg.currency);
    } catch (err) {
      // It may have been auto-captured in the meantime – re-read it.
      logger.warn("Capture failed, re-fetching payment", { paymentId: p.id, err });
      p = await fetchPayment(p.id);
    }
  }

  if (p.status === "captured") {
    const { reg: updated } = await markPaid(reg.id, p.id, source);
    return updated?.status ?? "paid";
  }
  if (p.status === "authorized") {
    await markUnpaid(reg.id, "payment_processing", "Payment authorised, awaiting capture", p.id);
    return "payment_processing" as const;
  }
  if (p.status === "failed") {
    await markUnpaid(reg.id, "payment_failed", p.error_description ?? "Payment failed", p.id);
    return "payment_failed" as const;
  }
  return reg.status;
}

/** Checks Razorpay for any successful payment on the registration's order. */
export async function reconcileWithRazorpay(reg: Registration) {
  if (!reg.razorpayOrderId || reg.status === "paid") return reg.status;
  const { items } = await fetchOrderPayments(reg.razorpayOrderId);
  const best =
    items.find((p) => p.status === "captured") ?? items.find((p) => p.status === "authorized") ?? null;
  if (!best) return reg.status;
  return confirmPayment(reg, best, "reconcile");
}
