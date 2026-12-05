"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { priceLabel } from "@/config/event";

/**
 * Floating action button ("Register for ₹199"), bottom-centre on mobile and
 * bottom-right on larger screens. It appears once the hero CTA buttons have scrolled
 * away and hides while the registration form is on screen, so it never covers
 * the form fields or duplicates a visible CTA.
 */
export function StickyMobileCta({ label = `Register for ${priceLabel}` }: { label?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero-cta");
    const form = document.getElementById("register");
    if (!hero || !form || !("IntersectionObserver" in window)) return;
    const visible = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target, e.isIntersecting);
        setShow(!visible.get(hero) && !visible.get(form));
      },
      { threshold: 0.05 },
    );
    io.observe(hero);
    io.observe(form);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] transition-all duration-300 sm:justify-end sm:px-6 sm:pb-6 ${
        show ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
      aria-hidden={!show}
    >
      <a
        href="#register"
        tabIndex={show ? 0 : -1}
        className={`btn-glow px-6 py-3.5 text-[0.95rem] shadow-2xl shadow-black/40 ${show ? "pointer-events-auto" : ""}`}
      >
        {label}
        <ArrowRight className="h-5 w-5" aria-hidden />
      </a>
    </div>
  );
}
