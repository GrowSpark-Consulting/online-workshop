import { BookOpenText, Download } from "lucide-react";
import { eventConfig, priceLabel } from "@/config/event";
import { BrochurePlaceholder } from "../BrochurePlaceholder";
import { BrochureViewerLoader } from "../BrochureViewerLoader";
import { RegisterButton } from "../ui";

export function Brochure({ available }: { available: boolean }) {
  const { url, downloadFileName } = eventConfig.brochure;
  return (
    <section id="brochure" className="bg-slate-50 py-14 sm:py-24 lg:py-28" aria-labelledby="brochure-title">
      <div className="container grid grid-cols-1 gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-14">
        <div className="min-w-0 lg:sticky lg:top-28">
          <p className="eyebrow mb-4">Workshop brochure</p>
          <h2 id="brochure-title" className="text-[1.75rem] leading-[1.15] sm:text-4xl lg:text-[2.75rem]">
            Explore the Workshop Brochure
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">
            Discover the workshop structure, practical activities, learning outcomes, and what you will take away from
            the experience.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-start [&>a]:whitespace-nowrap">
            {available ? (
              <>
                <a href={url} target="_blank" rel="noopener" className="btn-secondary-light">
                  <BookOpenText className="h-5 w-5" aria-hidden />
                  View the Workshop Brochure
                </a>
                <a href={url} download={downloadFileName} className="btn-secondary-light">
                  <Download className="h-5 w-5" aria-hidden />
                  Download Brochure
                </a>
              </>
            ) : (
              <p className="text-sm text-slate-500">The brochure will be available here shortly.</p>
            )}
          </div>

          <div className="mt-10 hidden lg:block">
            <RegisterButton label={`Register Now for ${priceLabel}`} />
          </div>
        </div>

        <div className="min-w-0">
          {available ? (
            <BrochureViewerLoader url={url} downloadFileName={downloadFileName} />
          ) : (
            <BrochurePlaceholder />
          )}
          <div className="mt-8 text-center lg:hidden">
            <RegisterButton />
          </div>
        </div>
      </div>
    </section>
  );
}
