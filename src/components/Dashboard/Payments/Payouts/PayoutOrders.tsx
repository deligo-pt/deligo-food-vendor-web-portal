"use client";

import { useTranslation } from "@/src/hooks/use-translation";
import { TPayoutOrder } from "@/src/types/payout.type";
import { hasDeposit, hasFreeDeliveryShare, payoutOrderTexts } from "@/src/utils/payoutOrders";
import { format } from "date-fns";
import { ReceiptTextIcon } from "lucide-react";
import Link from "next/link";

/** The orders a payout is made of, and how each one came to its net amount. */
export default function PayoutOrders({ orders }: { orders: TPayoutOrder[] }) {
  const { t } = useTranslation();
  if (orders.length === 0) return null;
  const withDeposit = hasDeposit(orders);
  const withShare = hasFreeDeliveryShare(orders);

  return (
    <div
      data-testid="payout-orders"
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
    >
      <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
        <ReceiptTextIcon className="w-4 h-4 text-[#DC3173]" />
        {t("payout_orders_title")}
      </h3>
      {/* Scrolls sideways rather than pushing the page wider on a phone. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-gray-100 align-bottom text-xs text-gray-500">
              <th className="py-2 pr-2 text-left font-semibold">{t("order_id")}</th>
              <th className="px-2 py-2 text-left font-semibold">{t("date")}</th>
              <th className="px-2 py-2 text-right font-semibold">{t("payout_order_gross")}</th>
              <th className="px-2 py-2 text-right font-semibold">{t("payout_order_deduction")}</th>
              {withDeposit && (
                <th className="px-2 py-2 text-right font-semibold">{t("sdr_container_deposit")}</th>
              )}
              {withShare && (
                <th className="px-2 py-2 text-right font-semibold">{t("payout_order_free_delivery")}</th>
              )}
              <th className="py-2 pl-2 text-right font-semibold">{t("payout_order_net")}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const text = payoutOrderTexts(order);
              return (
                <tr key={order.orderId} className="whitespace-nowrap border-b border-gray-50 last:border-0">
                  <td className="py-2.5 pr-2">
                    <Link
                      href={`/vendor/all-orders/${order.orderId}`}
                      className="font-medium text-[#DC3173] hover:underline"
                    >
                      {order.orderId}
                    </Link>
                  </td>
                  <td className="px-2 py-2.5 text-gray-600">
                    {order.orderCreatedAt ? format(new Date(order.orderCreatedAt), "dd/MM/yyyy") : "—"}
                  </td>
                  <td className="px-2 py-2.5 text-right text-gray-700">{text.gross}</td>
                  <td className="px-2 py-2.5 text-right text-gray-700">{text.deduction}</td>
                  {withDeposit && (
                    <td className="px-2 py-2.5 text-right text-gray-700">{text.deposit}</td>
                  )}
                  {withShare && (
                    <td className="px-2 py-2.5 text-right text-gray-700">{text.share}</td>
                  )}
                  <td className="py-2.5 pl-2 text-right font-semibold text-gray-900">{text.net}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
