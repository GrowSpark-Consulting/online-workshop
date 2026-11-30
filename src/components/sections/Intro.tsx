import { ClipboardCheck, PenLine, Presentation, X } from "lucide-react";
import { priceLabel } from "@/config/event";
import { Reveal } from "../Reveal";
import { PricePill, RegisterButton } from "../ui";

export function Intro() {
  return (
    <section className="py-14 sm:py-24 lg:py-28" aria-labelledby="intro-title">
      <div className="container grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="eyebrow mb-4">The workshop</p>
          <h2 id="intro-title" className="text-[1.75rem] leading-[1.15] sm:text-4xl lg:text-[2.75rem]">
            Introducing The Business Scaling Lab
          </h2>
          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:mt-6 sm:text-lg">
            This is not a webinar where you sit back and watch a presentation. The Business Scaling Lab is an{" "}
            <strong className="font-semibold text-ink-900">interactive business scaling workshop</strong> where you work
            on your own business.
          </p>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            You will analyse your current situation, identify the constraints holding back your growth, and develop
            practical strategies you can put into action straight away.
          </p>
          <div className="mt-8">
            <PricePill dark={false} prefix="Join the workshop for just" />
          </div>
          <div className="mt-8">
            <RegisterButton label={`Join The Business Scaling Lab for ${priceLabel}`} className="w-full text-[0.95rem] sm:w-auto sm:text-base" />
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Typical webinar</p>
              <ul className="mt-5 space-y-3 text-slate-500">
                {["Watch slides passively", "Generic advice", "Notes you never revisit"].map((t) => (
                  <li key={t} className="flex gap-3">
                    <X className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative rounded-2xl bg-ink-950 p-6 text-white shadow-lift ring-1 ring-brand-400/30">
              <div className="absolute -inset-px -z-10 rounded-2xl bg-gradient-to-br from-brand-400/40 to-accent-500/30 blur-xl" />
              <p className="text-sm font-bold uppercase tracking-widest text-brand-300">Business Scaling Lab</p>
              <ul className="mt-5 space-y-3 text-slate-200">
                {[
                  { icon: ClipboardCheck, t: "Assess your own business" },
                  { icon: PenLine, t: "Hands-on exercises" },
                  { icon: Presentation, t: "Leave with a 90-day plan" },
                ].map(({ icon: Icon, t }) => (
                  <li key={t} className="flex gap-3">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
