import { eventConfig } from "@/config/event";

/**
 * Each workshop date is a separate "edition". Registrations are de-duplicated
 * per edition, so someone who attended one date can register again when the
 * page is reused for a new date (just change eventConfig.schedule.date).
 *
 * Key format: "<slug>--<date-slug>", e.g. "business-scaling-lab--friday-4-december-2026".
 */
export function currentEditionKey(): string {
  const date = eventConfig.schedule.date;
  if (!date) return eventConfig.slug;
  const dateSlug = date
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${eventConfig.slug}--${dateSlug}`;
}

/**
 * Registrations made before editions existed were stored under the plain slug.
 * They all belong to the 4 December 2026 workshop, so keep matching them for
 * that date only (prevents paying twice for it).
 */
const LEGACY_KEYS: Record<string, string[]> = {
  "business-scaling-lab--friday-4-december-2026": ["business-scaling-lab"],
};

/** Keys whose paid registrations count as "already registered" right now. */
export function editionKeysToMatch(): string[] {
  const key = currentEditionKey();
  return [key, ...(LEGACY_KEYS[key] ?? [])];
}
