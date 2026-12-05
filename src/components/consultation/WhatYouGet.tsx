import { CheckCircle2, Compass, Lightbulb, MessageCircleQuestion, Route } from "lucide-react";
import { Reveal } from "../Reveal";
import { SectionHeading } from "../ui";

const outcomes = [
  {
    icon: Compass,
    title: "Clarity on your biggest bottleneck",
    text: "Pinpoint what is really holding your growth back right now.",
  },
  {
    icon: Route,
    title: "Prioritised next steps",
    text: "Know what to work on first, and what can wait.",
  },
  {
    icon: Lightbulb,
    title: "Practical recommendations",
    text: "Specific ideas for your strategy, team, systems, marketing or automation.",
  },
  {
    icon: MessageCircleQuestion,
    title: "Answers to your questions",
    text: "Bring the questions you have been carrying around – we work through them together.",
  },
];

const forWho = [
  "Small and mid-sized business owners",
  "Founders and entrepreneurs",
  "Service, retail and trading businesses",
  "Owners who want advice on their own business, not general training",
];

export function WhatYouGet() {
  return (
    <section className="bg-slate-50 py-14 sm:py-24 lg:py-28" aria-labelledby="get-title">
      <div className="container">
        <SectionHeading
          eyebrow="What you walk away with"
          title={<span id="get-title">One Focused Hour. Practical Answers for Your Business.</span>}
        />

        <ul className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {outcomes.map((o, i) => (
            <Reveal
              as="li"
              key={o.title}
              delay={i * 60}
              className="card flex gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift sm:block sm:p-6"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-md shadow-brand-500/25">
                <o.icon className="h-6 w-6" aria-hidden />
              </div>
              <div>
                <h3 className="text-base sm:mt-5 sm:text-lg">{o.title}</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-slate-600 sm:mt-2 sm:text-base">{o.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mx-auto mt-10 max-w-3xl rounded-2xl bg-ink-950 px-5 py-7 sm:mt-14 sm:px-10 sm:py-8">
          <p className="text-center text-sm font-bold uppercase tracking-widest text-brand-300">Who it&apos;s for</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {forWho.map((w) => (
              <li key={w} className="flex gap-3 text-slate-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden />
                {w}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
