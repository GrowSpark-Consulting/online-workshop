import { z } from "zod";
import { eventConfig } from "@/config/event";

/**
 * Normalises an Indian mobile number to E.164 (+91XXXXXXXXXX).
 * Accepts "98765 43210", "+91-98765-43210", "09876543210", "919876543210".
 * Returns null if it is not a valid Indian mobile number (must start with 6–9).
 */
export function normaliseIndianMobile(input: string): string | null {
  let digits = input.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `Please enter your ${label.toLowerCase()}.` })
    .trim()
    .min(1, `Please enter your ${label.toLowerCase()}.`)
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

export const registrationSchema = z
  .object({
    fullName: text("Full name", 2, 100).regex(
      /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u,
      "Please use letters only in your name.",
    ),
    phone: z
      .string({ error: "Please enter your phone number." })
      .trim()
      .min(1, "Please enter your phone number.")
      .refine((v) => normaliseIndianMobile(v) !== null, "Enter a valid 10-digit Indian mobile number."),
    email: z
      .string({ error: "Please enter your email address." })
      .trim()
      .min(1, "Please enter your email address.")
      .max(254, "Email address is too long.")
      .pipe(z.email("Enter a valid email address.")),
    businessName: text("Business name", 2, 150),
    industry: z
      .string({ error: "Please select your industry." })
      .refine((v) => eventConfig.industries.includes(v), "Please select your industry."),
    industryOther: z.string().trim().max(100, "Industry must be 100 characters or fewer.").optional().default(""),
    city: text("City", 2, 80),
    /** Which offer is being booked (defaults to the workshop). */
    offer: z.enum(["workshop", "consultation"]).optional().default("workshop"),
    /** Optional: what the person wants to discuss (consultation). */
    topic: z.string().trim().max(500, "Please keep this under 500 characters.").optional().default(""),
    /** Honeypot – real users never see or fill this field. */
    website: z.string().max(0).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.industry === "Other" && v.industryOther.length < 2) {
      ctx.addIssue({ code: "custom", path: ["industryOther"], message: "Please tell us your industry." });
    }
  });

export type RegistrationInput = z.input<typeof registrationSchema>;
export type RegistrationData = z.output<typeof registrationSchema>;
export type FieldName = keyof RegistrationInput;
export type FieldErrors = Partial<Record<FieldName, string>>;

export function flattenErrors(err: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of err.issues) {
    const key = issue.path[0] as FieldName | undefined;
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
