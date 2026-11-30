import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { eventConfig, type LegalSlug } from "@/config/event";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(eventConfig.legal).map((legal) => ({ legal }));
}

type Props = { params: Promise<{ legal: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { legal } = await params;
  const page = eventConfig.legal[legal as LegalSlug];
  return { title: page ? `${page.title} | ${eventConfig.organiser}` : "Not found" };
}

/** Legal pages – content comes from eventConfig.legal (to be supplied by GrowSpark). */
export default async function LegalPage({ params }: Props) {
  const { legal } = await params;
  const page = eventConfig.legal[legal as LegalSlug];
  if (!page) notFound();

  return (
    <main className="min-h-dvh bg-slate-50">
      <div className="dark-section bg-ink-950">
        <div className="container flex h-16 items-center">
          <Link href="/" aria-label="Back to home">
            <Logo />
          </Link>
        </div>
      </div>
      <article className="container max-w-3xl py-16">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to {eventConfig.name}
        </Link>
        <h1 className="mt-6 text-4xl">{page.title}</h1>
        {page.body ? (
          <div className="mt-8 space-y-4 whitespace-pre-line leading-relaxed text-slate-700">{page.body}</div>
        ) : (
          <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-slate-500">
            This policy will be published by {eventConfig.organiser} shortly.
          </p>
        )}
      </article>
    </main>
  );
}
