"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { posPlanLabel } from "@/src/components/Agreement/termsFormat";
import PaginationComponent from "@/src/components/Filtering/PaginationComponent";
import SelectFilter from "@/src/components/Filtering/SelectFilter";
import TitleHeader from "@/src/components/TitleHeader/TitleHeader";
import { useTranslation } from "@/src/hooks/use-translation";
import { TMeta } from "@/src/types";
import type { TVendor } from "@/src/types/vendor.type";
import type { TPosCharge } from "@/src/types/vendor-rank.type";
import {
  euro,
  formatDateTime,
  formatDay,
  formatMonth,
  outstandingOf,
  POS_STATUS_KEYS,
  POS_STATUS_STYLES,
} from "@/src/utils/posCharge";
import { motion } from "framer-motion";
import { CreditCard, Eye, Info, Receipt } from "lucide-react";
import { useState } from "react";

interface IProps {
  charges: TPosCharge[];
  meta?: TMeta;
  loadError?: string;
  isFiltered?: boolean;
  /** For the "your plan" line; null when the profile could not be read. */
  plan: Pick<TVendor, "role" | "posPaymentDecision" | "posPaymentOption"> | null;
}

/**
 * The vendor's own POS rental / installment charges, read-only
 * (guide §3.8). Main vendors and, since the backend change of 17 Dec 2026,
 * branches (they choose a POS device when signing too).
 */
export default function PosCharges({ charges, meta, loadError, isFiltered, plan }: IProps) {
  const { t, lang } = useTranslation();
  const locale = lang === "pt" ? "pt-PT" : "en-GB";
  const [viewing, setViewing] = useState<TPosCharge | null>(null);

  const typeLabel = (c: TPosCharge) =>
    c.chargeType === "RENTAL"
      ? t("pos_rental_charge")
      : `${t("pos_installment_charge")} ${c.installmentNumber ?? "?"}/${c.installmentCount ?? "?"}`;

  const periodLabel = (c: TPosCharge) =>
    c.chargeType === "RENTAL"
      ? t("pos_week_of").replace("{date}", formatDay(c.weekStart, locale))
      : formatMonth(c.weekStart, locale);

  const statusBadge = (c: TPosCharge) => (
    <span
      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${POS_STATUS_STYLES[c.status] ?? "bg-gray-100 text-gray-600"}`}
    >
      {POS_STATUS_KEYS[c.status] ? t(POS_STATUS_KEYS[c.status]) : c.status}
    </span>
  );

  const hasPos = plan?.posPaymentDecision === "YES";
  const isLegacyPlan = hasPos && plan?.posPaymentOption === "THREE_INSTALLMENTS";
  const planNote = !plan
    ? null
    : !hasPos
      ? t("pos_plan_none_note")
      : plan.posPaymentOption === "MONTHLY_RENTAL"
        ? t("pos_plan_rental_note")
        : plan.posPaymentOption === "TEN_INSTALLMENTS"
          ? t("pos_plan_installments_note")
          : // Legacy THREE_INSTALLMENTS: the guide describes no billing for it.
            t("pos_plan_legacy_note");

  const th = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#DC3173]";

  return (
    <div className="max-w-full space-y-6">
      <TitleHeader title={t("pos_charges")} subtitle={t("pos_charges_subtitle")} />

      {/* Your plan + how charges are collected */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:grid-cols-[auto_1fr]"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#DC3173]/10 p-3">
            <CreditCard className="h-5 w-5 text-[#DC3173]" />
          </div>
          <div>
            <p className="text-xs text-gray-500">{t("pos_your_plan")}</p>
            <p className="font-semibold text-gray-900">{plan ? posPlanLabel(plan, t) : "—"}</p>
          </div>
        </div>
        <div className="space-y-1 text-sm text-gray-600 md:border-l md:border-gray-100 md:pl-5">
          {planNote && <p>{planNote}</p>}
          <p className="flex items-start gap-2 text-xs text-gray-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC3173]" />
            {t("pos_vendor_billing_note")}
          </p>
        </div>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-wrap justify-end gap-2">
        <div className="w-44">
          <SelectFilter
            paramName="status"
            placeholder={t("pos_all_statuses")}
            defaultValue="All"
            isAllNeeded={false}
            options={[
              { label: t("pos_all_statuses"), value: "All" },
              { label: t("pos_status_due"), value: "DUE" },
              { label: t("pos_status_partial"), value: "PARTIAL" },
              { label: t("pos_status_paid"), value: "PAID" },
              { label: t("pos_status_waived"), value: "WAIVED" },
            ]}
          />
        </div>
        <div className="w-44">
          <SelectFilter
            paramName="chargeType"
            placeholder={t("pos_all_types")}
            defaultValue="All"
            isAllNeeded={false}
            options={[
              { label: t("pos_all_types"), value: "All" },
              { label: t("pos_rental_charge"), value: "RENTAL" },
              { label: t("pos_installment_charge"), value: "INSTALLMENT" },
            ]}
          />
        </div>
      </div>

      {loadError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-x-auto rounded-2xl bg-white p-2 shadow-md md:p-4"
      >
        {charges.length === 0 && !loadError ? (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
            <div className="rounded-full bg-[#DC3173]/10 p-3">
              <Receipt className="h-6 w-6 text-[#DC3173]" />
            </div>
            <p className="font-medium text-gray-900">
              {isFiltered ? t("pos_no_charges_filtered") : t("pos_no_charges_title")}
            </p>
            {/* The old plan's note is already in the plan card above. */}
            {!isFiltered && !isLegacyPlan && (
              <p className="max-w-md text-sm text-gray-500">
                {hasPos ? t("pos_no_charges_yet") : t("pos_no_charges_no_pos")}
              </p>
            )}
          </div>
        ) : (
          charges.length > 0 && (
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className={th}>{t("pos_col_type")}</th>
                  <th className={th}>{t("pos_col_period")}</th>
                  <th className={th}>{t("pos_col_total")}</th>
                  <th className={th}>{t("pos_col_collected")}</th>
                  <th className={th}>{t("status")}</th>
                  <th className={th} aria-label={t("pos_view_details")} />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {charges.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50/60">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${
                          c.chargeType === "RENTAL" ? "bg-[#DC3173]/10 text-[#DC3173]" : "bg-violet-100 text-violet-700"
                        }`}
                      >
                        {typeLabel(c)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">{periodLabel(c)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-semibold text-gray-900">{euro(c.totalAmount)}</p>
                      <p className="text-xs text-gray-500">
                        {euro(c.baseAmount)} + {c.vatRate}% {t("pos_vat")}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="text-gray-900">{euro(c.collectedAmount)}</p>
                      {(c.status === "DUE" || c.status === "PARTIAL") && (
                        <p className="text-xs text-amber-700">
                          {t("pos_outstanding")}: {euro(outstandingOf(c))}
                        </p>
                      )}
                      {!!c.waivedAmount && (
                        <p className="text-xs text-gray-500">
                          {t("pos_waived_amount")}: {euro(c.waivedAmount)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">{statusBadge(c)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setViewing(c)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC3173]/30 px-3 py-1.5 text-xs font-medium text-[#DC3173] hover:bg-[#DC3173]/5"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {t("pos_view_details")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}
      </motion.div>

      {!!meta?.totalPage && meta.totalPage > 1 && (
        <div className="px-4 md:px-6">
          <PaginationComponent totalPages={meta.totalPage} />
        </div>
      )}

      {/* Details: collections and waive record */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
                  {typeLabel(viewing)} · {periodLabel(viewing)}
                  {statusBadge(viewing)}
                </DialogTitle>
                <DialogDescription>{t("pos_details_desc")}</DialogDescription>
              </DialogHeader>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  [t("pos_col_total"), `${euro(viewing.totalAmount)} (${euro(viewing.baseAmount)} + ${euro(viewing.vatAmount)} ${t("pos_vat")})`],
                  [t("pos_col_collected"), euro(viewing.collectedAmount)],
                  [t("pos_outstanding"), euro(outstandingOf(viewing))],
                  [t("pos_waived_amount"), euro(viewing.waivedAmount)],
                ].map(([k, val]) => (
                  <div key={k} className="rounded-lg bg-gray-50 px-3 py-2">
                    <dt className="text-xs text-gray-500">{k}</dt>
                    <dd className="font-medium text-gray-900">{val}</dd>
                  </div>
                ))}
              </dl>

              <div>
                <p className="mb-2 text-sm font-semibold text-gray-900">{t("pos_collections")}</p>
                {viewing.collections?.length ? (
                  <ul className="divide-y rounded-lg border text-sm">
                    {viewing.collections.map((col, i) => (
                      <li key={i} className="flex justify-between gap-3 px-3 py-2">
                        <span className="text-gray-600">{formatDateTime(col.collectedAt, locale)}</span>
                        <span className="font-medium text-gray-900">{euro(col.amount)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">{t("pos_no_collections")}</p>
                )}
              </div>

              {(viewing.status === "WAIVED" || viewing.waivedAt) && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm">
                  <p className="text-xs text-gray-500">
                    {t("pos_waived_on").replace("{date}", formatDateTime(viewing.waivedAt, locale))}
                  </p>
                  <p className="text-gray-800">{viewing.waiveReason || "—"}</p>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
