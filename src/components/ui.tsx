import { ArrowRight, Download } from "lucide-react";
import { priceLabel } from "@/config/event";

/** All registration CTAs scroll to the form – the single conversion point. */
export function RegisterButton({
  label = `Register Now for ${priceLabel}`,
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <a href="#register" className={`btn-glow ${className}`}>
      {label}
      <ArrowRight aria-hidden className="h-5 w-5" strokeWidth={2.5} />
    </a>
  );
}

export function BrochureButton({
  href,
  available,
  fileName,
  tone = "dark",
  label = "Download Workshop Brochure",
}: {
  href: string;
  available: boolean;
  fileName: string;
  tone?: "dark" | "light";
  label?: string;
}) {
  const cls = tone === "dark" ? "btn-secondary-dark" : "btn-secondary-light";
  // If the PDF isn't uploaded yet, take visitors to the brochure section instead of a broken link.
  return available ? (
    <a href={href} download={fileName} className={cls}>
      <Download aria-hidden className="h-5 w-5" />
      {label}
    </a>
  ) : (
    <a href="#brochure" className={cls}>
      <Download aria-hidden className="h-5 w-5" />
      {label}
    </a>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "center",
  dark = false,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "center" | "left";
  dark?: boolean;
}) {
  return (
    <div className={`max-w-3xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
      <h2 className={`text-[1.75rem] leading-[1.15] sm:text-4xl lg:text-[2.75rem] ${dark ? "text-white" : ""}`}>{title}</h2>
      {intro && (
        <p className={`mt-4 text-base leading-relaxed sm:mt-5 sm:text-lg ${dark ? "text-slate-300" : "text-slate-600"}`}>{intro}</p>
      )}
    </div>
  );
}

export function PricePill({
  dark = true,
  prefix = "Register for just",
  price = priceLabel,
}: {
  dark?: boolean;
  prefix?: string;
  price?: string;
}) {
  return (
    <div
      className={`inline-flex items-baseline gap-2 rounded-2xl border px-5 py-3 ${
        dark ? "border-brand-400/30 bg-brand-400/10 text-white" : "border-brand-500/25 bg-brand-50 text-ink-900"
      }`}
    >
      <span className={`text-sm font-medium ${dark ? "text-slate-300" : "text-slate-600"}`}>{prefix}</span>
      <span className={`text-3xl font-extrabold tracking-tight ${dark ? "text-brand-300" : "text-brand-600"}`}>
        {price}
      </span>
      <span className={`text-sm font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>only</span>
    </div>
  );
}
