import type { TVendor } from "@/src/types/vendor.type";
import { TRankTerms } from "@/src/types/vendor-rank.type";

/** "16% before VAT" style text for a set of rank terms. */
export function commissionText(terms: Pick<TRankTerms, "commissionRate" | "commissionBasis">, t: (key: string) => string) {
  return `${terms.commissionRate}% ${terms.commissionBasis === "AFTER_VAT" ? t("vr_after_vat_lower") : t("vr_before_vat_lower")}`;
}

/** True when the offered terms differ from the signed ones in anything shown. */
export function termsDiffer(a?: TRankTerms | null, b?: TRankTerms | null) {
  if (!a || !b) return false;
  return (
    a.rankCode !== b.rankCode ||
    a.commissionRate !== b.commissionRate ||
    a.commissionBasis !== b.commissionBasis ||
    a.minProductDiscount !== b.minProductDiscount
  );
}

/**
 * The vendor's or branch's POS plan, frozen at signing. Branches choose too
 * since 17 Dec 2026; a branch with no decision on record signed before that
 * and has no POS device.
 */
export function posPlanLabel(vendor: Pick<TVendor, "role" | "posPaymentDecision" | "posPaymentOption">, t: (key: string) => string) {
  if (vendor.role === "SUB_VENDOR" && !vendor.posPaymentDecision) return t("pos_opt_no");
  if (vendor.posPaymentDecision === "YES") {
    switch (vendor.posPaymentOption) {
      case "MONTHLY_RENTAL": return t("pos_opt_monthly_rental");
      case "TEN_INSTALLMENTS": return t("pos_opt_ten_installments");
      case "THREE_INSTALLMENTS": return t("pos_opt_three_installments");
    }
  }
  return vendor.posPaymentDecision === "NO" ? t("pos_opt_no") : "—";
}
