import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { eventConfig, priceLabel } from "@/config/event";
import { MetaPixel } from "@/components/MetaPixel";
import "./globals.css";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: eventConfig.seo.title,
  description: eventConfig.seo.description,
  keywords: eventConfig.seo.keywords,
  applicationName: eventConfig.name,
  authors: [{ name: eventConfig.organiser }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: eventConfig.organiser,
    title: `${eventConfig.name} – Register for ${priceLabel}`,
    description: eventConfig.seo.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${eventConfig.name} – Register for ${priceLabel}`,
    description: eventConfig.seo.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#050814",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={font.variable}>
      <body>
        {children}
        <MetaPixel />
      </body>
    </html>
  );
}
