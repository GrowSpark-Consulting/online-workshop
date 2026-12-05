import { eventConfig } from "@/config/event";
import { offerOfRegistration, offerPriceLabel } from "@/config/offers";
import type { Registration } from "@/lib/db";

function esc(s: string | null | undefined) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Payment confirmation email (HTML + plain text) for a paid registration or booking. */
export function confirmationEmail(r: Registration, siteUrl: string) {
  const offer = offerOfRegistration(r);
  const isWorkshop = offer.id === "workshop";
  const first = r.fullName.trim().split(/\s+/)[0] || "there";
  const { organiser } = eventConfig;
  const date = isWorkshop ? (r.eventDate ?? offer.schedule.date) : null;

  const details = [
    ["Date", date],
    ["Time", isWorkshop ? offer.schedule.time : null],
    ["Format", offer.schedule.format],
    ["Duration", offer.schedule.duration],
  ].filter((d): d is [string, string] => Boolean(d[1]));
  const payment = [
    ["Amount paid", offerPriceLabel(offer)],
    ["Payment ID", r.razorpayPaymentId],
    ["Order ID", r.razorpayOrderId],
    [isWorkshop ? "Registration ID" : "Booking ID", r.id],
  ].filter((d): d is [string, string] => Boolean(d[1]));

  const subject = isWorkshop
    ? `Registration confirmed: ${r.eventName}${date ? ` – ${date}` : ""}`
    : `Booking confirmed: ${offer.name} – ${organiser}`;
  const heading = isWorkshop ? "Your registration is confirmed! 🎉" : "Your consultation is booked! 🎉";
  const intro = isWorkshop
    ? `Thank you for registering for <strong>${esc(r.eventName)}</strong>. Your payment has been received and your seat is confirmed.`
    : `Thank you for booking your <strong>${esc(offer.name)}</strong> with ${esc(organiser)}. Your payment has been received.`;
  const introText = isWorkshop
    ? `Thank you for registering for ${r.eventName}. Your payment has been received and your seat is confirmed.`
    : `Thank you for booking your ${offer.name} with ${organiser}. Your payment has been received.`;
  const nextStep = isWorkshop
    ? "We will share the joining details with you before the workshop using this email address and your phone number."
    : "Our team will contact you shortly on your phone number and this email address to fix a convenient date and time for your 60-minute online session. The video call link will be shared once the time is confirmed.";
  const sessionTitle = isWorkshop ? "Workshop details" : "Session details";
  const topic = !isWorkshop && r.topic ? r.topic : null;

  const rows = (list: [string, string][]) =>
    list
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#64748b;white-space:nowrap;vertical-align:top">${esc(k)}</td>` +
          `<td style="padding:6px 0;color:#0a0f24;font-weight:600">${esc(v)}</td></tr>`,
      )
      .join("");

  const whatsapp = offer.whatsappCommunityUrl
    ? `<div style="margin:24px 0;padding:18px;border-radius:14px;background:#ecfdf5;border:1px solid #a7f3d0">
        <p style="margin:0 0 6px;font-weight:700;color:#065f46">Join our WhatsApp Community</p>
        <p style="margin:0 0 14px;color:#065f46;font-size:14px">Get workshop updates, reminders and announcements directly on WhatsApp.</p>
        <a href="${esc(offer.whatsappCommunityUrl)}" style="display:inline-block;background:#25D366;color:#06301a;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Join WhatsApp Community</a>
      </div>`
    : "";

  const topicHtml = topic
    ? `<div style="margin:0 0 18px;padding:14px 16px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0">
        <p style="margin:0 0 4px;font-size:13px;color:#64748b">You'd like to discuss</p>
        <p style="margin:0;color:#0a0f24">${esc(topic).replace(/\n/g, "<br>")}</p>
      </div>`
    : "";

  const pageUrl = offer.path === "/" ? siteUrl : `${siteUrl}${offer.path}`;

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f1f5f9">
<div style="background:#f1f5f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden">
    <div style="background:#050814;padding:28px 28px 24px;color:#ffffff">
      <p style="margin:0;color:#6ee7b7;font-size:12px;font-weight:700;letter-spacing:2px">${esc(organiser.toUpperCase())}</p>
      <h1 style="margin:10px 0 0;font-size:24px;line-height:1.25">${heading}</h1>
    </div>
    <div style="padding:28px;color:#334155;font-size:15px;line-height:1.6">
      <p style="margin:0 0 14px">Hi ${esc(first)},</p>
      <p style="margin:0 0 18px">${intro}</p>
      ${details.length ? `<p style="margin:0 0 6px;font-weight:700;color:#0a0f24">${sessionTitle}</p><table style="border-collapse:collapse;margin:0 0 18px">${rows(details)}</table>` : ""}
      ${topicHtml}
      <p style="margin:0 0 18px"><strong>Next step:</strong> ${esc(nextStep)}</p>
      ${whatsapp}
      <p style="margin:0 0 6px;font-weight:700;color:#0a0f24">Payment details</p>
      <table style="border-collapse:collapse;margin:0 0 18px;font-size:14px">${rows(payment)}</table>
      <p style="margin:0">${isWorkshop ? "See you at the workshop," : "Speak soon,"}<br><strong>${esc(organiser)}</strong></p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:12px">
      <a href="${esc(pageUrl)}" style="color:#059669">${esc(pageUrl.replace(/^https?:\/\//, ""))}</a>
    </div>
  </div>
</div>
</body></html>`;

  const text = [
    `Hi ${first},`,
    "",
    introText,
    "",
    ...(details.length ? [`${sessionTitle}:`, ...details.map(([k, v]) => `- ${k}: ${v}`), ""] : []),
    ...(topic ? ["You'd like to discuss:", topic, ""] : []),
    `Next step: ${nextStep}`,
    "",
    ...(offer.whatsappCommunityUrl ? [`Join our WhatsApp Community for updates and reminders: ${offer.whatsappCommunityUrl}`, ""] : []),
    "Payment details:",
    ...payment.map(([k, v]) => `- ${k}: ${v}`),
    "",
    isWorkshop ? "See you at the workshop," : "Speak soon,",
    organiser,
    pageUrl,
  ].join("\n");

  return { subject, html, text };
}
