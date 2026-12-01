"use client";

import ProductVariationCard from "@/src/components/Dashboard/Products/VariationManagement/ProductVariationCard";
import AllFilters from "@/src/components/Filtering/AllFilters";
import PaginationComponent from "@/src/components/Filtering/PaginationComponent";
import TitleHeader from "@/src/components/TitleHeader/TitleHeader";
import { useListNavigation } from "@/src/hooks/use-list-navigation";
import { useTranslation } from "@/src/hooks/use-translation";
import { TMeta } from "@/src/types";
import { TProduct } from "@/src/types/product.type";
import { TVendor } from "@/src/types/vendor.type";
import { TVariationSummary } from "@/src/utils/variationSummary";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, ListChecks, Loader2, Package, Tag } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";

interface IProps {
  productsData: { data: TProduct[]; meta?: TMeta };
  /** Counts over the whole catalogue; `null` if they couldn't be loaded. */
  summary: TVariationSummary | null;
  vendor: TVendor;
}

export default function VariationManagement({ productsData, summary, vendor }: IProps) {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  // True while a button, search, filter, sort or page change loads its products.
  const { push, isPending: updatingList } = useListNavigation();
  const [isFiltering, startTransition] = useTransition();

  const sortOptions = [
    { label: t("newest_first"), value: "-createdAt" },
    { label: t("oldest_first"), value: "createdAt" },
    { label: t("name_a_to_z"), value: "name" },
    { label: t("name_z_to_a"), value: "-name" },
    { label: t("price_high_to_low"), value: "-pricing.finalPrice" },
    { label: t("price_low_to_high"), value: "pricing.finalPrice" },
    { label: t("highest_rated"), value: "-rating.average" },
    { label: t("lowest_rated"), value: "rating.average" },
  ];

  const filterOptions = [
    {
      label: t("variations"),
      key: "variations",
      placeholder: t("variations"),
      type: "select",
      items: [
        { label: t("with_variations"), value: "with" },
        { label: t("without_variations"), value: "without" },
      ],
    },
  ];

  // Whole catalogue, not this page (see `utils/variationSummary.ts`). "–" if
  // the counts couldn't be loaded, rather than a wrong 0.
  const count = (value: number | undefined) => (summary ? value : "–");

  // "Products" and "Variations" are filter buttons: all products, or only the
  // ones with variations. Search, sort and the other filters stay as they are.
  const variationsParam = searchParams.get("variations") || "";
  // The button just clicked, until its products arrive: it lights up at once.
  const [shownVariations, setShownVariations] = useOptimistic(variationsParam);

  const showVariations = (value: "" | "with") => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("variations", value);
    else params.delete("variations");
    params.delete("page");
    startTransition(() => {
      setShownVariations(value);
      push(`?${params.toString()}`);
    });
  };

  const filterButton = (active: boolean) =>
    `flex cursor-pointer items-center gap-2 rounded-lg border border-[#DC3173] px-3.5 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC3173]/40 ${
      active ? "bg-[#DC3173] text-white" : "bg-white text-[#DC3173] hover:bg-[#DC3173]/5"
    }`;

  return (
    <div className="min-h-screen bg-pink-50/50 pb-20">
      <div className="max-w-full ">
        {/* Header */}
        <TitleHeader
          title={t("variation_management")}
          subtitle={t("add_edit_manage_product_variation")}
        />

        {/* Filters */}
        {/* Keyed: it reads the URL once, so its "With variations" tag would not
            follow the buttons below. */}
        <AllFilters key={variationsParam} sortOptions={sortOptions} filterOptions={filterOptions} />

        {/* Stats */}
        <motion.div
          initial={{
            opacity: 0,
            y: 10,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.15,
          }}
          className="flex flex-wrap items-center gap-6 mb-8 px-5 py-3.5 bg-white rounded-xl border border-gray-100 shadow-sm"
        >
          <button
            type="button"
            aria-pressed={shownVariations === ""}
            onClick={() => showVariations("")}
            className={filterButton(shownVariations === "")}
          >
            {isFiltering && shownVariations === "" ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Package size={16} />
            )}
            <span className="text-sm">{t("products")}:</span>
            <span className="text-sm font-bold">{count(summary?.products)}</span>
          </button>
          <div className="w-px h-4 bg-gray-200" />
          <div className="flex items-center gap-2">
            <ListChecks size={16} className="text-[#DC3173]" />
            <span className="text-sm text-gray-500">{t("with_variations")}:</span>
            <span className="text-sm font-bold text-gray-900">
              {count(summary?.withVariations)}
            </span>
          </div>
          <div className="w-px h-4 bg-gray-200" />
          <button
            type="button"
            aria-pressed={shownVariations === "with"}
            onClick={() => showVariations("with")}
            className={filterButton(shownVariations === "with")}
          >
            {isFiltering && shownVariations === "with" ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Layers size={16} />
            )}
            <span className="text-sm">{t("variations")}:</span>
            <span className="text-sm font-bold">{count(summary?.variations)}</span>
          </button>
          <div className="w-px h-4 bg-gray-200" />
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-green-400" />
            <span className="text-sm text-gray-500">{t("options")}:</span>
            <span className="text-sm font-bold text-gray-900">
              {count(summary?.options)}
            </span>
          </div>
        </motion.div>

        {/* Sticky and without height: in view at any scroll, and nothing jumps */}
        <div role="status" className="pointer-events-none sticky top-24 z-20 flex h-0 justify-center">
          {updatingList && (
            <span className="flex h-10 items-center gap-2 rounded-full border border-[#DC3173]/30 bg-white px-5 text-sm font-medium text-[#DC3173] shadow-lg">
              <Loader2 size={18} className="animate-spin" />
              {t("updating_list")}
            </span>
          )}
        </div>

        {/* Product List */}
        <div
          aria-busy={updatingList}
          className={`space-y-4 transition-opacity ${updatingList ? "pointer-events-none opacity-50" : ""}`}
        >
          <AnimatePresence mode="popLayout">
            {productsData.data?.map((product, index) => (
              <motion.div
                key={product._id}
                initial={{
                  opacity: 0,
                  y: 16,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  delay: index * 0.05,
                }}
              >
                <ProductVariationCard
                  product={product} businessTypeSlug={vendor?.businessDetails?.businessTypeSlug as "store" | "restaurant"}
                  t={t}
                />
              </motion.div>
            ))}
          </AnimatePresence>

          {!!productsData.meta?.totalPage && productsData.meta.totalPage > 1 && (
            <div className="pt-4">
              <PaginationComponent totalPages={productsData.meta.totalPage} />
            </div>
          )}

          {productsData.meta?.total === 0 && (
            <div className="text-center py-16">
              <div className="inline-flex p-4 bg-white rounded-full text-[#DC3173] mb-3 shadow-sm">
                <Package size={32} />
              </div>
              <h3 className="text-lg font-medium text-gray-900">
                {t("no_products_found")}
              </h3>
              <p className="text-gray-500 mt-1">
                {t("try_adjusting_your_search_or_filter")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
