import crypto from "node:crypto";
import { processCrmQueue } from "@/lib/crm-sync";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { jsonError, jsonOk } from "@/lib/request";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Retries pending Zoho CRM syncs. Schedule every 5 minutes:
 *   • Vercel: see vercel.json (Vercel sends "Authorization: Bearer $CRON_SECRET")
 *   • VPS: curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/crm-sync
 */
async function handle(req: Request) {
  const secret = env.cronSecret;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const ok =
    !!secret &&
    given.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return jsonError(401, "Unauthorized");

  try {
    const result = await processCrmQueue(50);
    return jsonOk(result);
  } catch (err) {
    logger.error("CRM cron failed", { err });
    return jsonError(500, "CRM sync failed");
  }
}

export const GET = handle;
export const POST = handle;
