/**
 * Formatting for the vendor's POS rental / installment charges
 * (FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE §3.8). Same rules as the super
 * admin's POS screen. Pure: safe in client and server code.
 */
import type {
  TPosCharge,
  TPosChargeStatus,
} from "@/src/types/vendor-rank.type";

export const euro = (n?: number) =>
  new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(
    Number(n) || 0,
  );

/** What is still to be collected. */
export const outstandingOf = (c: TPosCharge) =>
  Math.max(
    0,
    Number(c.totalAmount || 0) -
      Number(c.collectedAmount || 0) -
      Number(c.waivedAmount || 0),
  );

/** `weekStart` is a plain date (YYYY-MM-DD): format it without a timezone shift. */
const parseDay = (d: string) => {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, day || 1));
};

export const formatDay = (d?: string, locale = "en-GB") =>
  d
    ? parseDay(d).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

export const formatMonth = (d?: string, locale = "en-GB") =>
  d
    ? parseDay(d).toLocaleDateString(locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";

export const formatDateTime = (d?: string, locale = "en-GB") =>
  d
    ? new Date(d).toLocaleString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const POS_STATUS_STYLES: Record<TPosChargeStatus, string> = {
  DUE: "bg-amber-100 text-amber-700",
  PARTIAL: "bg-blue-100 text-blue-700",
  PAID: "bg-green-100 text-green-700",
  WAIVED: "bg-gray-100 text-gray-600",
};

export const POS_STATUS_KEYS: Record<TPosChargeStatus, string> = {
  DUE: "pos_status_due",
  PARTIAL: "pos_status_partial",
  PAID: "pos_status_paid",
  WAIVED: "pos_status_waived",
};
