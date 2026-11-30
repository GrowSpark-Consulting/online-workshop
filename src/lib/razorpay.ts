import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

const API = "https://api.razorpay.com/v1";

export class RazorpayError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = "RazorpayError";
  }
}

function authHeader() {
  const { keyId, keySecret } = env.razorpay;
  if (!keyId || !keySecret) throw new RazorpayError("Razorpay keys are not configured", 500);
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) {
    throw new RazorpayError(json?.error?.description ?? `Razorpay ${method} ${path} failed`, res.status, json);
  }
  return json;
}

export type RazorpayOrder = {
  id: string;
  amount: number;
  amount_paid: number;
  currency: string;
  receipt: string;
  status: "created" | "attempted" | "paid";
  notes: Record<string, string>;
};

export type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  error_description?: string | null;
  error_reason?: string | null;
  email?: string;
  contact?: string;
};

export function createOrder(params: {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes: Record<string, string>;
}) {
  return call<RazorpayOrder>("POST", "/orders", {
    amount: params.amountPaise,
    currency: params.currency,
    receipt: params.receipt.slice(0, 40),
    notes: params.notes,
  });
}

export const fetchOrder = (orderId: string) => call<RazorpayOrder>("GET", `/orders/${encodeURIComponent(orderId)}`);

export const fetchPayment = (paymentId: string) =>
  call<RazorpayPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);

export const fetchOrderPayments = (orderId: string) =>
  call<{ items: RazorpayPayment[] }>("GET", `/orders/${encodeURIComponent(orderId)}/payments`);

/** Captures an authorised payment (only needed if auto-capture is disabled in Razorpay). */
export const capturePayment = (paymentId: string, amountPaise: number, currency: string) =>
  call<RazorpayPayment>("POST", `/payments/${encodeURIComponent(paymentId)}/capture`, {
    amount: amountPaise,
    currency,
  });

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Verifies the checkout handler signature: HMAC_SHA256(order_id|payment_id, key_secret). */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const secret = env.razorpay.keySecret;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Verifies X-Razorpay-Signature on the raw webhook body. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = env.razorpay.webhookSecret;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
