/**
 * Zoho CRM field mapping – STANDARD FIELDS ONLY (no custom fields needed).
 *
 * Keys on the left are internal names; values are Zoho CRM *API names*
 * (Setup → Developer Space → APIs → API Names). Set a value to `null` to skip
 * sending that field. Everything without a standard field (workshop, date,
 * fee, payment status, Razorpay IDs, industry) is written as readable text in
 * the standard "Description" field.
 *
 * If you later create custom fields in Zoho, put their API names here instead
 * of null (e.g. paymentStatus: "Payment_Status").
 */
export type CrmFieldKey =
  | "firstName"
  | "lastName"
  | "email"
  | "phone"
  | "company"
  | "industry"
  | "city"
  | "eventName"
  | "registrationFee"
  | "paymentStatus"
  | "razorpayOrderId"
  | "razorpayPaymentId"
  | "registrationDate"
  | "paidDate"
  | "leadSource"
  | "description";

export const crmConfig = {
  /** "Leads" or "Contacts" (overridable with ZOHO_MODULE). */
  module: process.env.ZOHO_MODULE || "Leads",
  /** Fields Zoho uses to find an existing record before inserting a new one. */
  duplicateCheckFields: ["Email", "Phone"],
  /** Written to the Google Sheet "Lead Source" column. */
  leadSourceValue: "Business Scaling Lab Landing Page",
  /**
   * Written to Zoho's Lead Source picklist – must be one of its existing options.
   * ("Business Scaling Lab Landing Page" can be used once it is added as an
   * option under Setup → Modules → Leads → Lead Source.)
   */
  zohoLeadSourceValue: "Internal Seminar",
  fields: {
    firstName: "First_Name",
    lastName: "Last_Name",
    email: "Email",
    phone: "Phone",
    company: "Company", // Leads only. For Contacts set to null.
    industry: null, // Zoho's standard Industry picklist has unrelated options – kept in Description
    city: "City",
    eventName: null,
    registrationFee: null,
    paymentStatus: null,
    razorpayOrderId: null,
    razorpayPaymentId: null,
    registrationDate: null,
    paidDate: null,
    leadSource: "Lead_Source",
    description: "Description",
  } satisfies Record<CrmFieldKey, string | null> as Record<CrmFieldKey, string | null>,
  /** Payment status wording (sheet column + Zoho Description). */
  paymentStatusLabels: {
    pending_payment: "Pending",
    payment_processing: "Processing",
    paid: "Paid",
    payment_failed: "Failed",
    payment_cancelled: "Incomplete",
  },
  /** Give up after this many attempts (the registration stays safely in the database). */
  maxSyncAttempts: 12,
};
