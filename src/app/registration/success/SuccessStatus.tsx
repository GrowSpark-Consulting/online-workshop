"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { ScheduleChips } from "@/components/ScheduleChips";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fillOfferText, getOffer, offerPriceLabel, type Offer } from "@/config/offers";

type Status = "loading" | "paid" | "processing" | "unpaid" | "notfound" | "error";
type ApiResponse = { ok: boolean; status?: string; firstName?: string; offer?: string };

/**
 * Shows the confirmed state ONLY when the server reports the registration as
 * paid (verified via signature + Razorpay API or webhook). While confirmation
 * is pending it polls the server for up to ~2 minutes.
 */
export function SuccessStatus() {
  const params = useSearchParams();
  const rid = params.get("rid");
  const already = params.get("already") === "1";
  const [status, setStatus] = useState<Status>(rid ? "loading" : "notfound");
  const [firstName, setFirstName] = useState<string | null>(null);
  const [offerId, setOfferId] = useState<string | null>(params.get("o"));
  const offer = getOffer(offerId);
  const isWorkshop = offer.id === "workshop";
  const price = offerPriceLabel(offer);
  const formHref = `${offer.path === "/" ? "/" : offer.path}#register`;
  const thing = isWorkshop ? "registration" : "booking";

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
        if (data.offer) setOfferId(data.offer);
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

  // "already" = the form matched an existing paid registration, so no payment was taken.
  // Don't show that registration's name to whoever typed the matching email/phone.
  if (status === "paid") return <Confirmed offer={offer} firstName={already ? null : firstName} already={already} />;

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
            If this takes longer than expected, your {thing} will still be confirmed automatically once Razorpay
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
        {status === "unpaid" ? "Payment not completed yet" : status === "notfound" ? `${isWorkshop ? "Registration" : "Booking"} not found` : "We couldn't check your status"}
      </h1>
      <p className="mt-3 text-slate-300">
        {status === "unpaid"
          ? `We haven't received a successful payment for this ${thing}. Your details are saved — you can complete the ${price} payment from the form.`
          : status === "notfound"
            ? `We couldn't find this ${thing}. Please use the form on the ${offer.noun} page.`
            : `Please refresh this page in a moment. If money was debited, your ${thing} will be confirmed automatically.`}
      </p>
      <Link href={formHref} className="btn-glow mt-8">
        {status === "unpaid" ? `Complete ${isWorkshop ? "Registration" : "Booking"} – ${price}` : `Go to ${isWorkshop ? "Registration" : "Booking"}`}
      </Link>
    </div>
  );
}

function Confirmed({ offer, firstName, already }: { offer: Offer; firstName: string | null; already: boolean }) {
  const isWorkshop = offer.id === "workshop";
  const c = offer.confirmation;
  return (
    <div className="w-full max-w-2xl rounded-3xl border border-brand-400/25 bg-white/[0.04] px-5 py-8 text-center shadow-2xl backdrop-blur sm:p-12" role="status">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-500/15 ring-8 ring-brand-500/10">
        <CheckCircle2 className="h-11 w-11 text-brand-400" aria-hidden />
      </div>
      {already ? (
        <>
          <h1 className="mt-8 text-3xl font-extrabold text-white sm:text-4xl">{c.alreadyHeading}</h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-300">{fillOfferText(c.alreadyBody, offer)}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            {isWorkshop ? "Registering" : "Booking"} for someone else? Go back and use their own email address and phone
            number.
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-8 text-3xl font-extrabold text-white sm:text-4xl">{c.heading}</h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-300">
            Thank you{firstName ? `, ${firstName}` : ""}! {fillOfferText(c.body, offer)}
          </p>
        </>
      )}

      <ScheduleChips align="center" className="mt-8" schedule={offer.schedule} />

      {offer.whatsappCommunityUrl && (
        <div className="mt-8 rounded-2xl border border-[#25D366]/30 bg-[#25D366]/10 p-4 sm:p-6">
          <p className="text-base font-bold text-white">Next step: join our WhatsApp Community</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">
            Get workshop updates, reminders and announcements directly on WhatsApp.
          </p>
          <a
            href={offer.whatsappCommunityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#25D366] px-4 py-3.5 text-[0.95rem] font-bold sm:px-6 sm:text-base text-[#06301a] shadow-lg shadow-[#25D366]/30 transition hover:-translate-y-0.5 hover:bg-[#2fe474] sm:w-auto"
          >
            <WhatsAppIcon className="h-5 w-5" />
            Join WhatsApp Community
          </a>
        </div>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-ink-900/60 p-5 text-left">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden />
        <p className="text-sm leading-relaxed text-slate-300">{fillOfferText(c.nextStep, offer)}</p>
      </div>

      <Link href={offer.path} className="btn-secondary-dark mt-8">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to {offer.noun} page
      </Link>
    </div>
  );
}

function WhatsAppIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43a9.4 9.4 0 0 1 9.43 9.44c0 5.2-4.23 9.43-9.44 9.43m8.03-17.47A11.3 11.3 0 0 0 12.05.7C5.8.7.7 5.79.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.3l5.72-1.5a11.3 11.3 0 0 0 5.42 1.38h.01c6.26 0 11.35-5.1 11.35-11.35 0-3.03-1.18-5.88-3.32-8.02" />
    </svg>
  );
}
