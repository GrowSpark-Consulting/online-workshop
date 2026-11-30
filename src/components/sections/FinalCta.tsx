import { eventConfig, priceLabel } from "@/config/event";
import { Logo } from "../Logo";
import { ScheduleChips } from "../ScheduleChips";
import { BrochureButton, RegisterButton } from "../ui";

export function FinalCta({ brochureAvailable }: { brochureAvailable: boolean }) {
  return (
    <section className="dark-section relative overflow-hidden bg-ink-950 py-16 sm:py-28 lg:py-32" aria-labelledby="final-title">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/20 blur-[140px]" />
      <div className="pointer-events-none absolute left-1/4 top-0 h-[300px] w-[300px] rounded-full bg-accent-500/15 blur-[120px]" />

      <div className="container relative text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h2 id="final-title" className="mx-auto mt-8 max-w-4xl text-[1.9rem] font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-[3.4rem]">
          Your Business Has the Potential to Grow.{" "}
          <span className="text-gradient">Build the Systems to Scale It.</span>
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 sm:text-xl">
          Understand your business. Identify your bottlenecks. Build your scaling plan.
        </p>
        <ScheduleChips align="center" className="mt-8" />
        <p className="mt-8 text-lg font-semibold text-white">
          Join {eventConfig.name} for just <span className="text-3xl font-extrabold text-brand-300">{priceLabel}</span>
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <RegisterButton label={`Register Now for ${priceLabel}`} className="w-full sm:w-auto" />
          <BrochureButton
            href={eventConfig.brochure.url}
            available={brochureAvailable}
            fileName={eventConfig.brochure.downloadFileName}
          />
        </div>
      </div>
    </section>
  );
}
