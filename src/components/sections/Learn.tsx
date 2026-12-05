import { Bot, Megaphone, Network, Target, TrendingUp, Users } from "lucide-react";
import { Reveal } from "../Reveal";
import { SectionHeading } from "../ui";

const topics = [
  {
    icon: Target,
    title: "Business Strategy",
    text: "Identify your biggest growth bottleneck and prioritise the right opportunities.",
  },
  {
    icon: TrendingUp,
    title: "Revenue & Profit Growth",
    text: "Understand how to increase revenue while improving profitability.",
  },
  {
    icon: Megaphone,
    title: "Marketing & Sales",
    text: "Identify gaps in your customer acquisition and conversion process.",
  },
  {
    icon: Users,
    title: "Hiring & Team Building",
    text: "Build a capable team, delegate responsibilities, and reduce owner dependency.",
  },
  {
    icon: Network,
    title: "Business Systems & SOPs",
    text: "Create structured processes that help your business operate consistently.",
  },
  {
    icon: Bot,
    title: "Automation & AI",
    text: "Discover repetitive tasks that can be automated to save time and improve efficiency.",
  },
];

export function Learn({
  eyebrow = "What you will learn",
  title = "Six Areas That Decide How Far Your Business Can Scale",
  intro,
}: {
  eyebrow?: string;
  title?: string;
  intro?: string;
}) {
  return (
    <section className="bg-slate-50 py-14 sm:py-24 lg:py-28" aria-labelledby="learn-title">
      <div className="container">
        <SectionHeading
          eyebrow={eyebrow}
          title={<span id="learn-title">{title}</span>}
          intro={intro}
        />
        <ul className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {topics.map((t, i) => (
            <Reveal
              as="li"
              key={t.title}
              delay={i * 60}
              className="card group relative flex gap-4 overflow-hidden p-5 transition sm:block sm:p-7 hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-400/0 blur-2xl transition group-hover:bg-brand-400/20" />
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-md shadow-brand-500/25">
                <t.icon className="h-6 w-6" aria-hidden />
              </div>
              <div>
                <h3 className="text-lg sm:mt-6 sm:text-xl">{t.title}</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-slate-600 sm:mt-2 sm:text-base">{t.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
