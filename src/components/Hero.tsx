import { CalendarDays, Clock, MonitorPlay, ShieldCheck, Timer } from "lucide-react";
import { eventConfig } from "@/config/event";
import { HeroVisual } from "./HeroVisual";
import { BrochureButton, PricePill, RegisterButton } from "./ui";

export function Hero({ brochureAvailable }: { brochureAvailable: boolean }) {
  const { schedule } = eventConfig;
  const chips = [
    schedule.date && { icon: CalendarDays, text: schedule.date },
    schedule.time && { icon: Clock, text: schedule.time },
    schedule.format && { icon: MonitorPlay, text: schedule.format },
    schedule.duration && { icon: Timer, text: schedule.duration },
  ].filter(Boolean) as { icon: typeof Clock; text: string }[];

  return (
    <section id="top" className="dark-section relative overflow-hidden bg-ink-950 pb-14 pt-24 sm:pb-24 sm:pt-32 lg:pt-36">
      {/* background */}
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[380px] w-[480px] rounded-full bg-accent-500/10 blur-[120px]" />

      <div className="container relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div className="text-center lg:text-left">
          <p className="eyebrow justify-center lg:justify-start">
            <span className="hidden h-px w-8 bg-brand-400 sm:block" />
            GrowSpark Consulting presents
          </p>

          <h1 className="mt-5 text-[2.05rem] font-extrabold leading-[1.1] text-white min-[400px]:text-[2.3rem] sm:mt-6 sm:text-5xl lg:text-[3.5rem]">
            Your Business Is Ready to Grow.{" "}
            <span className="text-gradient">Are Your Systems Ready to Scale?</span>
          </h1>

          <p className="mt-5 text-lg font-bold text-white sm:text-2xl">{eventConfig.name}</p>
          <p className="mx-auto mt-2 max-w-xl text-base leading-relaxed text-slate-300 sm:mt-3 sm:text-lg lg:mx-0">
            A practical, interactive workshop for business owners who want to scale revenue, improve profit, build a
            stronger team, and create systems that support business growth.
          </p>

          {chips.length > 0 && (
            <ul className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
              {chips.map((c) => (
                <li
                  key={c.text}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm text-slate-200"
                >
                  <c.icon className="h-4 w-4 text-brand-300" aria-hidden />
                  {c.text}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-7">
            <PricePill />
          </div>
          <p className="mx-auto mt-4 max-w-xl text-[0.95rem] leading-relaxed text-slate-400 sm:text-base lg:mx-0">
            Identify your business bottlenecks, discover growth opportunities, and build your 90-day business scaling
            blueprint.
          </p>

          <div id="hero-cta" className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <RegisterButton className="w-full sm:w-auto" />
            <BrochureButton
              href={eventConfig.brochure.url}
              available={brochureAvailable}
              fileName={eventConfig.brochure.downloadFileName}
            />
          </div>

          <p className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-400 lg:justify-start">
            <ShieldCheck className="h-4 w-4 text-brand-400" aria-hidden />
            Secure payment powered by Razorpay
          </p>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}
