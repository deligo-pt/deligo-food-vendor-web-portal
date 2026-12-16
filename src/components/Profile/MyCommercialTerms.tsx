"use client";

import { ProfileInfoRow } from "@/src/components/Profile/ProfileInfoRow";
import { ProfileSection } from "@/src/components/Profile/ProfileSection";
import { commissionText, posPlanLabel } from "@/src/components/Agreement/termsFormat";
import { useTranslation } from "@/src/hooks/use-translation";
import { TVendor } from "@/src/types/vendor.type";
import { format } from "date-fns";
import { ArrowRight, BadgePercent, CalendarIcon, CreditCard, Handshake, Medal, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

/**
 * What binds the vendor today (`agreedTerms`, written only by signing,
 * guide §3.5), plus new terms waiting to be signed.
 */
export default function MyCommercialTerms({ vendor }: { vendor: TVendor }) {
  const { t } = useTranslation();
  const router = useRouter();
  const terms = vendor?.agreedTerms;
  const pending = vendor?.hasPendingRankAgreement ? vendor.pendingAgreement : null;

  return (
    <ProfileSection title={t("my_terms_title")} icon={Handshake} delay={0.4}>
      {terms ? (
        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          <ProfileInfoRow label={t("vr_rank")} value={terms.rankCode} icon={Medal} />
          <ProfileInfoRow label={t("vr_commission_rate")} value={commissionText(terms, t)} icon={BadgePercent} />
          <ProfileInfoRow label={t("vr_min_product_discount")} value={`${terms.minProductDiscount}%`} icon={BadgePercent} />
          <ProfileInfoRow
            label={t("vr_effective_from")}
            value={terms.effectiveAt ? format(new Date(terms.effectiveAt), "do MMM yyyy") : undefined}
            icon={CalendarIcon}
          />
          <ProfileInfoRow label={t("pos_choice_title")} value={posPlanLabel(vendor, t)} icon={CreditCard} />
        </div>
      ) : (
        <p className="py-2 text-sm text-gray-500">{t("my_terms_none")}</p>
      )}

      {pending && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#DC3173]/20 bg-[#DC3173]/5 p-4 sm:flex-row sm:items-center">
          <Sparkles className="h-5 w-5 shrink-0 text-[#DC3173]" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-gray-900">{t("pending_terms_title")}</p>
            <p className="text-gray-600">
              {t("pending_terms_body")
                .replace("{rank}", pending.rankCode)
                .replace("{commission}", commissionText(pending, t))
                .replace("{min}", String(pending.minProductDiscount))}
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/vendor/agreement")}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#DC3173] px-3 py-2 text-sm font-semibold text-white hover:bg-[#c21c5e]"
          >
            {t("pending_terms_cta")} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </ProfileSection>
  );
}
