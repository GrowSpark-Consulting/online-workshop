import type { MetadataRoute } from "next";
import { eventConfig } from "@/config/event";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...Object.keys(eventConfig.legal).map((slug) => ({ url: `${base}/${slug}`, priority: 0.2 })),
  ];
}
