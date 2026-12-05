import { CalendarCheck, ShieldCheck } from "lucide-react";
import { offers, offerPriceLabel } from "@/config/offers";
import { HeroVisual } from "../HeroVisual";
import { ScheduleChips } from "../ScheduleChips";
import { PricePill, RegisterButton } from "../ui";

export function ConsultHero() {
  const offer = offers.consultation;
  const price = offerPriceLabel(offer);
  return (
    <section id="top" className="dark-section relative overflow-hidden bg-ink-950 pb-14 pt-24 sm:pb-24 sm:pt-32 lg:pt-36">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[380px] w-[480px] rounded-full bg-accent-500/10 blur-[120px]" />

      <div className="container relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div className="text-center lg:text-left">
          <p className="eyebrow justify-center lg:justify-start">
            <span className="hidden h-px w-8 bg-brand-400 sm:block" />
            Grow Spark Consulting · 1:1 Consultation
          </p>

          <h1 className="mt-5 text-[2.05rem] font-extrabold leading-[1.1] text-white min-[400px]:text-[2.3rem] sm:mt-6 sm:text-5xl lg:text-[3.4rem]">
            Get Expert Clarity on Your Business Growth.{" "}
            <span className="text-gradient">One-on-One.</span>
          </h1>

          <p className="mt-5 text-lg font-bold text-white sm:text-2xl">{offer.name}</p>
          <p className="mx-auto mt-2 max-w-xl text-base leading-relaxed text-slate-300 sm:mt-3 sm:text-lg lg:mx-0">
            A private 60-minute online session focused entirely on your business – your biggest challenge, what is
            holding growth back, and the practical next steps to take.
          </p>

          <ScheduleChips align="responsive" className="mt-6" schedule={offer.schedule} />

          <div className="mt-7">
            <PricePill prefix="Book for just" price={price} />
          </div>
          <p className="mx-auto mt-4 flex max-w-xl items-start justify-center gap-2 text-[0.95rem] leading-relaxed text-slate-400 sm:text-base lg:mx-0 lg:justify-start">
            <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden />
            {offer.schedulingNote}
          </p>

          <div id="hero-cta" className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <RegisterButton label={`Book Your Consultation for ${price}`} className="w-full sm:w-auto" />
          </div>

          <p className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-400 lg:justify-start">
            <ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden />
            Secure payment powered by Razorpay
          </p>
        </div>

        <HeroVisual badge="Your Next Steps" />
      </div>
    </section>
  );
}
