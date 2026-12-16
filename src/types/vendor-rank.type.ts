/**
 * Vendor ranks, agreement terms and POS charges, as the vendor sees them.
 * Source: FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md §3.5–3.8 (Dec 2026).
 */

/** Which screen the account belongs on. Absent when the account is blocked. */
export type TOnboardingStep =
  | "DOCUMENT_SUBMISSION"
  | "PENDING_ADMIN_APPROVAL"
  | "PENDING_AGREEMENT_SIGNATURE"
  | "COMPLETED";

export type TCommissionBasis = "BEFORE_VAT" | "AFTER_VAT";

/** Rank terms offered on an agreement (`rankTerms`) — not yet binding. */
export type TRankTerms = {
  rankCode: string;
  commissionRate: number;
  commissionBasis: TCommissionBasis;
  minProductDiscount: number;
};

/** What binds the vendor today. Only signing writes it. */
export type TAgreedTerms = TRankTerms & {
  agreementId?: string;
  termsRevision?: number;
  effectiveAt?: string;
};

/** New terms waiting to be signed after a mid-cycle rank change (store keeps working). */
export type TPendingAgreement = TRankTerms & {
  agreementId: string;
};

export type TPosPaymentDecision = "YES" | "NO";

/** Options a vendor may choose now. `THREE_INSTALLMENTS` is legacy (display only). */
export const POS_PAYMENT_CHOICES = ["MONTHLY_RENTAL", "TEN_INSTALLMENTS"] as const;
export type TPosPaymentChoice = (typeof POS_PAYMENT_CHOICES)[number];

/** Body of `POST /agreements/:agreementId/sign` (strict on the server). */
export type TSignAgreementPayload = {
  partySignatureMethod: "DRAWN" | "UPLOADED";
  partySignature: string;
  partyStamp?: string;
  /** Main vendor, first signing only. Never for a branch. */
  posPaymentDecision?: TPosPaymentDecision;
  /** Only together with `posPaymentDecision: "YES"`. */
  posPaymentOption?: TPosPaymentChoice;
};

// ---- POS charges (GET /pos-rental/charges/my) ----

export type TPosChargeType = "RENTAL" | "INSTALLMENT";
export type TPosChargeStatus = "DUE" | "PARTIAL" | "PAID" | "WAIVED";

export type TPosChargeCollection = {
  amount: number;
  baseAmount: number;
  vatAmount: number;
  collectedAt: string;
  payoutId?: string;
};

export type TPosCharge = {
  _id: string;
  vendorId: string;
  chargeType: TPosChargeType;
  /** YYYY-MM-DD: the Monday charged, or the first Monday of the month. */
  weekStart: string;
  installmentNumber?: number;
  installmentCount?: number;
  baseAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  collectedAmount: number;
  status: TPosChargeStatus;
  collections: TPosChargeCollection[];
  waivedAmount?: number;
  waivedAt?: string;
  waiveReason?: string;
  createdAt?: string;
};
