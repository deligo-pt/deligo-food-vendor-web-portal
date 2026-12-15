"use client";

import { useTranslation } from "@/src/hooks/use-translation";
import { TAgreedTerms, TPendingAgreement } from "@/src/types/vendor-rank.type";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore, useState } from "react";
import { commissionText } from "./termsFormat";

const DISMISS_KEY = "deligo-pending-terms-dismissed";

/**
 * New rank terms are waiting (`hasPendingRankAgreement`, guide §3.4–3.5).
 * Unlike a locked store, nothing stops working: this is a reminder with the
 * new terms and a way to sign. Hidden on the agreement screen; "dismiss"
 * lasts for the browser session, per offered agreement.
 */
export default function PendingTermsBanner({
  pending,
  current,
  minEnabled = false,
}: {
  pending?: TPendingAgreement | null;
  current?: TAgreedTerms | null;
  /** Platform switch `isMinProductDiscountEnabled`: products are raised on signing only while it is on. */
  minEnabled?: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const dismissedId = useSyncExternalStore(
    () => () => {},
    () => sessionStorage.getItem(DISMISS_KEY),
    () => null,
  );
  const [hidden, setHidden] = useState(false);

  if (!pending || hidden || dismissedId === pending.agreementId) return null;
  if (pathname.startsWith("/vendor/agreement")) return null;

  const minUp = !!current && pending.minProductDiscount > current.minProductDiscount;

  return (
    <div className="mb-4 rounded-2xl border border-[#DC3173]/20 bg-linear-to-r from-[#DC3173]/10 via-[#DC3173]/5 to-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DC3173] text-white">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900">{t("pending_terms_title")}</p>
          <p className="mt-0.5 text-sm text-gray-600">
            {t("pending_terms_body")
              .replace("{rank}", pending.rankCode)
              .replace("{commission}", commissionText(pending, t))
              .replace("{min}", String(pending.minProductDiscount))}
          </p>
          {minUp && (
            <p className="mt-1 text-xs text-gray-500">
              {t(minEnabled ? "pending_terms_min_up" : "pending_terms_min_up_off").replaceAll("{min}", String(pending.minProductDiscount))}
            </p>
          )}
          <p className="mt-1 text-xs text-gray-500">{t("pending_terms_keep_working")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/vendor/agreement")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC3173] px-3 py-2 text-sm font-semibold text-white hover:bg-[#c21c5e]"
          >
            {t("pending_terms_cta")} <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={t("pending_terms_dismiss")}
            onClick={() => {
              sessionStorage.setItem(DISMISS_KEY, pending.agreementId);
              setHidden(true);
            }}
            className="rounded-lg p-2 text-gray-400 hover:bg-white hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
