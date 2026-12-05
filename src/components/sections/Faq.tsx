import { Plus } from "lucide-react";
import { priceLabel, type Faq as FaqItem } from "@/config/event";
import { getFaqs } from "@/lib/faqs";
import { RegisterButton, SectionHeading } from "../ui";

/** Native <details> accordion: keyboard and screen-reader accessible without JS. */
export function Faq({ items, ctaLabel = `Register Now for ${priceLabel}` }: { items?: FaqItem[]; ctaLabel?: string }) {
  return (
    <section className="bg-slate-50 py-14 sm:py-24 lg:py-28" aria-labelledby="faq-title">
      <div className="container max-w-3xl">
        <SectionHeading eyebrow="FAQ" title={<span id="faq-title">Frequently Asked Questions</span>} />
        <div className="mt-8 space-y-3 sm:mt-12">
          {(items ?? getFaqs()).map((f, i) => (
            <details
              key={f.q}
              className="group rounded-2xl border border-slate-200 bg-white shadow-card open:shadow-lift"
              {...(i === 0 ? { open: true } : {})}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left sm:px-6 sm:py-5 font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45 group-open:bg-brand-500 group-open:text-white">
                  <Plus className="h-4 w-4" aria-hidden />
                </span>
              </summary>
              <p className="px-5 pb-5 text-[0.95rem] leading-relaxed sm:px-6 sm:pb-6 sm:text-base text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-12 text-center">
          <RegisterButton label={ctaLabel} />
        </div>
      </div>
    </section>
  );
}
