import "server-only";
import { Pool } from "pg";
import type { Mutator, Registration, RegistrationStore } from "./types";

/**
 * PostgreSQL store (recommended for production and required on serverless).
 * The full registration is stored as JSONB, with indexed columns for lookups.
 * Tables are created automatically on first use.
 */
export class PgStore implements RegistrationStore {
  private pool: Pool;
  private ready: Promise<void> | null = null;

  constructor(connectionString: string) {
    // TLS is controlled by the connection string. Providers such as Neon give
    // "sslmode=require", which pg already treats as full certificate verification;
    // spell that out as "verify-full" so the behaviour stays the same in pg v9.
    const conn = connectionString.replace(/sslmode=(require|prefer|verify-ca)\b/, "sslmode=verify-full");
    this.pool = new Pool({ connectionString: conn, max: 5 });
  }

  private init() {
    this.ready ??= (async () => {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS registrations (
          id TEXT PRIMARY KEY,
          event_slug TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT NOT NULL,
          razorpay_order_id TEXT,
          status TEXT NOT NULL,
          crm_sync_status TEXT NOT NULL,
          crm_next_attempt_at TIMESTAMPTZ,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS registrations_event_email_idx ON registrations (event_slug, email);
        CREATE INDEX IF NOT EXISTS registrations_event_phone_idx ON registrations (event_slug, phone);
        CREATE UNIQUE INDEX IF NOT EXISTS registrations_order_idx ON registrations (razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
        CREATE INDEX IF NOT EXISTS registrations_crm_idx ON registrations (crm_sync_status, crm_next_attempt_at);
        CREATE TABLE IF NOT EXISTS webhook_events (
          event_id TEXT PRIMARY KEY,
          received_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
    })().catch((err) => {
      this.ready = null;
      throw err;
    });
    return this.ready;
  }

  private row(reg: Registration) {
    return [
      reg.id,
      reg.eventSlug,
      reg.email,
      reg.phone,
      reg.razorpayOrderId,
      reg.status,
      reg.crmSyncStatus,
      reg.crmNextAttemptAt,
      JSON.stringify(reg),
    ];
  }

  async get(id: string) {
    await this.init();
    const r = await this.pool.query("SELECT data FROM registrations WHERE id = $1", [id]);
    return (r.rows[0]?.data as Registration) ?? null;
  }

  async findByOrderId(orderId: string) {
    await this.init();
    const r = await this.pool.query("SELECT data FROM registrations WHERE razorpay_order_id = $1", [orderId]);
    return (r.rows[0]?.data as Registration) ?? null;
  }

  async findByContact(eventSlugs: string[], email: string, phone: string) {
    await this.init();
    const r = await this.pool.query(
      `SELECT data FROM registrations
       WHERE event_slug = ANY($1::text[]) AND (email = $2 OR phone = $3)
       ORDER BY (status = 'paid') DESC, created_at DESC LIMIT 1`,
      [eventSlugs, email, phone],
    );
    return (r.rows[0]?.data as Registration) ?? null;
  }

  async insert(reg: Registration) {
    await this.init();
    await this.pool.query(
      `INSERT INTO registrations (id, event_slug, email, phone, razorpay_order_id, status, crm_sync_status, crm_next_attempt_at, data)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      this.row(reg),
    );
  }

  async update(id: string, mutate: Mutator) {
    await this.init();
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const r = await client.query("SELECT data FROM registrations WHERE id = $1 FOR UPDATE", [id]);
      if (!r.rows[0]) {
        await client.query("ROLLBACK");
        return null;
      }
      const current = r.rows[0].data as Registration;
      const next = mutate(structuredClone(current));
      if (!next) {
        await client.query("ROLLBACK");
        return current;
      }
      const v = this.row(next);
      await client.query(
        `UPDATE registrations SET event_slug=$2, email=$3, phone=$4, razorpay_order_id=$5, status=$6,
           crm_sync_status=$7, crm_next_attempt_at=$8, data=$9, updated_at=now() WHERE id=$1`,
        v,
      );
      await client.query("COMMIT");
      return next;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  async listCrmDue(nowIso: string, limit: number) {
    await this.init();
    const r = await this.pool.query(
      `SELECT data FROM registrations
       WHERE crm_sync_status = 'pending' AND (crm_next_attempt_at IS NULL OR crm_next_attempt_at <= $1)
       ORDER BY updated_at ASC LIMIT $2`,
      [nowIso, limit],
    );
    return r.rows.map((x) => x.data as Registration);
  }

  async claimWebhookEvent(eventId: string) {
    await this.init();
    const r = await this.pool.query(
      "INSERT INTO webhook_events (event_id) VALUES ($1) ON CONFLICT (event_id) DO NOTHING",
      [eventId],
    );
    return r.rowCount === 1;
  }

  async releaseWebhookEvent(eventId: string) {
    await this.init();
    await this.pool.query("DELETE FROM webhook_events WHERE event_id = $1", [eventId]);
  }
}
