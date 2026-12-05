import { type Offer } from "@/config/offers";

/**
 * Registrations are stored under a key per offer "edition":
 *  • Workshop: one edition per date, so someone who attended one date can
 *    register again when the page is reused for a new date.
 *    Key: "<slug>--<date-slug>", e.g. "business-scaling-lab--friday-4-december-2026".
 *  • Consultation: one key ("consultation"); repeat bookings are allowed once
 *    the previous paid booking is older than offer.rebookAfterDays.
 */
export function currentEditionKey(offer: Offer): string {
  const date = offer.rebookAfterDays === null ? offer.schedule.date : null;
  if (!date) return offer.keyPrefix;
  const dateSlug = date
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${offer.keyPrefix}--${dateSlug}`;
}

/**
 * Workshop registrations made before editions existed were stored under the
 * plain slug. They all belong to the 4 December 2026 workshop.
 */
const LEGACY_KEYS: Record<string, string[]> = {
  "business-scaling-lab--friday-4-december-2026": ["business-scaling-lab"],
};

/** Keys whose paid registrations count as "already registered" right now. */
export function editionKeysToMatch(offer: Offer): string[] {
  const key = currentEditionKey(offer);
  return [key, ...(LEGACY_KEYS[key] ?? [])];
}

/** For offers with a re-book window: is this paid booking still recent enough to block a new one? */
export function blocksRebooking(offer: Offer, paidAt: string | null): boolean {
  if (offer.rebookAfterDays === null) return true;
  if (!paidAt) return true;
  return Date.now() - new Date(paidAt).getTime() < offer.rebookAfterDays * 86_400_000;
}
