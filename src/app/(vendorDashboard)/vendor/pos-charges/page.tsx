import PosCharges from "@/src/components/Dashboard/Payments/PosCharges/PosCharges";
import { getMyPosChargesReq } from "@/src/services/dashboard/pos-rental/pos-rental.service";
import { getProfileData } from "@/src/services/dashboard/profile/profile.service";
import type {
  TPosChargeStatus,
  TPosChargeType,
} from "@/src/types/vendor-rank.type";

// Postman: Deligo Server (Panel-Wise) > 02. Vendor & Sub-Vendor Panel > 05. Orders & POS > List My POS Charges

const STATUSES: TPosChargeStatus[] = ["DUE", "PARTIAL", "PAID", "WAIVED"];
const TYPES: TPosChargeType[] = ["RENTAL", "INSTALLMENT"];

type IProps = {
  searchParams?: Promise<Record<string, string | undefined>>;
};

/** Main vendors only: the proxy sends a branch (never charged) to the dashboard. */
export default async function PosChargesPage({ searchParams }: IProps) {
  const q = (await searchParams) || {};
  const status = STATUSES.find((s) => s === q.status);
  const chargeType = TYPES.find((s) => s === q.chargeType);

  const [result, vendor] = await Promise.all([
    getMyPosChargesReq({
      page: Number(q.page) || 1,
      limit: Number(q.limit) || 10,
      status,
      chargeType,
    }),
    getProfileData().catch(() => null),
  ]);

  return (
    <PosCharges
      charges={result?.success ? (result.data ?? []) : []}
      meta={result?.success ? result.meta : undefined}
      loadError={
        result?.success
          ? undefined
          : result?.message || "Could not load POS charges."
      }
      isFiltered={!!status || !!chargeType}
      plan={
        vendor
          ? {
              role: vendor.role,
              posPaymentDecision: vendor.posPaymentDecision,
              posPaymentOption: vendor.posPaymentOption,
            }
          : null
      }
    />
  );
}
