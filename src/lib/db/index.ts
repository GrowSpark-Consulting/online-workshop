import "server-only";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { FileStore } from "./file-store";
import { PgStore } from "./pg-store";
import type { RegistrationStore } from "./types";

export type { Registration, PaymentStatus, RegistrationStore } from "./types";

const globalForStore = globalThis as unknown as { __registrationStore?: RegistrationStore };

/** Returns the configured store (PostgreSQL if DATABASE_URL is set, else JSON file). */
export function getStore(): RegistrationStore {
  if (!globalForStore.__registrationStore) {
    if (env.databaseUrl) {
      globalForStore.__registrationStore = new PgStore(env.databaseUrl);
    } else {
      if (process.env.VERCEL) {
        // Vercel's filesystem is read-only and temporary: registrations would be lost.
        logger.error("DATABASE_URL is not set. Add a Postgres database (Vercel → Storage → Neon) and redeploy.");
        throw new Error("Storage not configured: DATABASE_URL is required on Vercel");
      }
      globalForStore.__registrationStore = new FileStore(env.dataDir);
    }
  }
  return globalForStore.__registrationStore;
}
