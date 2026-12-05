import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import { eventConfig } from "@/config/event";

/**
 * Hero portrait with two small illustrative overlays (growth curve and 90-day
 * blueprint). The overlays contain no real numbers or statistics.
 */
export function HeroVisual({ badge = "90-Day Blueprint" }: { badge?: string }) {
  const { host } = eventConfig;
  return (
    <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[400px] lg:max-w-[460px]">
      {/* glow */}
      <div className="absolute inset-x-0 bottom-0 top-10 -z-10 rounded-full bg-brand-500/25 blur-3xl" aria-hidden />
      <div className="absolute -right-6 top-0 -z-10 h-40 w-40 rounded-full bg-accent-500/20 blur-3xl" aria-hidden />

      <figure className="relative">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-ink-800 shadow-2xl shadow-black/50">
          <Image
            src={host.photo}
            alt={host.photoAlt}
            width={900}
            height={1077}
            priority
            sizes="(min-width: 1024px) 460px, (min-width: 640px) 400px, 300px"
            className="h-auto w-full"
          />
          {/* fade into the hero background */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink-950 via-ink-950/60 to-transparent" aria-hidden />
          {(host.name || host.role) && (
            <figcaption className="absolute inset-x-0 bottom-0 p-5 text-center">
              {host.name && <p className="text-lg font-bold text-white">{host.name}</p>}
              {host.role && <p className="text-sm text-slate-300">{host.role}</p>}
            </figcaption>
          )}
        </div>

        {/* Overlay: illustrative growth curve */}
        <div
          className="absolute -left-4 top-[54%] w-36 animate-float sm:top-[12%] rounded-2xl border border-white/10 bg-ink-900/90 p-3 shadow-xl backdrop-blur sm:-left-10 sm:w-44"
          aria-hidden
        >
          <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-slate-400">Growth path</p>
          <svg viewBox="0 0 160 60" className="mt-2 h-10 w-full">
            <defs>
              <linearGradient id="hv-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#34D399" />
                <stop offset="1" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <path
              d="M2 50 C30 49 45 46 62 44 C90 38 110 24 158 6"
              fill="none"
              stroke="url(#hv-line)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="600"
              className="animate-draw-line"
            />
            <circle cx="158" cy="6" r="4" fill="#34D399" />
          </svg>
        </div>

        {/* Overlay: 90-day blueprint */}
        <div
          className="absolute -right-3 bottom-[18%] animate-float rounded-2xl border border-white/10 bg-ink-900/90 p-3 shadow-xl backdrop-blur sm:-right-8"
          style={{ animationDelay: "1.5s" }}
          aria-hidden
        >
          <p className="flex items-center gap-1.5 text-xs font-bold text-white sm:text-sm">
            <CheckCircle2 className="h-4 w-4 text-brand-400" /> {badge}
          </p>
          <div className="mt-2 space-y-1.5">
            <div className="h-1.5 w-24 rounded-full bg-brand-400/70 sm:w-28" />
            <div className="h-1.5 w-16 rounded-full bg-white/15 sm:w-20" />
            <div className="h-1.5 w-20 rounded-full bg-white/15 sm:w-24" />
          </div>
        </div>
      </figure>
    </div>
  );
}
