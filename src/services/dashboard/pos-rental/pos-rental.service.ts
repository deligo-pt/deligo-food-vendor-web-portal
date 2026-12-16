"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TPosCharge, TPosChargeStatus, TPosChargeType } from "@/src/types/vendor-rank.type";
import { catchAsync } from "@/src/utils/catchAsync";

// Postman: Deligo Server (Panel-Wise) > 02. Vendor & Sub-Vendor Panel > 05. Orders & POS > List My POS Charges

/**
 * The signed-in vendor's own POS rental / installment charges.
 * Main vendors only in the UI: a branch is never charged (the call is allowed
 * but always empty). Empty while POS rental is off on the platform.
 */
export const getMyPosChargesReq = async (
  queries: {
    page?: number;
    limit?: number;
    sortBy?: string;
    status?: TPosChargeStatus;
    chargeType?: TPosChargeType;
  } = {},
) => {
  return catchAsync<TPosCharge[]>(async () => {
    return await serverRequest.get("/pos-rental/charges/my", {
      params: {
        page: queries.page ?? 1,
        limit: queries.limit ?? 10,
        sortBy: queries.sortBy ?? "-weekStart",
        ...(queries.status && { status: queries.status }),
        ...(queries.chargeType && { chargeType: queries.chargeType }),
      },
    });
  });
};
