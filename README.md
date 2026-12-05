# The Business Scaling Lab — Registration Landing Page

Conversion-focused landing page for **GrowSpark Consulting's** paid workshop (₹199), with
Razorpay payments, server-side payment verification, and registrations logged to Google Sheets
(optionally also Zoho CRM).

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · Zod · Razorpay Checkout · Google Sheets (Apps Script) · optional Zoho CRM API v7 · PostgreSQL or JSON-file storage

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

## Pages and offers

| Page | What it sells | Settings |
| --- | --- | --- |
| `/` | The Business Scaling Lab workshop (₹199) | `src/config/event.ts` |
| `/consultation` | 1:1 Business Growth Consultation (₹199 · 60 min · online video call) | `src/config/offers.ts` |

Both use the same form, Razorpay payment, database, confirmation email, Google Sheet and Zoho
sync. Per offer (`src/config/offers.ts`): price, wording on the confirmation page and email,
Google Sheet tab (**Workshop** / **Consultation**), sheet *Lead Source* and Zoho *Lead Source*
(consultation: **Growth Audit Paid**).

Consultation specifics:
- No date/time is chosen on the page – after payment your team contacts the person to schedule.
- The form has an optional **"What would you like to discuss?"** box; it appears in the sheet
  (*Discussion Topic* column), in Zoho's Description and in the confirmation email.
- A paid booking blocks a second payment with the same email/phone for **30 days**
  (`rebookAfterDays`); after that the person can book again.

---

## Edit content (no code changes needed)

Everything workshop-specific lives in **`src/config/event.ts`**:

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

**Running the same workshop again (new date):** just change `schedule.date` (and time) and
push. Each date is a separate *edition*: someone who paid for an earlier date can register
and pay again for the new one, while paying twice for the *same* date is still blocked.
The sheet's **Event** column shows the date, e.g. "The Business Scaling Lab – Friday, 4 December 2026".

**A different workshop:** also change `slug`, `name`, `priceInr`, content and brochure.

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
   <!-- - Secret: any strong random string → `RAZORPAY_WEBHOOK_SECRET`  XZ!y_L86aTJLF6R -->
   - Events: `payment.captured`, `payment.authorized`, `payment.failed`, `order.paid`
3. Recommended: enable **automatic capture** (Payment Capture settings). If disabled, the app
   captures authorised payments itself.
4. Test with Razorpay's test cards/UPI in test mode, then switch to live keys.

---

## Google Sheet setup (registrations log)

Every registration is written to the **Workshop** tab of the "Lead from Ads" spreadsheet,
one row per registration. The row is updated in place when the payment status changes
(Pending → Paid / Failed / Incomplete). No Google API keys are needed: a small Apps Script
attached to the sheet receives the data.

1. Open the spreadsheet → **Extensions → Apps Script**.
2. Replace the editor contents with [`scripts/google-apps-script/Code.gs`](scripts/google-apps-script/Code.gs).
3. Change `SECRET` at the top to a long random string (40+ random letters and numbers). **Save**.
4. **Deploy → New deployment** → type **Web app** →
   *Execute as:* **Me**, *Who has access:* **Anyone** → **Deploy** → authorise with your Google account.
5. Copy the **Web app URL** (ends in `/exec`) and set on the website:
   - `GSHEET_WEBHOOK_URL` = that URL
   - `GSHEET_WEBHOOK_SECRET` = the same secret as in step 3
6. Check: open the Web app URL in a browser. It should show `{"ok":true,...}`.

Columns: Registration ID · Registered At (IST) · Full Name · Phone · Email · Business Name ·
Industry · City · Event · Fee (₹) · Payment Status · Razorpay Order ID · Razorpay Payment ID ·
Paid At (IST) · Lead Source · Last Updated (IST) · Confirmation Email Sent (IST).

### Payment confirmation email

When a payment is confirmed, the **website** emails the registrant through **Resend** from
`Grow Spark Consulting <workshop@growsparkconsulting.com>`. The email has the workshop date,
time, format and duration, the WhatsApp Community button, a note that joining details will
follow, and the payment and registration IDs (template: `src/lib/email-template.ts`; all
values come from `src/config/event.ts`).

Setup:
1. In Resend → **Domains**, make sure `growsparkconsulting.com` shows **Verified**.
2. Resend → **API Keys** → create a key with *Sending access* for that domain.
3. Vercel → Environment Variables: `RESEND_API_KEY` = the key. Optional: `EMAIL_FROM`
   (default `Grow Spark Consulting <workshop@growsparkconsulting.com>`) and
   `EMAIL_REPLY_TO` (an inbox you read, if replies to `workshop@` don't reach you). Redeploy.

- **Sent once:** the website records when it was sent and also uses Resend's idempotency
  key, so the checkout callback and the Razorpay webhook never cause a second email.
  Column Q of the sheet shows the time.
- **Retries:** if Resend is unreachable, the sheet/CRM still update and the email is retried
  automatically (2 min, 4 min, 8 min … and on the daily cron / next registration).
- **Limits:** Resend's free plan allows 100 emails/day and 3,000/month.

Notes:
- Requests without the correct secret are rejected, so the public URL can't be used to add junk rows.
- Values are stored as plain text: phone numbers keep their +91, and text that looks like a formula is never run.
- **If you edit Code.gs later**, use *Deploy → Manage deployments → Edit → Version: New version* so the URL stays the same.
- If Google is temporarily unreachable, the registration stays in the website database and is
  retried automatically (see "CRM retry cron" below), so nothing is lost.
- Don't rename the **Workshop** tab or reorder its columns (or update `SHEET_NAME` / `HEADERS` in Code.gs to match).

---

## Zoho CRM setup (optional)

Leave the `ZOHO_*` variables empty to use only the Google Sheet. If they are set, each
registration is sent to **both** the sheet and Zoho.

**No custom fields needed.** Leads use only standard fields: First/Last Name, Email, Phone,
Company (business name), City, Lead Source (*Internal Seminar*, set in `src/config/crm.ts`),
and **Description**, which holds a readable summary – workshop and date, fee, payment status,
paid time, Razorpay payment/order IDs, industry, registration time and ID.

1. https://api-console.zoho.in → **Add Client → Self Client** (you get a Client ID and Secret).
2. **Self Client → Generate Code**: scope `ZohoCRM.modules.leads.ALL`, duration 10 minutes,
   any description → **Create** → copy the code.
3. Within 10 minutes, on your computer run `.\scripts\zoho-refresh-token.ps1` in PowerShell and
   paste the Client ID, Secret and code. It prints the refresh token (nothing is saved).
4. Vercel → Environment Variables: `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`,
   `ZOHO_ACCOUNTS_URL=https://accounts.zoho.in`, `ZOHO_API_DOMAIN=https://www.zohoapis.in`. Redeploy.

Note: each update rewrites the lead's Description (e.g. Pending → Paid). Keep your team's
notes in Zoho **Notes**, not in Description.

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
- **Vercel:** `vercel.json` schedules it once a day (03:30 UTC), the most the free Hobby plan allows; on Pro you can change it to `*/5 * * * *`. Failed syncs are also retried automatically whenever a new registration comes in. Set `CRON_SECRET` in project env vars.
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
- [ ] Apps Script deployed; `GSHEET_WEBHOOK_URL` + `GSHEET_WEBHOOK_SECRET` set
- [ ] (Optional) Zoho credentials + custom fields + Lead Source value created
- [ ] `CRON_SECRET` set and cron scheduled
- [ ] One end-to-end test payment in Razorpay test mode; the row shows **Paid** in the Workshop sheet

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
