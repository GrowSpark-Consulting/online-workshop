import "server-only";

/** Server-side environment access. Never import this from client components. */
function read(name: string) {
  const v = process.env[name];
  return v && v.trim() !== "" ? v.trim() : undefined;
}

export const env = {
  siteUrl: read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000",
  razorpay: {
    keyId: read("RAZORPAY_KEY_ID"),
    keySecret: read("RAZORPAY_KEY_SECRET"),
    webhookSecret: read("RAZORPAY_WEBHOOK_SECRET"),
  },
  zoho: {
    clientId: read("ZOHO_CLIENT_ID"),
    clientSecret: read("ZOHO_CLIENT_SECRET"),
    refreshToken: read("ZOHO_REFRESH_TOKEN"),
    accountsUrl: read("ZOHO_ACCOUNTS_URL") ?? "https://accounts.zoho.in",
    apiDomain: read("ZOHO_API_DOMAIN") ?? "https://www.zohoapis.in",
    apiVersion: read("ZOHO_API_VERSION") ?? "v7",
  },
  gsheet: {
    url: read("GSHEET_WEBHOOK_URL"),
    secret: read("GSHEET_WEBHOOK_SECRET"),
  },
  email: {
    apiKey: read("RESEND_API_KEY"),
    from: read("EMAIL_FROM") ?? "Grow Spark Consulting <workshop@growsparkconsulting.com>",
    replyTo: read("EMAIL_REPLY_TO"),
  },
  databaseUrl: read("DATABASE_URL"),
  dataDir: read("DATA_DIR") ?? "./data",
  cronSecret: read("CRON_SECRET"),
};

export const isRazorpayConfigured = () => Boolean(env.razorpay.keyId && env.razorpay.keySecret);
export const isZohoConfigured = () =>
  Boolean(env.zoho.clientId && env.zoho.clientSecret && env.zoho.refreshToken);
export const isGsheetConfigured = () => Boolean(env.gsheet.url && env.gsheet.secret);
export const isEmailConfigured = () => Boolean(env.email.apiKey);
