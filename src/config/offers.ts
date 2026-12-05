import { eventConfig, type Faq } from "@/config/event";

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  OFFERS – everything people can pay for on this site.
 *
 *  Each offer has its own page, price, confirmation wording, email, Google
 *  Sheet tab and Zoho lead source, but they share the same form, Razorpay
 *  payment, database, email and CRM pipeline.
 *
 *   • workshop      → /              (content in src/config/event.ts)
 *   • consultation  → /consultation  (content below)
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type OfferId = "workshop" | "consultation";

export type Offer = {
  id: OfferId;
  /** Page path. */
  path: string;
  /** Prefix of the key stored with each registration (see src/lib/edition.ts). */
  keyPrefix: string;
  name: string;
  /** Short noun used in sentences: "workshop", "consultation". */
  noun: string;
  priceInr: number;
  currency: "INR";
  /** Verb on buttons: "Register" / "Book". */
  ctaVerb: string;
  /** Shown as chips and in the confirmation email; null = hidden. */
  schedule: { date: string | null; time: string | null; format: string | null; duration: string | null };
  /** Text for when the time is arranged after booking (consultations). */
  schedulingNote: string | null;
  whatsappCommunityUrl: string | null;
  /**
   * A paid booking blocks a new one with the same email/phone for this many
   * days (consultation). null = per workshop date instead (see edition.ts).
   */
  rebookAfterDays: number | null;
  /** Ask "What would you like to discuss?" on the form. */
  askTopic: boolean;
  /** Google Sheet tab for this offer's rows. */
  sheetTab: string;
  /** "Lead Source" column in the sheet. */
  sheetLeadSource: string;
  /** Zoho Lead Source picklist value (must already exist in Zoho). */
  zohoLeadSource: string;
  /** Prefix for Razorpay receipts (max ~8 chars). */
  receiptPrefix: string;
  confirmation: {
    heading: string;
    body: string;
    alreadyHeading: string;
    alreadyBody: string;
    nextStep: string;
  };
};

export const offers: Record<OfferId, Offer> = {
  workshop: {
    id: "workshop",
    path: "/",
    keyPrefix: eventConfig.slug,
    name: eventConfig.name,
    noun: "workshop",
    priceInr: eventConfig.priceInr,
    currency: eventConfig.currency,
    ctaVerb: "Register",
    schedule: eventConfig.schedule,
    schedulingNote: null,
    whatsappCommunityUrl: eventConfig.whatsappCommunityUrl,
    rebookAfterDays: null,
    askTopic: false,
    sheetTab: "Workshop",
    sheetLeadSource: "Business Scaling Lab Landing Page",
    zohoLeadSource: "Internal Seminar",
    receiptPrefix: "bsl",
    confirmation: {
      heading: "Your Registration Is Confirmed!",
      body: "Your registration for {name} has been successfully completed and your payment of {price} has been received.",
      alreadyHeading: "You're Already Registered!",
      alreadyBody:
        "We found an existing paid registration for {name} with this email address or phone number, so you don't need to pay again.",
      nextStep:
        "The {organiser} team will share the workshop details with you using the email address and phone number you provided. Please keep an eye on your inbox.",
    },
  },

  consultation: {
    id: "consultation",
    path: "/consultation",
    keyPrefix: "consultation",
    name: "1:1 Business Growth Consultation",
    noun: "consultation",
    priceInr: 199,
    currency: "INR",
    ctaVerb: "Book",
    schedule: {
      date: null, // arranged with each client after booking
      time: null,
      format: "Online video call",
      duration: "60 minutes",
    },
    schedulingNote: "After you book, our team will contact you to fix a convenient date and time.",
    whatsappCommunityUrl: null,
    rebookAfterDays: 30,
    askTopic: true,
    sheetTab: "Consultation",
    sheetLeadSource: "1:1 Consultation Landing Page",
    zohoLeadSource: "Growth Audit Paid",
    receiptPrefix: "c1on1",
    confirmation: {
      heading: "Your Consultation Is Booked!",
      body: "Your {name} is booked and your payment of {price} has been received.",
      alreadyHeading: "You've Already Booked a Consultation!",
      alreadyBody:
        "We found a recent paid consultation booking with this email address or phone number, so you don't need to pay again. Our team will contact you to schedule it.",
      nextStep:
        "Our team will contact you on the phone number and email you provided to fix a convenient date and time for your 60-minute online session.",
    },
  },
};

export function getOffer(id: string | null | undefined): Offer {
  return id && id in offers ? offers[id as OfferId] : offers.workshop;
}

/** Which offer a stored registration belongs to (from its edition key). */
export function offerForKey(eventSlug: string): Offer {
  return eventSlug.startsWith(offers.consultation.keyPrefix) ? offers.consultation : offers.workshop;
}

/** Offer of a stored registration (older rows have no offerId → use the key). */
export function offerOfRegistration(r: { offerId?: string | null; eventSlug: string }): Offer {
  return r.offerId ? getOffer(r.offerId) : offerForKey(r.eventSlug);
}

export const offerPriceLabel = (o: Offer) => `₹${o.priceInr}`;
export const offerAmountPaise = (o: Offer) => Math.round(o.priceInr * 100);

/** Fill {name} {price} {organiser} placeholders in confirmation text. */
export function fillOfferText(text: string, o: Offer) {
  return text
    .replaceAll("{name}", o.name)
    .replaceAll("{price}", offerPriceLabel(o))
    .replaceAll("{organiser}", eventConfig.organiser);
}

// ── Consultation page content ────────────────────────────────────────────────

export const consultationFaqs: Faq[] = [
  {
    q: "What is the 1:1 Business Growth Consultation?",
    a: `A private 60-minute online session with ${eventConfig.organiser}, focused entirely on your business – your biggest challenge, what is holding growth back, and the practical next steps to take.`,
  },
  {
    q: "How much does it cost?",
    a: "The consultation fee is ₹199 only.",
  },
  {
    q: "How do I choose the date and time?",
    a: "After you book and pay, our team will contact you on your phone number and email to fix a date and time that suits you.",
  },
  {
    q: "Where does the session happen?",
    a: "Online, on a video call. You only need a phone or laptop with a stable internet connection.",
  },
  {
    q: "What can we discuss?",
    a: "Any growth challenge in your business – strategy and priorities, revenue and profit, marketing and sales, hiring and team, systems and SOPs, or automation and AI. Tell us your main topic when you book so we can prepare.",
  },
  {
    q: "Who is it for?",
    a: "Small and mid-sized business owners, founders and entrepreneurs who want focused, practical advice on their own business rather than general training.",
  },
  {
    q: "How do I receive my booking confirmation?",
    a: "You will see a confirmation page right after payment and receive a confirmation email. Our team will then contact you to schedule the session.",
  },
  {
    q: "Is my business information kept private?",
    a: "Yes. What you share is used only to prepare for and run your consultation.",
  },
];
