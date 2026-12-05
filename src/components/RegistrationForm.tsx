"use client";

import { AlertCircle, ChevronDown, Loader2, Lock, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { eventConfig } from "@/config/event";
import { getOffer, offerPriceLabel, type OfferId } from "@/config/offers";
import { registrationSchema, type FieldErrors, type FieldName } from "@/lib/validation";

type Values = {
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  industry: string;
  industryOther: string;
  city: string;
  topic: string;
  website: string; // honeypot
};

type Phase = "idle" | "submitting" | "checkout" | "verifying" | "failed" | "cancelled" | "error";

type RegisterResponse = {
  ok: boolean;
  error?: string;
  fieldErrors?: FieldErrors;
  alreadyRegistered?: boolean;
  registrationId?: string;
  keyId?: string;
  order?: { id: string; amount: number; currency: string };
  prefill?: { name: string; email: string; contact: string };
  eventName?: string;
  organiser?: string;
};

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayFailure = { error: { code?: string; description?: string; metadata?: { payment_id?: string } } };
type RazorpayInstance = { open(): void; on(event: "payment.failed", cb: (r: RazorpayFailure) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const EMPTY: Values = { fullName: "", phone: "", email: "", businessName: "", industry: "", industryOther: "", city: "", topic: "", website: "" };
const FIELD_ORDER: FieldName[] = ["fullName", "phone", "email", "businessName", "industry", "industryOther", "city", "topic"];
const TN_CITIES = [
  "Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tiruppur", "Erode", "Vellore",
  "Tirunelveli", "Thoothukudi", "Thanjavur", "Dindigul", "Karur", "Namakkal", "Hosur", "Kanchipuram",
  "Nagercoil", "Cuddalore", "Kumbakonam", "Puducherry",
];

let scriptPromise: Promise<boolean> | null = null;
function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  scriptPromise ??= new Promise<boolean>((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(s);
  });
  return scriptPromise;
}

async function postJson<T>(url: string, body: unknown): Promise<{ status: number; data: T }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({ ok: false, error: "Unexpected server response." }))) as T;
  return { status: res.status, data };
}

export function RegistrationForm({ offerId = "workshop" }: { offerId?: OfferId }) {
  const offer = getOffer(offerId);
  const priceLabel = offerPriceLabel(offer);
  const isWorkshop = offer.id === "workshop";
  const STORAGE_KEY = `gs-registration:${offer.id === "workshop" ? eventConfig.slug : offer.id}`;
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const busy = phase === "submitting" || phase === "checkout" || phase === "verifying";
  const busyRef = useRef(false);
  const alertRef = useRef<HTMLDivElement>(null);

  // Bring payment/error messages into view so they are never missed.
  useEffect(() => {
    if (phase === "failed" || phase === "cancelled" || phase === "error") {
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [phase, message]);

  // Restore details saved in this browser tab (e.g. after a failed payment or reload).
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      // Restoring client-only storage after hydration is the intended use of this effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setValues({ ...EMPTY, ...JSON.parse(saved), website: "" });
    } catch {
      /* storage unavailable */
    }
  }, [STORAGE_KEY]);

  useEffect(() => {
    try {
      const { website: _hp, ...rest } = values;
      void _hp;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
    } catch {
      /* storage unavailable */
    }
  }, [values, STORAGE_KEY]);

  // Warm up the checkout script when the form comes into view.
  useEffect(() => {
    const el = formRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        void loadRazorpay();
        io.disconnect();
      }
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const validateField = useCallback((name: FieldName, next: Values) => {
    const r = registrationSchema.safeParse(next);
    const issue = r.success ? undefined : r.error.issues.find((i) => i.path[0] === name)?.message;
    setErrors((e) => ({ ...e, [name]: issue }));
  }, []);

  const onChange = (name: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const next = { ...values, [name]: e.target.value };
    setValues(next);
    if (errors[name as FieldName]) validateField(name as FieldName, next);
  };
  const onBlur = (name: FieldName) => () => {
    if (values[name as keyof Values] !== "") validateField(name, values);
  };

  function focusFirstError(errs: FieldErrors) {
    const first = FIELD_ORDER.find((f) => errs[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function reportOutcome(registrationId: string, orderId: string, outcome: "failed" | "cancelled", description?: string, paymentId?: string) {
    await postJson("/api/payment/failed", { registrationId, orderId, outcome, description, paymentId }).catch(() => undefined);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busyRef.current) return; // prevent duplicate submissions
    setMessage(null);

    const parsed = registrationSchema.safeParse({ ...values, offer: offer.id });
    if (!parsed.success) {
      const errs: FieldErrors = {};
      for (const i of parsed.error.issues) {
        const k = i.path[0] as FieldName;
        if (!errs[k]) errs[k] = i.message;
      }
      setErrors(errs);
      focusFirstError(errs);
      return;
    }
    setErrors({});
    busyRef.current = true;
    setPhase("submitting");

    try {
      // 1. Validate + save registration on the server and create the Razorpay order.
      const [{ status, data }, scriptOk] = await Promise.all([
        postJson<RegisterResponse>("/api/register", { ...values, offer: offer.id, topic: offer.askTopic ? values.topic : "" }),
        loadRazorpay(),
      ]);

      if (status === 422 && data.fieldErrors) {
        setErrors(data.fieldErrors);
        focusFirstError(data.fieldErrors);
        throw new Error(data.error ?? "Please correct the highlighted fields.");
      }
      if (!data.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      if (data.alreadyRegistered && data.registrationId) {
        router.push(`/registration/success?rid=${data.registrationId}&already=1&o=${offer.id}`);
        return;
      }
      if (!scriptOk || !window.Razorpay) {
        throw new Error("Couldn't load the secure payment window. Please check your connection and try again.");
      }

      const { registrationId, order, keyId, prefill } = data as Required<RegisterResponse>;
      let lastFailure: RazorpayFailure["error"] | null = null;

      // 2. Open Razorpay Checkout.
      setPhase("checkout");
      const rzp = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.id,
        name: data.organiser,
        description: `${data.eventName} – ${isWorkshop ? "Registration" : "Booking"}`,
        prefill,
        notes: { registration_id: registrationId },
        theme: { color: "#10B981" },
        modal: {
          confirm_close: true,
          ondismiss: () => {
            busyRef.current = false;
            if (lastFailure) {
              setPhase("failed");
              setMessage(lastFailure.description ?? "Your payment could not be completed.");
            } else {
              setPhase("cancelled");
              setMessage(null);
              void reportOutcome(registrationId, order.id, "cancelled");
            }
          },
        },
        // 3. On success, verify on the server (signature + Razorpay API) before confirming.
        handler: async (resp: RazorpaySuccess) => {
          setPhase("verifying");
          try {
            const { data: v } = await postJson<{ ok: boolean; status?: string; error?: string }>("/api/payment/verify", {
              registrationId,
              ...resp,
            });
            if (v.ok && (v.status === "paid" || v.status === "payment_processing")) {
              try {
                sessionStorage.removeItem(STORAGE_KEY);
              } catch {
                /* ignore */
              }
              router.push(`/registration/success?rid=${registrationId}&o=${offer.id}`);
              return;
            }
            throw new Error(v.error ?? "We couldn't verify your payment.");
          } catch (err) {
            busyRef.current = false;
            setPhase("error");
            setMessage(
              `${(err as Error).message} If money was debited, don't worry — it will be confirmed automatically or refunded. Please do not pay again; contact us if needed.`,
            );
          }
        },
      });
      rzp.on("payment.failed", (r) => {
        lastFailure = r.error;
        void reportOutcome(registrationId, order.id, "failed", r.error.description, r.error.metadata?.payment_id);
      });
      rzp.open();
    } catch (err) {
      busyRef.current = false;
      setPhase("error");
      setMessage((err as Error).message);
    }
  }

  const buttonLabel =
    phase === "submitting"
      ? "Saving your details…"
      : phase === "checkout"
        ? "Complete payment in the secure window…"
        : phase === "verifying"
          ? "Confirming your payment…"
          : phase === "failed" || phase === "cancelled"
            ? `Retry Payment of ${priceLabel}`
            : `Proceed to Pay ${priceLabel}`;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-5" aria-describedby="form-status">
      {(phase === "failed" || phase === "cancelled" || phase === "error") && (
        <div
          ref={alertRef}
          role="alert"
          className={`flex scroll-mt-28 gap-3 rounded-xl border p-4 text-sm ${
            phase === "cancelled" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {phase === "cancelled" ? <RotateCcw className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />}
          <div>
            <p className="font-semibold">
              {phase === "cancelled" ? "Payment not completed" : phase === "failed" ? "Payment failed" : "Something went wrong"}
            </p>
            <p className="mt-0.5">
              {phase === "cancelled"
                ? `Your details are saved. Click the button below whenever you're ready to complete your ${isWorkshop ? "registration" : "booking"}.`
                : message}
              {phase === "failed" && " Your details are saved — you can try again with the same or a different payment method."}
            </p>
          </div>
        </div>
      )}

      <Field label="Full Name" name="fullName" error={errors.fullName}>
        {(p) => (
          <input {...p} type="text" autoComplete="name" value={values.fullName} onChange={onChange("fullName")} onBlur={onBlur("fullName")} placeholder="Your full name" maxLength={100} />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone Number" name="phone" error={errors.phone} hint="10-digit Indian mobile number">
          {(p) => (
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-slate-200 pl-4 pr-3 text-slate-500">+91</span>
              <input
                {...p}
                className={`${p.className} pl-[4.25rem]`}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={values.phone}
                onChange={onChange("phone")}
                onBlur={onBlur("phone")}
                placeholder="98765 43210"
                maxLength={16}
              />
            </div>
          )}
        </Field>
        <Field label="Email Address" name="email" error={errors.email}>
          {(p) => (
            <input {...p} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={values.email} onChange={onChange("email")} onBlur={onBlur("email")} placeholder="you@business.com" maxLength={254} />
          )}
        </Field>
      </div>

      <Field label="Business Name" name="businessName" error={errors.businessName}>
        {(p) => (
          <input {...p} type="text" autoComplete="organization" value={values.businessName} onChange={onChange("businessName")} onBlur={onBlur("businessName")} placeholder="Your business name" maxLength={150} />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Industry" name="industry" error={errors.industry}>
          {(p) => (
            <div className="relative">
              <select {...p} value={values.industry} onChange={onChange("industry")} onBlur={onBlur("industry")} className={`${p.className} appearance-none pr-10 ${values.industry ? "" : "text-slate-400"}`}>
              <option value="" disabled>
                Select your industry
              </option>
              {eventConfig.industries.map((i) => (
                <option key={i} value={i} className="text-ink-900">
                  {i}
                </option>
              ))}
            </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
              </div>
          )}
        </Field>
        <Field label="City" name="city" error={errors.city}>
          {(p) => (
            <>
              <input {...p} type="text" autoComplete="address-level2" list="city-suggestions" value={values.city} onChange={onChange("city")} onBlur={onBlur("city")} placeholder="e.g. Chennai" maxLength={80} />
              <datalist id="city-suggestions">
                {TN_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </>
          )}
        </Field>
      </div>

      {values.industry === "Other" && (
        <Field label="Your Industry" name="industryOther" error={errors.industryOther}>
          {(p) => (
            <input {...p} type="text" value={values.industryOther} onChange={onChange("industryOther")} onBlur={onBlur("industryOther")} placeholder="Tell us your industry" maxLength={100} />
          )}
        </Field>
      )}

      {offer.askTopic && (
        <Field label="What would you like to discuss?" name="topic" error={errors.topic} optional hint="Optional – helps us prepare for your session.">
          {(p) => (
            <textarea
              {...p}
              required={false}
              rows={3}
              value={values.topic}
              onChange={onChange("topic")}
              onBlur={onBlur("topic")}
              placeholder="e.g. Sales have stalled for 6 months; I want to know what to fix first."
              maxLength={500}
              className={`${p.className} resize-y`}
            />
          )}
        </Field>
      )}

      {/* Honeypot (hidden from people and screen readers) */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={onChange("website")} />
        </label>
      </div>

      <button type="submit" disabled={busy} aria-busy={busy} className="btn-glow w-full py-[1.05rem] text-lg">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Lock className="h-5 w-5" aria-hidden />}
        {buttonLabel}
      </button>

      <p id="form-status" className="text-center text-sm text-slate-500" aria-live="polite">
        {busy ? buttonLabel : `Your details are kept private and used only for this ${offer.noun}.`}
      </p>
    </form>
  );
}

type FieldProps = {
  id: string;
  name: FieldName;
  className: string;
  required: boolean;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

function Field({
  label,
  name,
  error,
  hint,
  optional = false,
  children,
}: {
  label: string;
  name: FieldName;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: (props: FieldProps) => React.ReactNode;
}) {
  const id = useId();
  const errId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errId : hint ? hintId : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-900">
        {label}{" "}
        {optional ? (
          <span className="font-normal text-slate-400">(optional)</span>
        ) : (
          <span className="text-rose-500" aria-hidden>*</span>
        )}
      </label>
      {children({ id, name, className: "field-input", required: !optional, "aria-invalid": !!error, "aria-describedby": describedBy })}
      {error ? (
        <p id={errId} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-rose-600">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1.5 text-sm text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
