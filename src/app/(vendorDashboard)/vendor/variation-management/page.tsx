import { serverRequest } from "@/lib/serverFetch";
import VariationManagement from "@/src/components/Dashboard/Products/VariationManagement/VariationManagement";
import { TMeta, TResponse } from "@/src/types";
import { TProduct } from "@/src/types/product.type";
import { TVendor } from "@/src/types/vendor.type";
import { getVendorInfo } from "@/src/utils/getVendorInfo";
import {
  matchesVariationsFilter,
  summarizeVariations,
  TVariationSummary,
  variationsFilter,
} from "@/src/utils/variationSummary";
import { isRedirectError } from "next/dist/client/components/redirect-error";

interface IProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/** Products per request when the whole catalogue is needed. */
const ALL_PAGE_SIZE = 500;

/**
 * Every product matching `params`, a page of 500 at a time. The backend can't
 * filter on "has variations", so that filter and the counts work from this.
 */
async function getAllProducts(params: Record<string, string | number>, lang: string) {
  const all: TProduct[] = [];
  for (let page = 1; ; page++) {
    const result = (await serverRequest.get("/products", {
      params: { ...params, limit: ALL_PAGE_SIZE, page },
      headers: { "Accept-Language": lang },
    })) as unknown as TResponse<TProduct[]>;
    if (!result?.success) throw new Error(result?.message || "Failed to load products");
    all.push(...(result.data ?? []));
    const totalPage = result.meta?.totalPage ?? 1;
    if (page >= totalPage || !result.data?.length) return all;
  }
}

export default async function VariationManagementPage({
  searchParams,
}: IProps) {
  const vendorInfo = await getVendorInfo();
  const queries = (await searchParams) || {};
  const searchTerm = queries.searchTerm || "";
  const sortBy = queries.sortBy || "-createdAt";
  const lang = (queries.lang as string) || "en";
  const variations = variationsFilter(queries.variations);

  const query = {
    sortBy: sortBy as string,
    ...(searchTerm ? { searchTerm: searchTerm as string } : {}),
  };

  const initialData: { data: TProduct[]; meta?: TMeta } = { data: [] };
  let summary: TVariationSummary | null = null;

  // The counts cover the whole catalogue (only the variations are fetched), so
  // they don't depend on the page, the search or the filters.
  const summaryRequest = getAllProducts({ fields: "variations" }, lang)
    .then((all) => {
      summary = summarizeVariations(all);
    })
    .catch((err) => {
      console.log("Variation summary fetch error:", err);
      if (isRedirectError(err)) throw err;
    });

  // Every product, grouped by category on the page (5 Dec 2026): no pages,
  // so a category is never split. The "with variations" filter is applied
  // here, as the backend has none.
  const listRequest = (async () => {
    try {
      const all = await getAllProducts(query, lang);
      const matching = variations
        ? all.filter((product) => matchesVariationsFilter(product, variations))
        : all;
      initialData.data = matching;
      initialData.meta = { page: 1, limit: matching.length, total: matching.length, totalPage: 1 };
    } catch (err) {
      console.log("Server fetch error:", err);
      if (isRedirectError(err)) throw err;
    }
  })();

  await Promise.all([summaryRequest, listRequest]);

  return (
    <VariationManagement
      productsData={initialData}
      summary={summary}
      vendor={(vendorInfo?.vendor as TVendor) || {}}
    />
  );
}
