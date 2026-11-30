"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, CalendarDays, CheckCircle2, Clock, Loader2, Mail, MonitorPlay } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { eventConfig, priceLabel } from "@/config/event";

type Status = "loading" | "paid" | "processing" | "unpaid" | "notfound" | "error";
type ApiResponse = { ok: boolean; status?: string; firstName?: string };

/**
 * Shows the confirmed state ONLY when the server reports the registration as
 * paid (verified via signature + Razorpay API or webhook). While confirmation
 * is pending it polls the server for up to ~2 minutes.
 */
export function SuccessStatus() {
  const params = useSearchParams();
  const rid = params.get("rid");
  const [status, setStatus] = useState<Status>(rid ? "loading" : "notfound");
  const [firstName, setFirstName] = useState<string | null>(null);

  useEffect(() => {
    if (!rid) return;
    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      attempt++;
      try {
        const res = await fetch(`/api/registration/${encodeURIComponent(rid)}`, { cache: "no-store" });
        if (res.status === 404) return !cancelled && setStatus("notfound");
        const data = (await res.json()) as ApiResponse;
        if (cancelled) return;
        if (data.firstName) setFirstName(data.firstName);
        if (data.status === "paid") return setStatus("paid");
        if (data.status === "pending_payment" || data.status === "payment_failed" || data.status === "payment_cancelled") {
          // Give the webhook a short window before showing the unpaid state.
          if (attempt >= 4) return setStatus("unpaid");
        }
        setStatus("processing");
      } catch {
        if (!cancelled && attempt >= 6) return setStatus("error");
      }
      if (!cancelled && attempt < 40) timer = setTimeout(poll, Math.min(1500 + attempt * 500, 5000));
      else if (!cancelled) setStatus((s) => (s === "processing" || s === "loading" ? "processing" : s));
    };
    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rid]);

  if (status === "paid") return <Confirmed firstName={firstName} />;

  const card = "w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur sm:p-12";

  if (status === "loading" || status === "processing") {
    return (
      <div className={card} role="status" aria-live="polite">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-brand-400" aria-hidden />
        <h1 className="mt-6 text-2xl text-white sm:text-3xl">Confirming your payment…</h1>
        <p className="mt-3 text-slate-300">
          This usually takes a few seconds. Please keep this page open and do not pay again.
        </p>
        {status === "processing" && (
          <p className="mt-6 text-sm text-slate-400">
            If this takes longer than expected, your registration will still be confirmed automatically once Razorpay
            notifies us.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={card} role="alert">
      <AlertCircle className="mx-auto h-12 w-12 text-amber-400" aria-hidden />
      <h1 className="mt-6 text-2xl text-white sm:text-3xl">
        {status === "unpaid" ? "Payment not completed yet" : status === "notfound" ? "Registration not found" : "We couldn't check your status"}
      </h1>
      <p className="mt-3 text-slate-300">
        {status === "unpaid"
          ? `We haven't received a successful payment for this registration. Your details are saved — you can complete the ${priceLabel} payment from the registration form.`
          : status === "notfound"
            ? "We couldn't find this registration. Please register using the form on the workshop page."
            : "Please refresh this page in a moment. If money was debited, your registration will be confirmed automatically."}
      </p>
      <Link href="/#register" className="btn-glow mt-8">
        {status === "unpaid" ? `Complete Registration – ${priceLabel}` : "Go to Registration"}
      </Link>
    </div>
  );
}

function Confirmed({ firstName }: { firstName: string | null }) {
  const { schedule } = eventConfig;
  const details = [
    schedule.date && { icon: CalendarDays, text: schedule.date },
    schedule.time && { icon: Clock, text: schedule.time },
    schedule.format && { icon: MonitorPlay, text: schedule.format },
  ].filter(Boolean) as { icon: typeof Clock; text: string }[];

  return (
    <div className="w-full max-w-2xl rounded-3xl border border-brand-400/25 bg-white/[0.04] p-8 text-center shadow-2xl backdrop-blur sm:p-12" role="status">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-500/15 ring-8 ring-brand-500/10">
        <CheckCircle2 className="h-11 w-11 text-brand-400" aria-hidden />
      </div>
      <h1 className="mt-8 text-3xl font-extrabold text-white sm:text-4xl">Your Registration Is Confirmed!</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-300">
        Thank you{firstName ? `, ${firstName}` : ""}! Your registration for{" "}
        <strong className="text-white">{eventConfig.name}</strong> has been successfully completed and your payment of{" "}
        {priceLabel} has been received.
      </p>

      {details.length > 0 && (
        <ul className="mt-8 flex flex-wrap justify-center gap-2">
          {details.map((d) => (
            <li key={d.text} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200">
              <d.icon className="h-4 w-4 text-brand-300" aria-hidden />
              {d.text}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-white/10 bg-ink-900/60 p-5 text-left">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden />
        <p className="text-sm leading-relaxed text-slate-300">
          The {eventConfig.organiser} team will share the workshop details with you using the email address and phone
          number you provided. Please keep an eye on your inbox.
        </p>
      </div>

      <Link href="/" className="btn-secondary-dark mt-8">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to workshop page
      </Link>
    </div>
  );
}
