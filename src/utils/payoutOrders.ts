import { TPayoutOrder } from "@/src/types/payout.type";
import { formatPrice } from "@/src/utils/formatPrice";

const euro = (amount: number) => `${formatPrice(amount)} €`;
const minus = (amount: number) => (amount > 0 ? `-${euro(amount)}` : euro(0));

/**
 * The free delivery share as shown in a payout. The minus sign appears only
 * when the share really was taken out of this order's net payout. Empty when the
 * vendor paid nothing, "—" when the amount couldn't be loaded.
 */
const shareText = (order: TPayoutOrder) => {
  const share = order.freeDeliveryShare;
  if (share == null) return "—";
  if (share <= 0) return "";
  const takenOut =
    (order.grossEarnings ?? 0) -
    (order.platformDeduction ?? 0) +
    (order.sdrReimbursement ?? 0) -
    (order.netPayout ?? 0);
  return Math.abs(takenOut - share) < 0.015 ? minus(share) : euro(share);
};

/** One payout order as texts, the same on the page and in the PDF. */
export const payoutOrderTexts = (order: TPayoutOrder) => ({
  gross: euro(order.grossEarnings ?? 0),
  deduction: minus(order.platformDeduction ?? 0),
  deposit: order.sdrReimbursement ? euro(order.sdrReimbursement) : "",
  share: shareText(order),
  net: euro(order.netPayout ?? 0),
});

/** The free delivery column is only there when it has something to say. */
export const hasFreeDeliveryShare = (orders: TPayoutOrder[]) =>
  orders.some(
    ({ freeDeliveryShare: share }) => share == null || share > 0,
  );

export const hasDeposit = (orders: TPayoutOrder[]) =>
  orders.some((order) => (order.sdrReimbursement ?? 0) > 0);
