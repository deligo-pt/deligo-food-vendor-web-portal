"use client";

import ProductVariationCard from "@/src/components/Dashboard/Products/VariationManagement/ProductVariationCard";
import AllFilters from "@/src/components/Filtering/AllFilters";
import CategoryGroups from "@/src/components/Dashboard/Products/VariationManagement/CategoryGroups";
import TitleHeader from "@/src/components/TitleHeader/TitleHeader";
import { useListNavigation } from "@/src/hooks/use-list-navigation";
import { useTranslation } from "@/src/hooks/use-translation";
import { TMeta } from "@/src/types";
import { TProduct } from "@/src/types/product.type";
import { TVendor } from "@/src/types/vendor.type";
import { TVariationSummary } from "@/src/utils/variationSummary";
import { motion } from "framer-motion";
import { Layers, Loader2, Package, Tag } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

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
  const allProducts = productsData.data ?? [];

  // Active / Inactive / All (sheet rows 36/39, 8 Dec 2026). Inactive products
  // are not in Menu & Items, so they are badged and can be filtered out here.
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const isInactive = (p: TProduct) => p.meta?.status === "INACTIVE";
  const statusCounts = {
    ALL: allProducts.length,
    ACTIVE: allProducts.filter((p) => !isInactive(p)).length,
    INACTIVE: allProducts.filter(isInactive).length,
  };
  const products =
    statusFilter === "ALL"
      ? allProducts
      : allProducts.filter((p) => (statusFilter === "INACTIVE") === isInactive(p));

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

  // Whole catalogue, not this page (see `utils/variationSummary.ts`). "–" if
  // the counts couldn't be loaded, rather than a wrong 0.
  const count = (value: number | undefined) => (summary ? value : "–");

  // "Products" and "Variations" are filter buttons: all products, or only the
  // ones with variations. Search and sort stay as they are.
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

        {/* Search and sort only (2 Dec 2026): the Filters panel offered just
            "With / Without variations", which the Products and Variations
            buttons below already do. */}
        <AllFilters sortOptions={sortOptions} />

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
            <span className="text-sm font-bold">{count(summary?.withVariations)}</span>
          </button>
          <div className="w-px h-4 bg-gray-200" />
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-green-400" />
            <span className="text-sm text-gray-500">{t("options")}:</span>
            <span className="text-sm font-bold text-gray-900">
              {count(summary?.options)}
            </span>
          </div>
          {/* Status filter (sheet rows 36/39): every product is on the page,
              so it filters here. Counts follow the search and buttons above. */}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-gray-500">{t("vm_status_label")}:</span>
            <div role="group" aria-label={t("vm_status_label")} className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
              {(["ALL", "ACTIVE", "INACTIVE"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={statusFilter === value}
                  onClick={() => setStatusFilter(value)}
                  className={`rounded-md px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC3173]/40 ${
                    statusFilter === value
                      ? "bg-white font-semibold text-[#DC3173] shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {t(value === "ALL" ? "vm_status_all" : value === "ACTIVE" ? "vm_status_active" : "vm_status_inactive")}{" "}
                  <span className="text-xs opacity-70">({statusCounts[value]})</span>
                </button>
              ))}
            </div>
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
          {/* Grouped by category, each one opens and closes (5 Dec 2026).
              Every product is on the page, so a category is never split
              across pages. */}
          <CategoryGroups
            products={products}
            t={t}
            renderProduct={(product, index) => (
              <motion.div
                key={product._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 10) * 0.05 }}
              >
                <ProductVariationCard
                  product={product} businessTypeSlug={vendor?.businessDetails?.businessTypeSlug as "store" | "restaurant"}
                  t={t}
                />
              </motion.div>
            )}
          />

          {/* Nothing with the chosen status, but the list itself isn't empty. */}
          {allProducts.length > 0 && statusFilter !== "ALL" && products.length === 0 && (
            <p className="py-12 text-center text-sm text-gray-500">
              {t("vm_no_products_for_status")}
            </p>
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
