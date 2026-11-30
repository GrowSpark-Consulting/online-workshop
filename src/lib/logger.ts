type Level = "debug" | "info" | "warn" | "error";

function serialiseError(err: unknown) {
  if (err instanceof Error) return { name: err.name, message: err.message, stack: err.stack };
  return err;
}

function log(level: Level, msg: string, meta?: Record<string, unknown>) {
  const entry: Record<string, unknown> = { level, time: new Date().toISOString(), msg };
  if (meta) {
    for (const [k, v] of Object.entries(meta)) entry[k] = k === "err" ? serialiseError(v) : v;
  }
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else if (level === "debug") {
    if (process.env.NODE_ENV !== "production") console.debug(line);
  } else console.log(line);
}

/** Structured JSON logger – works with any log drain (Vercel, Datadog, Logtail…). */
export const logger = {
  debug: (msg: string, meta?: Record<string, unknown>) => log("debug", msg, meta),
  info: (msg: string, meta?: Record<string, unknown>) => log("info", msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) => log("warn", msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => log("error", msg, meta),
};

/** Mask PII for logs: "ravi@example.com" → "ra***@example.com" */
export function maskEmail(email: string) {
  const [u, d] = email.split("@");
  return `${u.slice(0, 2)}***@${d ?? ""}`;
}
