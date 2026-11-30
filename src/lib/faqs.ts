import { faqs, type Faq } from "@/config/event";
import { scheduleSentence } from "@/components/ScheduleChips";

/** FAQs from the config, plus "When is the workshop?" once a date is set. */
export function getFaqs(): Faq[] {
  const when = scheduleSentence();
  if (!when) return faqs;
  const list = [...faqs];
  list.splice(2, 0, { q: "When is the workshop?", a: when });
  return list;
}
