import { Megaphone, PiggyBank, TrendingDown, UserCog, UserRoundX, Workflow } from "lucide-react";
import { Reveal } from "../Reveal";
import { SectionHeading } from "../ui";

const problems = [
  {
    icon: TrendingDown,
    title: "Revenue growth feels inconsistent",
    text: "Good months are followed by slow ones, and it is hard to predict what comes next.",
  },
  {
    icon: UserCog,
    title: "Every important decision depends on the owner",
    text: "Work slows down or stops whenever you are not available.",
  },
  {
    icon: UserRoundX,
    title: "Hiring and managing employees is challenging",
    text: "Finding the right people, delegating and keeping them accountable takes up your day.",
  },
  {
    icon: Megaphone,
    title: "Marketing generates enquiries, not enough sales",
    text: "Leads come in, but too few of them turn into paying customers.",
  },
  {
    icon: Workflow,
    title: "Manual processes consume valuable time",
    text: "Repetitive tasks, follow-ups and paperwork leave little time for growth.",
  },
  {
    icon: PiggyBank,
    title: "Growth is affecting profitability",
    text: "Sales are increasing, yet margins and cash flow feel tighter than before.",
  },
];

export function Problems() {
  return (
    <section className="bg-slate-50 py-14 sm:py-24 lg:py-28" aria-labelledby="problems-title">
      <div className="container">
        <SectionHeading
          eyebrow="Sound familiar?"
          title={<span id="problems-title">Growing a Business Shouldn&apos;t Mean Managing Every Problem Yourself.</span>}
        />

        <ul className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {problems.map((p, i) => (
            <Reveal as="li" key={p.title} delay={i * 60} className="card group flex gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift sm:block sm:p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 ring-1 ring-rose-100">
                <p.icon className="h-5 w-5" aria-hidden />
              </div>
              <div>
                <h3 className="text-base leading-snug sm:mt-5 sm:text-lg">{p.title}</h3>
                <p className="mt-1 text-[0.95rem] leading-relaxed text-slate-600 sm:mt-2 sm:text-base">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal className="mx-auto mt-10 max-w-3xl rounded-2xl bg-ink-950 px-5 py-7 text-center sm:mt-14 sm:px-10 sm:py-8">
          <p className="text-lg font-semibold leading-relaxed text-white sm:text-2xl">
            The solution is not simply working harder.{" "}
            <span className="text-gradient">It is building a business that is structured to scale.</span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
