"use client";

import dynamic from "next/dynamic";

/** Loads the PDF viewer (pdf.js) only in the browser, and only when needed. */
export const BrochureViewerLoader = dynamic(() => import("./BrochureViewer").then((m) => m.BrochureViewer), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-[3/4] max-h-[720px] w-full items-center justify-center rounded-3xl border border-slate-200 bg-white sm:aspect-[4/3]">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" aria-label="Loading brochure" />
    </div>
  ),
});
