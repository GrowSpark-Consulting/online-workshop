/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  EVENT CONTENT CONFIGURATION
 *  Everything event-specific lives here so this landing page can be reused for
 *  future workshops: duplicate this file's values, change the slug, and deploy.
 *
 *  Rules for editors:
 *   • Never add invented dates, venues, statistics, ratings or testimonials.
 *   • Leave optional fields as `null` to hide them on the page.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type Testimonial = {
  /** Set to true for sample cards. Placeholders are hidden in production. */
  placeholder?: boolean;
  name: string;
  business: string;
  industry?: string;
  /** Path under /public (e.g. "/images/testimonials/name.jpg") or absolute URL */
  photo?: string | null;
  quote: string;
};

export type Faq = { q: string; a: string };

export const eventConfig = {
  /** Stable identifier, stored with every registration and sent to the CRM. */
  slug: "business-scaling-lab",
  name: "The Business Scaling Lab",
  tagline: "A Practical Workshop to Scale Revenue, Profit & Business Operations",
  organiser: "Grow Spark Consulting",

  /** Registration fee in INR (rupees). Server converts to paise (199 → 19900). */
  priceInr: 199,
  currency: "INR" as const,

  /**
   * Optional schedule details. Keep as null until confirmed — the page hides
   * anything that is null. Example: date: "Saturday, 14 March 2027".
   */
  schedule: {
    date: "Friday, 4 December 2026" as string | null,
    time: "7:00 PM – 9:00 PM IST" as string | null,
    format: "Online – Video Conferencing Platform" as string | null,
    duration: "2 hours" as string | null,
  },

  /** Brochure PDF. Put the file in /public/brochure/ or use an absolute URL. */
  brochure: {
    url: "/brochure/business-scaling-lab-brochure.pdf",
    downloadFileName: "Business-Scaling-Lab-Brochure.pdf",
  },

  /** Brand assets. Set logoSrc to an image in /public to replace the built-in wordmark. */
  brand: {
    /** White "GSC" wordmark – designed for dark backgrounds. 600×198 px. */
    logoSrc: "/images/growspark-logo.png" as string | null,
    logoWidth: 600,
    logoHeight: 198,
    logoAlt: "Grow Spark Consulting",
  },

  /**
   * Hero portrait. name/role are shown as a caption only when filled in,
   * e.g. name: "Full Name", role: "Founder, Grow Spark Consulting".
   */
  host: {
    photo: "/images/hero-portrait.webp",
    photoAlt: "Grow Spark Consulting workshop facilitator",
    name: null as string | null,
    role: null as string | null,
  },

  /** Contact details – placeholders until Grow Spark provides real ones. */
  contact: {
    email: null as string | null, // e.g. "hello@yourdomain.in"
    phone: null as string | null, // e.g. "+91 9XXXXXXXXX"
  },

  /**
   * WhatsApp Community invite link, shown as a "Join" button on the
   * registration-confirmed page. Leave null to hide the button.
   * e.g. "https://chat.whatsapp.com/XXXXXXXXXXXXXXXXXXXXXX"
   */
  whatsappCommunityUrl: "https://chat.whatsapp.com/FrGMkUGMu6H54zDZs3quMo" as string | null,

  seo: {
    title: "The Business Scaling Lab – Practical Business Scaling Workshop | Grow Spark Consulting",
    description:
      "An interactive workshop for business owners in Tamil Nadu to identify growth bottlenecks, improve profit, build teams and systems, and create a 90-day scaling blueprint. Register for ₹199.",
    ogImageAlt: "The Business Scaling Lab by Grow Spark Consulting – Register for ₹199",
    keywords: [
      "business scaling workshop",
      "business growth workshop Tamil Nadu",
      "SME workshop Chennai",
      "business systems SOP",
      "Grow Spark Consulting",
    ],
  },

  industries: [
    "Manufacturing",
    "Retail",
    "Trading",
    "Professional Services",
    "Consulting",
    "IT & Technology",
    "Healthcare",
    "Education",
    "Hospitality",
    "Real Estate",
    "Construction",
    "Beauty & Wellness",
    "Logistics",
    "Other",
  ],

  /**
   * TESTIMONIALS — replace the placeholder entries below with genuine
   * testimonials provided by Grow Spark Consulting (with the client's consent).
   * Remove `placeholder: true` from real entries. If every entry is a
   * placeholder, the section is hidden automatically in production builds.
   */
  testimonials: [
    {
      placeholder: true,
      name: "Client Name",
      business: "Business Name",
      industry: "Industry",
      photo: null,
      quote:
        "Placeholder — replace with a genuine testimonial from a Grow Spark Consulting client. Do not publish invented feedback.",
    },
    {
      placeholder: true,
      name: "Client Name",
      business: "Business Name",
      industry: "Industry",
      photo: null,
      quote:
        "Placeholder — replace with a genuine testimonial from a Grow Spark Consulting client. Do not publish invented feedback.",
    },
    {
      placeholder: true,
      name: "Client Name",
      business: "Business Name",
      industry: "Industry",
      photo: null,
      quote:
        "Placeholder — replace with a genuine testimonial from a Grow Spark Consulting client. Do not publish invented feedback.",
    },
  ] satisfies Testimonial[] as Testimonial[],

  /** Legal pages. Replace `body` text with Grow Spark's approved policies. */
  legal: {
    "privacy-policy": {
      title: "Privacy Policy",
      body: null as string | null,
    },
    terms: {
      title: "Terms & Conditions",
      body: null as string | null,
    },
    "refund-policy": {
      title: "Refund Policy",
      body: null as string | null,
    },
  },
};

export type EventConfig = typeof eventConfig;
export type LegalSlug = keyof EventConfig["legal"];

export const priceLabel = `₹${eventConfig.priceInr}`;
export const amountInPaise = Math.round(eventConfig.priceInr * 100);

export const faqs: Faq[] = [
  {
    q: `What is ${eventConfig.name}?`,
    a: `${eventConfig.name} is a practical business scaling workshop by ${eventConfig.organiser}. It helps business owners identify growth bottlenecks and understand how to scale revenue, improve profitability, build a capable team, implement systems, strengthen marketing and sales, and use automation and AI.`,
  },
  {
    q: "Is this a webinar or an interactive workshop?",
    a: "It is an interactive workshop. Instead of only watching a presentation, you work on your own business — completing assessments, practical exercises and your own business scaling action plan.",
  },
  {
    q: "Who should attend this workshop?",
    a: "Small and mid-sized business owners, entrepreneurs, founders, service business owners, retail business owners and anyone running a growing business — especially in Tamil Nadu.",
  },
  {
    q: "What will I learn during the workshop?",
    a: "Business strategy and prioritisation, revenue and profit growth, marketing and sales, hiring and team building, business systems and SOPs, and how automation and AI can save time and improve efficiency.",
  },
  {
    q: "What practical activities will be included?",
    a: "Business X-Ray, Revenue Scaling Exercise, Business Bottleneck Assessment, Automation Readiness Test, Owner Dependency Test, Marketing & Sales Funnel Diagnosis and your 90-Day Scaling Blueprint.",
  },
  {
    q: "How much is the registration fee?",
    a: `The workshop registration fee is ${priceLabel} only.`,
  },
  {
    q: "How can I register?",
    a: `Fill in your details in the registration form on this page and click “Proceed to Pay ${priceLabel}”. Complete the secure payment through Razorpay to confirm your registration.`,
  },
  {
    q: "How do I receive my registration confirmation?",
    a: "As soon as your payment is verified, you will see a confirmation screen on this website. The Grow Spark Consulting team will contact you using the email address and phone number you provide with the workshop details.",
  },
  {
    q: "Will I receive a brochure?",
    a: "Yes. You can view the workshop brochure directly on this page or download it as a PDF.",
  },
  {
    q: "Can I attend if my business is still small?",
    a: "Yes. The workshop is designed to help you understand your current position and build the right foundations — the earlier you put systems in place, the easier it is to scale.",
  },
];
