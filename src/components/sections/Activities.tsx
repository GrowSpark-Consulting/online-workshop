import { Activity, CalendarCheck, Filter, Gauge, Radar, ScanSearch, UserCheck } from "lucide-react";
import { priceLabel } from "@/config/event";
import { Reveal } from "../Reveal";
import { RegisterButton, SectionHeading } from "../ui";

const phases = ["Diagnose", "Analyse", "Identify", "Improve", "Scale"];

const activities = [
  { icon: ScanSearch, title: "Business X-Ray", text: "Understand your current business position." },
  { icon: Activity, title: "Revenue Scaling Exercise", text: "Identify opportunities to increase revenue and profit." },
  { icon: Radar, title: "Business Bottleneck Assessment", text: "Find what is restricting your growth." },
  { icon: Gauge, title: "Automation Readiness Test", text: "Identify repetitive tasks and automation opportunities." },
  { icon: UserCheck, title: "Owner Dependency Test", text: "Understand how much your business depends on you." },
  { icon: Filter, title: "Marketing & Sales Funnel Diagnosis", text: "Identify where potential customers are being lost." },
  { icon: CalendarCheck, title: "90-Day Scaling Blueprint", text: "Create your own practical business growth action plan." },
];

export function Activities() {
  return (
    <section className="dark-section relative overflow-hidden bg-ink-950 py-14 sm:py-24 lg:py-28" aria-labelledby="activities-title">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[120px]" />

      <div className="container relative">
        <SectionHeading
          dark
          eyebrow="Interactive workshop activities"
          title={<span id="activities-title">Don&apos;t Just Learn. Work on Your Business.</span>}
          intro="Seven hands-on activities take you from understanding where your business is today to a clear plan for where it goes next."
        />

        {/* Phase stepper */}
        <Reveal className="mx-auto mt-8 max-w-4xl sm:mt-12">
          <ol className="flex flex-wrap items-center justify-center gap-y-3 text-xs font-semibold min-[400px]:text-sm sm:text-base">
            {phases.map((p, i) => (
              <li key={p} className="flex items-center">
                <span className="rounded-full border border-brand-400/30 bg-brand-400/10 px-3 py-1.5 text-brand-300 sm:px-4 sm:py-2">
                  {p}
                </span>
                {i < phases.length - 1 && (
                  <span className="mx-1 text-slate-500 sm:mx-3" aria-hidden>
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Connected journey */}
        <ol className="relative mx-auto mt-10 max-w-3xl sm:mt-14">
          <div
            className="absolute bottom-6 left-[1.375rem] top-6 w-px bg-gradient-to-b from-brand-400/60 via-accent-400/40 to-brand-400/60 sm:left-1/2"
            aria-hidden
          />
          {activities.map((a, i) => {
            const right = i % 2 === 1;
            return (
              <Reveal as="li" key={a.title} delay={i * 50} className="relative mb-4 last:mb-0">
                <div className={`flex items-start gap-4 sm:relative sm:gap-5 sm:w-1/2 ${right ? "sm:ml-auto sm:pl-10" : "sm:flex-row-reverse sm:pr-10 sm:text-right"}`}>
                  <div
                    className={`relative z-10 flex h-11 w-11 shrink-0 sm:h-[3.25rem] sm:w-[3.25rem] items-center justify-center rounded-2xl border border-brand-400/30 bg-ink-800 text-brand-300 shadow-lg shadow-brand-500/10 sm:absolute sm:top-1 ${
                      right ? "sm:-left-[1.625rem]" : "sm:-right-[1.625rem]"
                    }`}
                  >
                    <a.icon className="h-6 w-6" aria-hidden />
                  </div>
                  <div className={`flex-1 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm sm:p-5`}>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      Activity {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1.5 text-lg text-white">{a.title}</h3>
                    <p className="mt-1 leading-relaxed text-slate-300">{a.text}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ol>

        <div className="mt-10 text-center sm:mt-14">
          <RegisterButton label={`Secure Your Registration for ${priceLabel}`} className="w-full sm:w-auto" />
        </div>
      </div>
    </section>
  );
}
