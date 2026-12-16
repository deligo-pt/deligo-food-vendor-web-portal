/**
 * The rank's minimum product discount (FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE
 * §3.5 / §3.7).
 *
 * - Applies only while the platform switch `isMinProductDiscountEnabled` is on
 *   (read from `GET /profile`), to `PERCENTAGE` discounts, and only when the
 *   signed minimum (`agreedTerms.minProductDiscount`) is above 0.
 * - `FLAT` discounts are never checked.
 * - The client check is a convenience; the server still answers
 *   `PRODUCT_DISCOUNT_BELOW_RANK_MINIMUM` / `PRODUCT_DISCOUNT_BELOW_MINIMUM_BULK`.
 *
 * Pure: safe in client and server code.
 */

export type TMinDiscountRule = { enabled: boolean; min: number };

export const NO_MIN_DISCOUNT: TMinDiscountRule = { enabled: false, min: 0 };

/** The minimum that applies to this discount type, or `null` when none does. */
export function minDiscountFor(
  rule: TMinDiscountRule | null | undefined,
  discountType?: string | null,
): number | null {
  if (!rule?.enabled || !(rule.min > 0)) return null;
  return discountType === "FLAT" ? null : rule.min;
}

/**
 * True when the value breaks the minimum. An empty value is allowed only where
 * the server fills in the minimum itself (a new product: `emptyIsMinimum`).
 */
export function isBelowMinDiscount(
  rule: TMinDiscountRule | null | undefined,
  discountType: string | null | undefined,
  value: number | string | null | undefined,
  { emptyIsMinimum = false }: { emptyIsMinimum?: boolean } = {},
): boolean {
  const min = minDiscountFor(rule, discountType);
  if (min === null) return false;
  if (value === null || value === undefined || value === "")
    return !emptyIsMinimum;
  const n =
    typeof value === "number" ? value : Number(String(value).replace(",", "."));
  return Number.isNaN(n) ? false : n < min;
}

export const MIN_DISCOUNT_ERRORS = {
  single: "PRODUCT_DISCOUNT_BELOW_RANK_MINIMUM",
  bulk: "PRODUCT_DISCOUNT_BELOW_MINIMUM_BULK",
} as const;
