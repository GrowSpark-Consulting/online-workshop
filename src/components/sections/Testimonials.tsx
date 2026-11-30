import Image from "next/image";
import { Quote } from "lucide-react";
import { eventConfig, type Testimonial } from "@/config/event";
import { Reveal } from "../Reveal";
import { SectionHeading } from "../ui";

/**
 * Testimonials come only from eventConfig.testimonials. Placeholder entries are
 * clearly labelled and are never shown in production builds.
 */
export function Testimonials() {
  const isProd = process.env.NODE_ENV === "production";
  const items = eventConfig.testimonials.filter((t) => !(isProd && t.placeholder));
  if (items.length === 0) return null;

  return (
    <section className="py-14 sm:py-24 lg:py-28" aria-labelledby="testimonials-title">
      <div className="container">
        <SectionHeading
          eyebrow="Client voices"
          title={<span id="testimonials-title">What Business Owners Say About Working With Us</span>}
        />
        <ul className="mt-10 grid snap-x sm:mt-14 snap-mandatory auto-cols-[85%] grid-flow-col gap-5 overflow-x-auto pb-4 sm:auto-cols-[60%] lg:grid-flow-row lg:grid-cols-3 lg:overflow-visible">
          {items.map((t, i) => (
            <Reveal as="li" key={i} delay={i * 80} className="snap-start">
              <TestimonialCard t={t} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <figure
      className={`relative flex h-full flex-col rounded-2xl p-7 ${
        t.placeholder ? "border-2 border-dashed border-amber-300 bg-amber-50/40" : "card"
      }`}
    >
      {t.placeholder && (
        <span className="absolute right-4 top-4 rounded-full bg-amber-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-amber-700">
          Placeholder
        </span>
      )}
      <Quote className="h-8 w-8 text-brand-400" aria-hidden />
      <blockquote className="mt-4 flex-1 text-lg leading-relaxed text-slate-700">“{t.quote}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-5">
        {t.photo ? (
          <Image src={t.photo} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-950 text-sm font-bold text-brand-300">
            {initials(t.name)}
          </span>
        )}
        <span>
          <span className="block font-bold text-ink-900">{t.name}</span>
          <span className="block text-sm text-slate-500">
            {t.business}
            {t.industry ? ` · ${t.industry}` : ""}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
