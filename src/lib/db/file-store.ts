import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Mutator, Registration, RegistrationStore } from "./types";

type FileShape = { registrations: Registration[]; webhookEvents: Record<string, string> };

/**
 * JSON-file store for single-server deployments (VPS, Docker with a volume,
 * local development). All writes are serialised through an in-process lock
 * and written atomically (temp file + rename) so a crash never corrupts data.
 *
 * Not suitable for serverless/multi-instance hosting — set DATABASE_URL there.
 */
export class FileStore implements RegistrationStore {
  private file: string;
  private lock: Promise<unknown> = Promise.resolve();
  private cache: FileShape | null = null;

  constructor(dir: string) {
    this.file = path.resolve(dir, "registrations.json");
  }

  private async load(): Promise<FileShape> {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.file, "utf8");
      this.cache = JSON.parse(raw) as FileShape;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      this.cache = { registrations: [], webhookEvents: {} };
    }
    return this.cache;
  }

  private async persist(data: FileShape) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, this.file);
  }

  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.lock.then(fn, fn);
    this.lock = run.catch(() => undefined);
    return run;
  }

  async get(id: string) {
    const d = await this.load();
    return structuredClone(d.registrations.find((r) => r.id === id) ?? null);
  }

  async findByOrderId(orderId: string) {
    const d = await this.load();
    return structuredClone(d.registrations.find((r) => r.razorpayOrderId === orderId) ?? null);
  }

  async findByContact(eventSlugs: string[], email: string, phone: string) {
    const d = await this.load();
    const matches = d.registrations
      .filter((r) => eventSlugs.includes(r.eventSlug) && (r.email === email || r.phone === phone))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const best = matches.find((r) => r.status === "paid") ?? matches[0] ?? null;
    return structuredClone(best);
  }

  insert(reg: Registration) {
    return this.exclusive(async () => {
      const d = await this.load();
      d.registrations.push(structuredClone(reg));
      await this.persist(d);
    });
  }

  update(id: string, mutate: Mutator) {
    return this.exclusive(async () => {
      const d = await this.load();
      const idx = d.registrations.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const next = mutate(structuredClone(d.registrations[idx]));
      if (!next) return structuredClone(d.registrations[idx]);
      d.registrations[idx] = next;
      await this.persist(d);
      return structuredClone(next);
    });
  }

  async listCrmDue(nowIso: string, limit: number) {
    const d = await this.load();
    return structuredClone(
      d.registrations
        .filter((r) => r.crmSyncStatus === "pending" && (!r.crmNextAttemptAt || r.crmNextAttemptAt <= nowIso))
        .slice(0, limit),
    );
  }

  claimWebhookEvent(eventId: string) {
    return this.exclusive(async () => {
      const d = await this.load();
      if (d.webhookEvents[eventId]) return false;
      d.webhookEvents[eventId] = new Date().toISOString();
      await this.persist(d);
      return true;
    });
  }

  releaseWebhookEvent(eventId: string) {
    return this.exclusive(async () => {
      const d = await this.load();
      delete d.webhookEvents[eventId];
      await this.persist(d);
    });
  }
}
