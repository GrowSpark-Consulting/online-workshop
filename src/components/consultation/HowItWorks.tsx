import { CalendarClock, CreditCard, ListChecks, Video } from "lucide-react";
import { offers, offerPriceLabel } from "@/config/offers";
import { Reveal } from "../Reveal";
import { RegisterButton, SectionHeading } from "../ui";

export function HowItWorks() {
  const price = offerPriceLabel(offers.consultation);
  const steps = [
    {
      icon: CreditCard,
      title: `Book & pay ${price}`,
      text: "Fill in a few details about you and your business, and pay securely online via Razorpay.",
    },
    {
      icon: CalendarClock,
      title: "We call you to schedule",
      text: "Our team contacts you on your phone and email to fix a date and time that suits you.",
    },
    {
      icon: Video,
      title: "Your 60-minute session",
      text: "A focused one-on-one video call about your business and the challenge you want to solve.",
    },
    {
      icon: ListChecks,
      title: "Leave with clear next steps",
      text: "Practical, prioritised actions you can start working on straight after the call.",
    },
  ];

  return (
    <section className="dark-section relative overflow-hidden bg-ink-950 py-14 sm:py-24 lg:py-28" aria-labelledby="how-title">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[120px]" />

      <div className="container relative">
        <SectionHeading
          dark
          eyebrow="How it works"
          title={<span id="how-title">From Booking to Clarity in Four Simple Steps</span>}
        />

        <ol className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 70} className="relative">
              <div className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-400/30 bg-ink-800 text-brand-300">
                    <s.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Step {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 text-lg text-white">{s.title}</h3>
                <p className="mt-1.5 leading-relaxed text-slate-300">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>

        <div className="mt-10 text-center sm:mt-14">
          <RegisterButton label={`Book Your Session for ${price}`} className="w-full sm:w-auto" />
        </div>
      </div>
    </section>
  );
}
