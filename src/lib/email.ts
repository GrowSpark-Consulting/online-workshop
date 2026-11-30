import "server-only";
import type { Registration } from "@/lib/db";
import { confirmationEmail } from "@/lib/email-template";
import { env } from "@/lib/env";

export class EmailError extends Error {
  constructor(
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "EmailError";
  }
}

/**
 * Sends the payment confirmation via Resend. The Idempotency-Key makes Resend
 * ignore a repeat of the same request (e.g. two servers racing), and the
 * caller also records confirmationEmailSentAt so it is never sent twice.
 */
export async function sendConfirmationEmail(r: Registration): Promise<{ id: string }> {
  const { apiKey, from, replyTo } = env.email;
  if (!apiKey) throw new EmailError("RESEND_API_KEY is not set");

  const { subject, html, text } = confirmationEmail(r, env.siteUrl);
  // RESEND_API_URL only exists so tests can point at a local stand-in.
  const base = process.env.RESEND_API_URL || "https://api.resend.com";
  const res = await fetch(`${base}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `confirmation-${r.id}`,
    },
    body: JSON.stringify({
      from,
      to: [r.email],
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
      tags: [{ name: "type", value: "registration_confirmation" }],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
  if (!res.ok || !json.id) {
    throw new EmailError(`Resend ${res.status}: ${json.message ?? json.name ?? "send failed"}`, json);
  }
  return { id: json.id };
}
