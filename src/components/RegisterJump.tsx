"use client";

import { useEffect } from "react";

const FIRST_FIELD = '#register input[name="fullName"]';

/**
 * Makes every "Register" link (any <a href="#register">) scroll to the form and
 * place the cursor in the first field, so visitors can start typing straight
 * away. On phones this also opens the keyboard. Without JavaScript the links
 * still work as plain #register anchors.
 */
export function RegisterJump() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[href="#register"]');
      if (!link) return;
      const field = document.querySelector<HTMLInputElement>(FIRST_FIELD);
      if (!field) return; // form not on this page – let the browser follow the link
      e.preventDefault();

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      field.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      history.replaceState(null, "", "#register");

      // Focus once scrolling has finished. preventScroll keeps the browser from
      // jumping again; the timeout covers browsers without the "scrollend" event.
      let done = false;
      const focus = () => {
        if (done) return;
        done = true;
        field.focus({ preventScroll: true });
      };
      window.addEventListener("scrollend", focus, { once: true });
      window.setTimeout(focus, reduceMotion ? 0 : 700);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
