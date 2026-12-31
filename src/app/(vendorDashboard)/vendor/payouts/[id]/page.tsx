import { serverRequest } from "@/lib/serverFetch";
import PayoutDetails from "@/src/components/Dashboard/Payments/Payouts/PayoutDetails";
import { getPayoutOrdersReq } from "@/src/services/dashboard/payout/payout.service";
import { TResponse } from "@/src/types";
import { TPayout } from "@/src/types/payout.type";
import { isRedirectError } from "next/dist/client/components/redirect-error";

export default async function PayoutDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let initialData: TPayout = {} as TPayout;

  try {
    const result = (await serverRequest.get(
      `/payouts/${id}`,
    )) as TResponse<TPayout>;

    if (result?.success) {
      initialData = result.data || {};
      if (initialData.includedOrders?.length)
        initialData.includedOrders = await getPayoutOrdersReq({
          payoutId: initialData.payoutId,
          includedOrders: initialData.includedOrders,
        });
    }
  } catch (err) {
    console.log("Server fetch error:", err);
    if (isRedirectError(err)) throw err;
  }

  return <PayoutDetails payout={initialData} />;
}
