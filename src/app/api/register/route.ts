import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { eventConfig } from "@/config/event";
import { getOffer, offerAmountPaise } from "@/config/offers";
import { processCrmQueue, syncRegistrationToCrm } from "@/lib/crm-sync";
import { getStore, type Registration } from "@/lib/db";
import { env, isRazorpayConfigured } from "@/lib/env";
import { logger, maskEmail } from "@/lib/logger";
import { blocksRebooking, currentEditionKey, editionKeysToMatch } from "@/lib/edition";
import { createOrder, fetchOrder } from "@/lib/razorpay";
import { reconcileWithRazorpay, withChange } from "@/lib/registration-service";
import { clientIp, isSameOrigin, jsonError, jsonOk, rateLimit } from "@/lib/request";
import { flattenErrors, normaliseIndianMobile, registrationSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Invalid request origin.");
  const ip = clientIp(req);
  if (!rateLimit(`register:${ip}`, 10, 10 * 60_000)) {
    return jsonError(429, "Too many attempts. Please wait a few minutes and try again.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Invalid request.");
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(422, "Please correct the highlighted fields.", { fieldErrors: flattenErrors(parsed.error) });
  }
  const input = parsed.data;
  const email = input.email.toLowerCase();
  const phone = normaliseIndianMobile(input.phone)!;
  const industry = input.industry === "Other" ? `Other – ${input.industryOther}` : input.industry;
  const offer = getOffer(input.offer);
  const amountInPaise = offerAmountPaise(offer);
  const store = getStore();
  const now = new Date().toISOString();

  try {
    // ── 1. Save (or update) the registration BEFORE any payment step ──────────
    let reg = await store.findByContact(editionKeysToMatch(offer), email, phone);

    if (reg && reg.status !== "paid" && reg.razorpayOrderId && isRazorpayConfigured()) {
      // A previous attempt may have succeeded (e.g. webhook not yet received).
      const existingId = reg.id;
      try {
        await reconcileWithRazorpay(reg);
        reg = await store.get(existingId);
      } catch (err) {
        logger.warn("Reconcile before retry failed", { registrationId: existingId, err });
      }
    }

    // An older paid consultation doesn't block a new booking (offer.rebookAfterDays).
    if (reg?.status === "paid" && !blocksRebooking(offer, reg.paidAt)) reg = null;

    if (reg?.status === "paid") {
      const paidId = reg.id;
      after(() => syncRegistrationToCrm(paidId));
      return jsonOk({ alreadyRegistered: true, registrationId: paidId });
    }

    const details = {
      fullName: input.fullName,
      email,
      phone,
      businessName: input.businessName,
      industry,
      city: input.city,
      topic: offer.askTopic && input.topic ? input.topic : null,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
    };

    if (reg) {
      reg = (await store.update(reg.id, (cur) => withChange(cur, details)))!;
    } else {
      const fresh: Registration = {
        id: randomUUID(),
        eventSlug: currentEditionKey(offer),
        eventDate: offer.schedule.date,
        eventName: offer.name,
        offerId: offer.id,
        ...details,
        amountPaise: amountInPaise,
        currency: offer.currency,
        status: "pending_payment",
        razorpayOrderId: null,
        razorpayPaymentId: null,
        paymentFailureReason: null,
        checkoutAttempts: 0,
        paidAt: null,
        version: 1,
        crmSyncStatus: "pending",
        crmSyncedVersion: 0,
        crmRecordId: null,
        crmSyncAttempts: 0,
        crmNextAttemptAt: null,
        crmLastError: null,
        createdAt: now,
        updatedAt: now,
      };
      await store.insert(fresh);
      reg = fresh;
      logger.info("Registration created", { registrationId: reg.id, email: maskEmail(email) });
    }

    // CRM record is created/updated as soon as the form is submitted.
    const regId = reg.id;
    after(async () => {
      await syncRegistrationToCrm(regId);
      await processCrmQueue(5); // opportunistically drain any backlog
    });

    if (!isRazorpayConfigured()) {
      logger.error("Razorpay is not configured – cannot start checkout", { registrationId: reg.id });
      return jsonError(503, "Online payment is temporarily unavailable. Your details are saved — our team will contact you.", {
        registrationId: reg.id,
      });
    }

    // ── 2. Create (or reuse) the Razorpay order server-side ───────────────────
    let orderId = reg.razorpayOrderId;
    if (orderId && reg.amountPaise === amountInPaise) {
      // Re-using the same order prevents paying twice for one registration.
      const order = await fetchOrder(orderId).catch(() => null);
      if (!order || order.status === "paid" || order.amount !== amountInPaise) orderId = null;
    } else {
      orderId = null;
    }

    if (!orderId) {
      const order = await createOrder({
        amountPaise: amountInPaise,
        currency: offer.currency,
        receipt: `${offer.receiptPrefix}_${reg.id.replace(/-/g, "").slice(0, 32)}`,
        notes: { registration_id: reg.id, event: currentEditionKey(offer) },
      });
      orderId = order.id;
      logger.info("Razorpay order created", { registrationId: reg.id, orderId });
    }

    const finalOrderId = orderId;
    reg = (await store.update(reg.id, (cur) =>
      withChange(cur, {
        razorpayOrderId: finalOrderId,
        amountPaise: amountInPaise,
        currency: offer.currency,
        status: "pending_payment",
        checkoutAttempts: cur.checkoutAttempts + 1,
      }),
    ))!;

    return jsonOk({
      registrationId: reg.id,
      keyId: env.razorpay.keyId,
      order: { id: finalOrderId, amount: amountInPaise, currency: offer.currency },
      prefill: { name: reg.fullName, email: reg.email, contact: reg.phone },
      eventName: offer.name,
      offer: offer.id,
      organiser: eventConfig.organiser,
    });
  } catch (err) {
    logger.error("Registration failed", { err, email: maskEmail(email) });
    return jsonError(500, `We couldn't start your ${offer.noun === "workshop" ? "registration" : "booking"}. Please try again in a moment.`);
  }
}
