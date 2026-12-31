"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TResponse } from "@/src/types";
import { TOrderDetails } from "@/src/types/order.type";
import { TPayout, TPayoutOrder } from "@/src/types/payout.type";
import { isRedirectError } from "next/dist/client/components/redirect-error";

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

/**
 * The payout's orders, each with what the vendor paid towards the customer's
 * free delivery. The payout itself doesn't carry that amount, so it is read
 * from the vendor's orders: newest first, 100 at a time, only as far back as
 * needed. An order that isn't reached keeps `null` (unknown), never 0.
 */
export const getPayoutOrdersReq = async (
  payout: Pick<TPayout, "payoutId" | "includedOrders">,
): Promise<TPayoutOrder[]> => {
  const shares = new Map<string, number>();
  let orders = payout.includedOrders;

  try {
    if (!orders) {
      const result = (await serverRequest.get(
        `/payouts/${payout.payoutId}`,
      )) as TResponse<TPayout>;
      orders = result?.data?.includedOrders ?? [];
    }

    const missing = new Set(orders.map((order) => order.orderId));
    for (let page = 1; missing.size > 0 && page <= MAX_PAGES; page++) {
      const result = (await serverRequest.get("/orders", {
        params: { limit: PAGE_SIZE, page, sortBy: "-createdAt" },
      })) as TResponse<TOrderDetails[]>;
      const found = result?.success ? (result.data ?? []) : [];

      for (const { orderId, payoutSummary } of found) {
        if (missing.delete(orderId))
          shares.set(orderId, payoutSummary?.deliverySubsidy?.vendorFunded ?? 0);
      }
      if (found.length < PAGE_SIZE) break;
    }
  } catch (err) {
    if (isRedirectError(err)) throw err;
    console.log("Payout orders error:", err);
  }

  return (orders ?? []).map((order) => ({
    ...order,
    freeDeliveryShare: shares.get(order.orderId) ?? null,
  }));
};
