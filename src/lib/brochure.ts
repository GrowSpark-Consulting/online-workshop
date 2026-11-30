import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { eventConfig } from "@/config/event";

/**
 * True when the configured brochure exists. Local paths ("/brochure/x.pdf") are
 * checked in /public; absolute URLs are assumed available (the viewer still
 * falls back to a placeholder if loading fails).
 */
export function isBrochureAvailable(): boolean {
  const url = eventConfig.brochure.url;
  if (!url) return false;
  if (/^https?:\/\//i.test(url)) return true;
  return existsSync(path.join(process.cwd(), "public", decodeURIComponent(url.split("?")[0])));
}
