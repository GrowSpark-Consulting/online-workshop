export type PaymentStatus =
  | "pending_payment"
  | "payment_processing"
  | "paid"
  | "payment_failed"
  | "payment_cancelled";

export type CrmSyncStatus = "pending" | "synced" | "failed";

export type Registration = {
  id: string;
  eventSlug: string;
  eventName: string;
  /** Workshop date this registration is for (eventConfig.schedule.date at sign-up). */
  eventDate?: string | null;
  /** Offer booked ("workshop" | "consultation"); older rows without it are workshop. */
  offerId?: string | null;
  /** Consultation: what the person wants to discuss (optional). */
  topic?: string | null;

  fullName: string;
  /** E.164, e.g. +919876543210 */
  phone: string;
  /** lower-cased */
  email: string;
  businessName: string;
  industry: string;
  city: string;

  amountPaise: number;
  currency: string;
  status: PaymentStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paymentFailureReason: string | null;
  checkoutAttempts: number;
  paidAt: string | null;
  /** When the payment confirmation email was sent (once) and the Resend message id. */
  confirmationEmailSentAt?: string | null;
  confirmationEmailId?: string | null;

  /**
   * CRM outbox state. Every change to the registration bumps `version` and sets
   * crmSyncStatus = "pending"; the CRM worker syncs the latest snapshot and
   * only marks it synced if `version` has not changed meanwhile.
   */
  version: number;
  crmSyncStatus: CrmSyncStatus;
  crmSyncedVersion: number;
  crmRecordId: string | null;
  crmSyncAttempts: number;
  crmNextAttemptAt: string | null;
  crmLastError: string | null;

  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Mutator = (current: Registration) => Registration | null;

export interface RegistrationStore {
  get(id: string): Promise<Registration | null>;
  findByOrderId(orderId: string): Promise<Registration | null>;
  /** Finds a registration for these edition keys matching the email OR phone. Prefers a paid one. */
  findByContact(eventSlugs: string[], email: string, phone: string): Promise<Registration | null>;
  insert(reg: Registration): Promise<void>;
  /**
   * Atomically read-modify-write a registration. Return null from the mutator
   * to leave it unchanged. Returns the stored value after the operation.
   */
  update(id: string, mutate: Mutator): Promise<Registration | null>;
  /** Registrations whose CRM sync is pending and due. */
  listCrmDue(nowIso: string, limit: number): Promise<Registration[]>;
  /** Records a webhook event id; returns false if it was already processed. */
  claimWebhookEvent(eventId: string): Promise<boolean>;
  /** Releases a claimed webhook event so Razorpay's retry can process it again. */
  releaseWebhookEvent(eventId: string): Promise<void>;
}
