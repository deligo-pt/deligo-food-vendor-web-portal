"use client";

import { Button } from "@/components/ui/button";
import AgreementViewer from "@/src/components/BecomeVendor/AgreementViewer";
import TitleHeader from "@/src/components/TitleHeader/TitleHeader";
import { useTranslation } from "@/src/hooks/use-translation";
import { IAgreement } from "@/src/types/agreement.type";
import { TVendor } from "@/src/types/vendor.type";
import { TAgreedTerms } from "@/src/types/vendor-rank.type";
import { termsDiffer } from "./termsFormat";
import { BadgePercent, CheckCircle2, Clock, Info, Medal, Receipt } from "lucide-react";
import { useRouter } from "next/navigation";

interface IProps {
  agreement: IAgreement | null;
  vendor: TVendor;
}

export default function VendorAgreement({ agreement, vendor }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();

  // Signed before (an older version or other rank terms) → this is a re-sign.
  const signedBefore = !!vendor?.agreedTerms || vendor?.agreement?.status === "SIGNED";

  // `/agreements/current` is null both before approval and once everything
  // is signed; the profile tells the two apart.
  const isSigned =
    agreement?.status === "SIGNED" ||
    (!agreement && (vendor?.onboardingStep === "COMPLETED" || vendor?.agreement?.status === "SIGNED"));
  const signedPdf = vendor?.agreement?.status === "SIGNED" ? vendor.agreement.pdfPath : undefined;

  return (
    <div>
      <TitleHeader
        title={isSigned ? t("agr_title_signed") : signedBefore ? t("agr_title_resign") : t("agr_title_first")}
        subtitle={isSigned ? t("agr_subtitle_signed") : vendor?.hasPendingRankAgreement ? t("pending_terms_keep_working") : t("review_nd_sign_the_agreement_below")}
      />

      {isSigned ? (
        <StateCard
          icon={<CheckCircle2 className="w-10 h-10 text-[#DC3173]" />}
          title={t("agr_signed_title")}
          body={t("agr_signed_body")}
          action={t("dashboard")}
          onAction={() => router.push("/vendor/dashboard")}
          link={signedPdf ? { href: signedPdf, label: t("agr_view_signed_pdf") } : undefined}
        />
      ) : !agreement ? (
        <StateCard
          icon={<Clock className="w-10 h-10 text-[#DC3173]" />}
          title={t("agr_not_ready_title")}
          body={t("agr_not_ready_body")}
          action={t("goBack")}
          onAction={() => router.push("/vendor/profile")}
        />
      ) : (
        <>
          <RankTermsCard terms={agreement.rankTerms} current={vendor?.agreedTerms} minEnabled={vendor?.isMinProductDiscountEnabled === true} />
          {/* POS choice whenever the server says no decision was made yet —
              main vendors and, since 17 Dec 2026, branches too. A re-sign
              never gets it (the flag is true once decided). */}
          <AgreementViewer agreement={agreement} askPosChoice={agreement.hasPosPaymentDecision === false} />
        </>
      )}
    </div>
  );
}

/** The rank terms this agreement offers (guide §3.5): binding once signed. */
function RankTermsCard({
  terms,
  current,
  minEnabled = false,
}: {
  terms?: IAgreement["rankTerms"];
  current?: TAgreedTerms | null;
  /** Platform switch: the minimum is enforced (and products raised on signing) only while it is on. */
  minEnabled?: boolean;
}) {
  const { t } = useTranslation();

  if (!terms) {
    return (
      <div className="mx-auto mt-6 max-w-4xl px-4">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{t("vr_terms_missing")}</p>
        </div>
      </div>
    );
  }

  const basis = (b: string) => (b === "AFTER_VAT" ? t("vr_after_vat") : t("vr_before_vat"));
  // A re-sign with different terms shows what changes ("was …").
  const changed = termsDiffer(terms, current) ? current : null;
  const items = [
    { icon: Medal, label: t("vr_rank"), value: terms.rankCode, was: changed?.rankCode },
    { icon: BadgePercent, label: t("vr_commission_rate"), value: `${terms.commissionRate}%`, was: changed && `${changed.commissionRate}%` },
    { icon: Receipt, label: t("vr_commission_basis"), value: basis(terms.commissionBasis), was: changed && basis(changed.commissionBasis) },
    { icon: BadgePercent, label: t("vr_min_product_discount"), value: `${terms.minProductDiscount}%`, was: changed && `${changed.minProductDiscount}%` },
  ];
  const minUp = !!changed && terms.minProductDiscount > changed.minProductDiscount;

  return (
    <div className="mx-auto mt-6 max-w-4xl px-4">
      <div className="rounded-2xl border border-[#DC3173]/15 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900">{changed ? t("vr_terms_title_new") : t("vr_terms_title")}</h2>
        <p className="mt-1 text-xs text-gray-500">{changed ? t("vr_terms_note_new") : t("vr_terms_note")}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map(({ icon: Icon, label, value, was }) => (
            <div key={label} className="rounded-xl bg-[#DC3173]/5 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-gray-500">
                <Icon className="h-3.5 w-3.5 text-[#DC3173]" />
                {label}
              </dt>
              <dd className="mt-1 text-lg font-bold text-[#DC3173]">{value}</dd>
              {was && was !== value && (
                <dd className="text-xs text-gray-400">
                  {t("vr_was")} <span className="line-through">{was}</span>
                </dd>
              )}
            </div>
          ))}
        </dl>
        {minUp && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {t(minEnabled ? "pending_terms_min_up" : "pending_terms_min_up_off").replaceAll("{min}", String(terms.minProductDiscount))}
          </p>
        )}
        {terms.minProductDiscount > 0 && (
          <p className="mt-3 text-xs text-gray-500">
            {t(minEnabled ? "vr_min_discount_explain" : "vr_min_discount_explain_off").replaceAll("{n}", String(terms.minProductDiscount))}
          </p>
        )}
      </div>
    </div>
  );
}

function StateCard({
  icon,
  title,
  body,
  action,
  onAction,
  link,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mx-auto mt-6 max-w-lg rounded-2xl border border-[#DC3173]/15 bg-white p-8 text-center shadow-sm">
      <div className="mb-4 flex justify-center">
        <div className="rounded-full bg-[#DC3173]/10 p-4">{icon}</div>
      </div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-600">{body}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={onAction} className="bg-[#DC3173] px-6 text-white hover:bg-[#c21c5e]">
          {action}
        </Button>
        {link && (
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-[#DC3173]/30 px-4 py-2 text-sm font-medium text-[#DC3173] hover:bg-[#DC3173]/5"
          >
            {link.label}
          </a>
        )}
      </div>
    </div>
  );
}
