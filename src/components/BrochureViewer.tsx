"use client";

import { Download, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { BrochurePlaceholder } from "./BrochurePlaceholder";

// Worker is copied to /public on install (scripts/copy-pdf-worker.mjs) – no CDN needed.
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

/**
 * Scrollable, mobile-friendly PDF viewer rendered with pdf.js (works on iOS and
 * Android, where native inline PDF viewers are unreliable). Pages are rendered
 * lazily as they scroll into view.
 */
export function BrochureViewer({ url, downloadFileName }: { url: string; downloadFileName: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (failed) {
    return <BrochurePlaceholder message="We couldn't load the brochure right now. Please try again later." />;
  }

  const pageWidth = Math.max(240, (width - 32) * zoom);

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lift">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <p className="truncate text-sm font-semibold text-ink-900">
          Workshop Brochure{numPages ? <span className="font-normal text-slate-500"> · {numPages} pages</span> : null}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <a href={url} target="_blank" rel="noopener" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Open brochure in a new tab">
            <Maximize2 className="h-4 w-4" />
          </a>
          <a
            href={url}
            download={downloadFileName}
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-ink-950 px-3 py-2 text-xs font-semibold text-white hover:bg-ink-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden /> Download
          </a>
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-[70vh] max-h-[760px] min-h-[420px] overflow-auto overscroll-contain bg-slate-100 p-4"
        tabIndex={0}
        aria-label="Workshop brochure pages"
      >
        {width > 0 && (
          <Document
            file={url}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            onLoadError={() => setFailed(true)}
            onSourceError={() => setFailed(true)}
            loading={<div className="py-24 text-center text-sm text-slate-500">Loading brochure…</div>}
            className="flex flex-col items-center gap-4"
          >
            {Array.from({ length: numPages }, (_, i) => (
              <LazyPage key={i} pageNumber={i + 1} width={pageWidth} />
            ))}
          </Document>
        )}
      </div>
    </div>
  );
}

function LazyPage({ pageNumber, width }: { pageNumber: number; width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 2);

  useEffect(() => {
    if (visible || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: "600px 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className="pdf-page shadow-md" style={{ minHeight: visible ? undefined : width * 1.414, width }}>
      {visible && (
        <Page pageNumber={pageNumber} width={width} renderTextLayer={false} renderAnnotationLayer={false} />
      )}
    </div>
  );
}
