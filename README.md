# The Business Scaling Lab — Registration Landing Page

Conversion-focused landing page for **GrowSpark Consulting's** paid workshop (₹199), with
Razorpay payments, server-side payment verification, and Zoho CRM sync.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · Zod · Razorpay Checkout · Zoho CRM API v7 · PostgreSQL or JSON-file storage

---

## Quick start

```bash
npm install            # also copies the pdf.js worker into /public
cp .env.example .env.local   # then fill in the values
npm run dev            # http://localhost:3000
```

Production: `npm run build && npm start` (Node 20.9+).

Checks: `npm run typecheck` · `npm run lint`

---

## Edit content (no code changes needed)

Everything event-specific lives in **`src/config/event.ts`**:

| What | Field |
| --- | --- |
| Event name, tagline, organiser | `name`, `tagline`, `organiser` |
| Price (₹) | `priceInr` (server converts to paise: 199 → 19900) |
| Date / time / format / duration | `schedule.*` — leave `null` to hide |
| Brochure PDF | `brochure.url` |
| Logo | `brand.logoSrc` – currently `/public/images/growspark-logo.png` (white, for dark backgrounds) |
| Hero portrait + optional name/role caption | `host.photo`, `host.name`, `host.role` |
| Contact email / phone | `contact.*` |
| Testimonials | `testimonials[]` |
| Privacy / Terms / Refund text | `legal.*.body` |
| Industries dropdown | `industries[]` |
| FAQs | `faqs` (same file) |
| SEO / Open Graph | `seo.*` |

**Reusing for a future workshop:** change `slug`, `name`, `priceInr`, content and brochure.
Registrations and CRM records carry the event name, so data from different events stays separate.

### Brochure
Copy the PDF to `public/brochure/business-scaling-lab-brochure.pdf` (or set `brochure.url`
to another path or an absolute URL) and redeploy. If the file is missing, the page shows a
clean "Brochure coming soon" placeholder and download buttons scroll to that section instead of
breaking. The viewer uses pdf.js, so it scrolls properly on iOS and Android too.

### Testimonials
The config ships with **clearly labelled placeholder cards**. They show only in development;
in production the section is hidden until at least one real testimonial (without
`placeholder: true`) is added. Only publish genuine testimonials, with the client's consent.

### Legal pages
`/privacy-policy`, `/terms` and `/refund-policy` exist and are linked in the footer. Add the
approved policy text in `legal.*.body`. Razorpay requires these pages before activating live
payments.

---

## Registration & payment flow

```
Form ──► POST /api/register
          • validates (Zod, shared with the browser)
          • saves the registration FIRST (status: pending_payment)
          • queues a Zoho CRM create/update
          • creates the Razorpay order server-side (₹199 = 19900 paise, INR)
     ◄── order id + public key id
Razorpay Checkout (UPI/cards/etc. – whatever is enabled on your Razorpay account)
     ├─ success ──► POST /api/payment/verify
     │               • HMAC signature check (key secret)
     │               • re-fetches the payment from Razorpay's API
     │               • checks order id, amount, currency; captures if only authorised
     │               • marks PAID only when Razorpay reports "captured"
     │              ──► /registration/success (polls status until confirmed)
     ├─ failed ───► POST /api/payment/failed  → status payment_failed  → "Retry Payment" (details kept)
     └─ closed ───► POST /api/payment/failed  → status payment_cancelled → "Retry Payment"

Razorpay webhook ──► POST /api/webhooks/razorpay   (source of truth)
          • verifies X-Razorpay-Signature on the raw body
          • idempotent by x-razorpay-event-id (duplicates ignored)
          • payment.captured / payment.authorized / order.paid → paid
          • payment.failed → failed (never downgrades a paid registration)
```

Safety properties:
- Secrets are only read on the server (`src/lib/env.ts` is `server-only`). The browser only
  receives the public Razorpay key id.
- The browser success callback alone never marks a registration as paid.
- Retrying re-uses the same Razorpay order, so a registrant cannot be charged twice for one
  registration. Someone who already paid (same email or phone) is told they are already registered.
- The form keeps entered details in `sessionStorage` (this tab only) if a payment fails or the page reloads.
- Basic protection: same-origin check on POST APIs, per-IP rate limiting, honeypot field,
  security headers.

---

## Razorpay setup

1. Dashboard → **Account & Settings → API Keys** → copy key id/secret into
   `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (use `rzp_test_…` keys first).
2. Dashboard → **Webhooks → Add**:
   - URL: `https://<your-domain>/api/webhooks/razorpay`
   - Secret: any strong random string → `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.authorized`, `payment.failed`, `order.paid`
3. Recommended: enable **automatic capture** (Payment Capture settings). If disabled, the app
   captures authorised payments itself.
4. Test with Razorpay's test cards/UPI in test mode, then switch to live keys.

---

## Zoho CRM setup

1. Create a **Self Client** (or server-based app) at https://api-console.zoho.in
   (use your data centre: `.in`, `.com`, `.eu`, …).
2. Generate a grant code with scope `ZohoCRM.modules.ALL`, exchange it for a **refresh token**,
   and set `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`,
   `ZOHO_ACCOUNTS_URL`, `ZOHO_API_DOMAIN`.
3. In Zoho CRM → **Setup → Modules → Leads → Fields**, create these custom fields
   (API names must match `src/config/crm.ts`, or edit the mapping there):

   | Field label | API name | Type |
   | --- | --- | --- |
   | Event Name | `Event_Name` | Single line |
   | Registration Fee | `Registration_Fee` | Currency |
   | Payment Status | `Payment_Status` | Single line (or picklist: Pending, Processing, Paid, Failed, Incomplete) |
   | Razorpay Order ID | `Razorpay_Order_ID` | Single line |
   | Razorpay Payment ID | `Razorpay_Payment_ID` | Single line |
   | Registration Date | `Registration_Date` | Date/Time |
   | Industry Segment | `Industry_Segment` | Single line |

4. Add **"Business Scaling Lab Landing Page"** as a value in the standard **Lead Source** picklist.

How the sync works:
- Uses Zoho's **upsert** with duplicate check on **Email, then Phone** — the same person is
  updated, never duplicated. Once the CRM record id is known, it is used directly.
- A record is created/updated on form submit, then updated again when the payment status
  changes (Pending → Paid / Failed / Incomplete). "Paid" is written only after verified confirmation.
- **Nothing is lost if Zoho is down**: every registration is stored in the database first and
  carries a CRM-sync state (an outbox). Failed syncs retry with exponential backoff
  (2 min → 6 h, up to 12 attempts) via `/api/cron/crm-sync`, and are also retried
  opportunistically after new registrations. Errors are logged with `crmLastError` on the record.
- To use **Contacts** instead of Leads, set `ZOHO_MODULE=Contacts` and set `company: null`
  (or a custom field) in `src/config/crm.ts`.

### CRM retry cron
Call `GET /api/cron/crm-sync` every 5 minutes with header `Authorization: Bearer $CRON_SECRET`.
- **Vercel:** `vercel.json` already schedules it; set `CRON_SECRET` in project env vars.
- **VPS:** `*/5 * * * * curl -fsS -H "Authorization: Bearer <secret>" https://<domain>/api/cron/crm-sync`

---

## Storage

| Setting | Use when |
| --- | --- |
| `DATABASE_URL` (PostgreSQL) | **Recommended for production**, required on serverless hosts (Vercel, Netlify). Tables are created automatically. Add `?sslmode=require` for managed databases. |
| JSON file in `DATA_DIR` (default) | Single server / VPS / Docker with a persistent volume, and local development. Writes are serialised and atomic. |

Each registration stores: contact & business details, event, amount, payment status,
Razorpay order id / payment id, failure reason, timestamps, and CRM sync state.

---

## Deployment checklist

- [ ] Brochure PDF added to `public/brochure/`
- [ ] Logo added and `brand.logoSrc` set (optional)
- [ ] Contact email/phone and legal page text filled in `src/config/event.ts`
- [ ] Genuine testimonials added (or leave placeholders – they're hidden in production)
- [ ] `NEXT_PUBLIC_SITE_URL` set to the live domain (used for SEO/Open Graph)
- [ ] `DATABASE_URL` set (if not on a single persistent server)
- [ ] Razorpay live keys + webhook configured
- [ ] Zoho credentials + custom fields + Lead Source value created
- [ ] `CRON_SECRET` set and cron scheduled
- [ ] One end-to-end test payment in Razorpay test mode, confirmed in Zoho CRM

---

## Project structure

```
src/
  config/event.ts          ← all editable event content
  config/crm.ts            ← Zoho field mapping
  app/page.tsx             ← landing page (section order)
  app/registration/success ← confirmation page
  app/[legal]              ← privacy / terms / refund pages
  app/api/register         ← save registration + create order
  app/api/payment/verify   ← signature + Razorpay API verification
  app/api/payment/failed   ← record failed / cancelled checkout
  app/api/registration/[id]← status lookup (used by success page)
  app/api/webhooks/razorpay← webhook (idempotent)
  app/api/cron/crm-sync    ← CRM retry queue
  components/              ← UI sections and form
  lib/                     ← db, razorpay, zoho, crm-sync, validation, logger
```

Logs are structured JSON on stdout/stderr (`src/lib/logger.ts`); emails are masked.
