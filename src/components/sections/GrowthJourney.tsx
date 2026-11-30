import { Bot, Building2, Coins, Rocket, SearchCheck, UsersRound } from "lucide-react";
import { Reveal } from "../Reveal";
import { SectionHeading } from "../ui";

const steps = [
  { icon: Building2, title: "Current Business", text: "Where you are today" },
  { icon: SearchCheck, title: "Identify Growth Bottlenecks", text: "What is holding you back" },
  { icon: Coins, title: "Improve Revenue & Profit", text: "Grow the right numbers" },
  { icon: UsersRound, title: "Build Team & Systems", text: "Reduce owner dependency" },
  { icon: Bot, title: "Automate Repetitive Processes", text: "Free up time and capacity" },
  { icon: Rocket, title: "Scalable Business", text: "Ready for the next stage" },
];

/** Conceptual scaling journey. Illustrative only – contains no statistics or promised results. */
export function GrowthJourney() {
  return (
    <section className="py-14 sm:py-24 lg:py-28" aria-labelledby="journey-title">
      <div className="container">
        <SectionHeading
          eyebrow="The scaling journey"
          title={<span id="journey-title">From a Busy Business to a Scalable Business</span>}
          intro="Scaling happens in stages. The workshop helps you see which stage you are in and what to fix next."
        />

        {/* Desktop: rising staircase */}
        <Reveal className="relative mx-auto mt-16 hidden max-w-6xl lg:block">
          <svg viewBox="0 0 1200 360" className="absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="none">
            <defs>
              <linearGradient id="gj-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#94a3b8" stopOpacity="0.5" />
                <stop offset="0.5" stopColor="#10B981" />
                <stop offset="1" stopColor="#0EA5E9" />
              </linearGradient>
              <linearGradient id="gj-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#10B981" stopOpacity="0.12" />
                <stop offset="1" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M100 300 C300 290 380 250 500 210 S800 120 1100 40 L1100 360 L100 360Z" fill="url(#gj-area)" />
            <path
              d="M100 300 C300 290 380 250 500 210 S800 120 1100 40"
              fill="none"
              stroke="url(#gj-line)"
              strokeWidth="3"
              strokeDasharray="8 8"
              strokeLinecap="round"
            />
          </svg>
          <ol className="relative grid h-[360px] grid-cols-6 gap-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col justify-end" style={{ paddingBottom: `${i * 48}px` }}>
                <div
                  className={`rounded-2xl border p-4 text-center shadow-card ${
                    i === steps.length - 1
                      ? "border-brand-400/40 bg-ink-950 text-white shadow-lift"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div
                    className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl ${
                      i === steps.length - 1 ? "bg-gradient-to-br from-brand-400 to-accent-500 text-ink-950" : "bg-brand-50 text-brand-600"
                    }`}
                  >
                    <s.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <p className={`mt-3 text-sm font-bold leading-snug ${i === steps.length - 1 ? "text-white" : "text-ink-900"}`}>
                    {s.title}
                  </p>
                  <p className={`mt-1 text-xs ${i === steps.length - 1 ? "text-slate-300" : "text-slate-500"}`}>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-center text-xs font-medium uppercase tracking-widest text-slate-400">
            Conceptual illustration
          </p>
        </Reveal>

        {/* Mobile / tablet: vertical flow */}
        <ol className="mx-auto mt-12 max-w-md lg:hidden">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 50}>
              <div
                className={`flex items-center gap-4 rounded-2xl border p-4 ${
                  i === steps.length - 1 ? "border-brand-400/40 bg-ink-950 text-white" : "border-slate-200 bg-white shadow-card"
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    i === steps.length - 1 ? "bg-gradient-to-br from-brand-400 to-accent-500 text-ink-950" : "bg-brand-50 text-brand-600"
                  }`}
                >
                  <s.icon className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className={`font-bold ${i === steps.length - 1 ? "text-white" : "text-ink-900"}`}>{s.title}</p>
                  <p className={`text-sm ${i === steps.length - 1 ? "text-slate-300" : "text-slate-500"}`}>{s.text}</p>
                </div>
              </div>
              {i < steps.length - 1 && (
                <div className="flex justify-center py-1.5" aria-hidden>
                  <span className="h-6 w-px bg-gradient-to-b from-brand-400 to-brand-400/20" />
                </div>
              )}
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
