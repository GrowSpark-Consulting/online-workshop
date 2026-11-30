import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { SuccessStatus } from "./SuccessStatus";

export const metadata: Metadata = {
  title: "Registration Status | The Business Scaling Lab",
  robots: { index: false, follow: false },
};

export default function SuccessPage() {
  return (
    <main className="dark-section relative flex min-h-dvh flex-col overflow-hidden bg-ink-950">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-[130px]" />
      <div className="container relative py-6">
        <Link href="/" aria-label="Back to The Business Scaling Lab">
          <Logo />
        </Link>
      </div>
      <div className="container relative flex flex-1 items-center justify-center py-12">
        <Suspense fallback={null}>
          <SuccessStatus />
        </Suspense>
      </div>
    </main>
  );
}
