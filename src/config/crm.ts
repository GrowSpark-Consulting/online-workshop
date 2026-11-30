/**
 * Zoho CRM field mapping.
 *
 * Keys on the left are internal names; values are Zoho CRM *API names*
 * (Setup → Developer Space → APIs → API Names). Set a value to `null` to
 * skip sending that field. Custom fields (Event_Name, Payment_Status, …) must
 * be created in Zoho CRM first — see README "Zoho CRM setup".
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
  | "leadSource";

export const crmConfig = {
  /** "Leads" or "Contacts" (overridable with ZOHO_MODULE). */
  module: process.env.ZOHO_MODULE || "Leads",
  /** Fields Zoho uses to find an existing record before inserting a new one. */
  duplicateCheckFields: ["Email", "Phone"],
  leadSourceValue: "Business Scaling Lab Landing Page",
  fields: {
    firstName: "First_Name",
    lastName: "Last_Name",
    email: "Email",
    phone: "Phone",
    company: "Company", // Leads only. For Contacts set to null (or a custom text field).
    industry: "Industry_Segment", // custom text field (the standard "Industry" picklist may reject values)
    city: "City",
    eventName: "Event_Name",
    registrationFee: "Registration_Fee",
    paymentStatus: "Payment_Status",
    razorpayOrderId: "Razorpay_Order_ID",
    razorpayPaymentId: "Razorpay_Payment_ID",
    registrationDate: "Registration_Date",
    paidDate: null,
    leadSource: "Lead_Source",
  } satisfies Record<CrmFieldKey, string | null> as Record<CrmFieldKey, string | null>,
  /** Labels written to the Payment_Status field. */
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
