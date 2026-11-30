import { CheckCircle2, ShieldCheck } from "lucide-react";
import { eventConfig, priceLabel } from "@/config/event";
import { RegistrationForm } from "../RegistrationForm";
import { ScheduleChips } from "../ScheduleChips";

const included = [
  "Interactive business scaling workshop",
  "Business X-Ray & bottleneck assessments",
  "Automation readiness & owner dependency tests",
  "Marketing & sales funnel diagnosis",
  "Your own 90-Day Scaling Blueprint",
];

export function Register() {
  return (
    <section
      id="register"
      className="dark-section relative overflow-hidden bg-ink-950 py-14 sm:py-24 lg:py-28"
      aria-labelledby="register-title"
    >
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-40 top-20 h-[420px] w-[520px] rounded-full bg-brand-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[420px] w-[520px] rounded-full bg-accent-500/10 blur-[120px]" />

      <div className="container relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <p className="eyebrow mb-4">Registration</p>
          <h2 id="register-title" className="text-[1.75rem] leading-[1.15] text-white sm:text-4xl lg:text-[2.75rem]">
            Reserve Your Workshop Registration for {priceLabel}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-300">
            Complete your details and proceed to secure payment.
          </p>
          <ScheduleChips className="mt-6" />

          <ul className="mt-6 space-y-2.5 sm:mt-8 sm:space-y-3">
            {included.map((i) => (
              <li key={i} className="flex gap-3 text-slate-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden />
                {i}
              </li>
            ))}
          </ul>

          <div className="mt-8 hidden items-center gap-4 sm:inline-flex rounded-2xl border border-white/10 bg-white/5 p-5">
            <div>
              <p className="text-sm font-medium text-slate-400">Workshop Registration</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-white">{priceLabel}</span>
                <span className="font-semibold text-brand-300">only</span>
              </p>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-3 -z-0 rounded-[2rem] bg-gradient-to-br from-brand-400/30 via-transparent to-accent-500/25 blur-2xl" aria-hidden />
          <div className="relative rounded-3xl bg-white p-5 shadow-2xl sm:p-9">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
              <div>
                <p className="text-lg font-bold text-ink-900">{eventConfig.name}</p>
                <p className="text-sm text-slate-500">All fields are required</p>
              </div>
              <p className="rounded-full bg-brand-50 px-3.5 py-1.5 text-sm font-bold text-brand-700 ring-1 ring-brand-100">
                Workshop Registration: {priceLabel} only
              </p>
            </div>
            <RegistrationForm />
            <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden />
              Payments are processed securely by Razorpay. We never see your card or UPI details.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
