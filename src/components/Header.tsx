"use client";

import { useEffect, useState } from "react";
import { priceLabel } from "@/config/event";
import { Logo } from "./Logo";

/** Minimal header: logo + one registration CTA. No navigation menu, by design. */
export function Header({ ctaLabel = `Register for ${priceLabel}` }: { ctaLabel?: string }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`dark-section fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled ? "border-b border-white/10 bg-ink-950/85 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="container flex h-16 items-center justify-between sm:h-[4.5rem]">
        <a href="#top" aria-label="GrowSpark Consulting – back to top">
          <Logo />
        </a>
        <a
          href="#register"
          className="hidden rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink-950 transition hover:bg-brand-100 sm:inline-flex"
        >
          {ctaLabel}
        </a>
      </div>
    </header>
  );
}
