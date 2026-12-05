import { CalendarDays, Clock, MonitorPlay, Timer } from "lucide-react";
import { eventConfig } from "@/config/event";

/** Workshop date / time / format / duration from eventConfig.schedule. Renders nothing until set. */
type Schedule = { date: string | null; time: string | null; format: string | null; duration: string | null };

export function scheduleItems(schedule: Schedule = eventConfig.schedule) {
  return [
    schedule.date && { icon: CalendarDays, label: "Date", text: schedule.date },
    schedule.time && { icon: Clock, label: "Time", text: schedule.time },
    schedule.format && { icon: MonitorPlay, label: "Format", text: schedule.format },
    schedule.duration && { icon: Timer, label: "Duration", text: schedule.duration },
  ].filter(Boolean) as { icon: typeof Clock; label: string; text: string }[];
}

/** One-sentence summary for text contexts (FAQ, metadata). */
export function scheduleSentence() {
  const { date, time, format, duration } = eventConfig.schedule;
  if (!date) return null;
  const when = [date, time].filter(Boolean).join(", ");
  const extra = [format, duration && `duration ${duration}`].filter(Boolean).join(", ");
  return `The workshop takes place on ${when}${extra ? ` (${extra})` : ""}.`;
}

export function ScheduleChips({
  tone = "dark",
  align = "start",
  className = "",
  schedule,
}: {
  tone?: "dark" | "light";
  align?: "start" | "center" | "responsive";
  className?: string;
  /** Defaults to the workshop schedule. */
  schedule?: Schedule;
}) {
  const items = scheduleItems(schedule);
  if (items.length === 0) return null;
  const justify =
    align === "center" ? "justify-center" : align === "responsive" ? "justify-center lg:justify-start" : "justify-start";
  const chip =
    tone === "dark"
      ? "border-white/15 bg-white/[0.06] text-white"
      : "border-slate-200 bg-white text-ink-900 shadow-card";
  return (
    <ul className={`flex flex-wrap gap-2 ${justify} ${className}`} aria-label="Workshop schedule">
      {items.map((c) => (
        <li key={c.label} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold ${chip}`}>
          <c.icon className={`h-4 w-4 ${tone === "dark" ? "text-brand-300" : "text-brand-600"}`} aria-hidden />
          <span className="sr-only">{c.label}: </span>
          {c.text}
        </li>
      ))}
    </ul>
  );
}
