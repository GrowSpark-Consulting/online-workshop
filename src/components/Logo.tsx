import Image from "next/image";
import { eventConfig } from "@/config/event";

/**
 * GrowSpark Consulting logo. Uses eventConfig.brand.logoSrc (white wordmark for
 * dark backgrounds) with the company name alongside; falls back to a built-in mark.
 */
export function Logo({ className = "", showName = true }: { className?: string; showName?: boolean }) {
  const { logoSrc, logoAlt, logoWidth, logoHeight } = eventConfig.brand;
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {logoSrc ? (
        <Image
          src={logoSrc}
          alt={logoAlt}
          width={logoWidth}
          height={logoHeight}
          className="h-6 w-auto sm:h-7"
          priority
        />
      ) : (
        <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" role="img" aria-label={logoAlt}>
          <rect width="32" height="32" rx="9" fill="#10B981" />
          <path d="M8 21.5 13.5 16l3.5 3.5L24 12.5" fill="none" stroke="#050814" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {showName && (
        <span className="flex flex-col border-l border-white/20 pl-3 leading-none" aria-hidden={!!logoSrc}>
          <span className="text-[0.8rem] font-bold tracking-tight text-white sm:text-sm">GrowSpark</span>
          <span className="mt-1 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-slate-400">Consulting</span>
        </span>
      )}
    </span>
  );
}
