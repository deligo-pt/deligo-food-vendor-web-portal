/**
 * Agreement, store-lock and minimum-discount errors → translation keys.
 *
 * Codes from FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md §3.6–3.7 (Dec 2026).
 * Branch on `errorKey`, never on `message`.
 *
 * Pure (type imports only), so server and client code can both use it.
 */

import { errorKeyOf, type TFailure } from "./apiError";

export const AGREEMENT_ERROR_COPY: Record<string, string> = {
  // store lock (403 on order paths and every non-GET request)
  AGREEMENT_RESIGN_REQUIRED: "agr_err_resign_required",
  BRANCH_PARENT_AGREEMENT_REQUIRED: "agr_err_branch_parent_required",
  // signing
  AGREEMENT_AVAILABLE_AFTER_APPROVAL: "agr_err_after_approval",
  AGREEMENT_SUPERSEDED: "agr_err_superseded",
  AGREEMENT_USE_CURRENT_ENDPOINT: "agr_err_use_current",
  PARTY_STAMP_REQUIRED: "agr_err_stamp_required",
  POS_NOT_AVAILABLE_FOR_BRANCH: "agr_err_pos_branch",
  POS_PAYMENT_OPTION_REQUIRED: "agr_err_pos_option_required",
  POS_PAYMENT_OPTION_NOT_AVAILABLE: "agr_err_pos_option_not_available",
  // products
  PRODUCT_DISCOUNT_BELOW_RANK_MINIMUM: "agr_err_discount_below_minimum",
  PRODUCT_DISCOUNT_BELOW_MINIMUM_BULK: "agr_err_discount_below_minimum_bulk",
};

/** 403 codes that mean "the store is locked until an agreement is signed". */
export const STORE_LOCK_ERRORS: ReadonlySet<string> = new Set([
  "AGREEMENT_RESIGN_REQUIRED",
  "BRANCH_PARENT_AGREEMENT_REQUIRED",
]);

/** Translation key for a known agreement error, or `null`. */
export function agreementErrorCopyKey(result: TFailure): string | null {
  const key = errorKeyOf(result);
  return key && AGREEMENT_ERROR_COPY[key] ? AGREEMENT_ERROR_COPY[key] : null;
}

/** True when the request failed because the store is locked by an unsigned agreement. */
export function isStoreLockError(result: TFailure): boolean {
  const key = errorKeyOf(result);
  return !!key && STORE_LOCK_ERRORS.has(key);
}

/**
 * Text to show for a failed agreement/product request: our copy for a known
 * `errorKey`. The minimum-discount codes keep the server text, which carries
 * the actual minimum or the list of products ("at least 25%", "PROD-… (min N%)").
 */
export function agreementErrorText(
  result: TFailure & { message?: string },
  t: (key: string) => string,
  fallback?: string,
): string {
  const key = errorKeyOf(result);
  if (
    (key === "PRODUCT_DISCOUNT_BELOW_RANK_MINIMUM" || key === "PRODUCT_DISCOUNT_BELOW_MINIMUM_BULK") &&
    result?.message
  ) {
    return result.message;
  }
  const copy = agreementErrorCopyKey(result);
  if (copy) return t(copy);
  return result?.message || fallback || t("something_went_wrong");
}
