"use client";

import { useStore } from "@/src/store/store";
import { TProduct } from "@/src/types/product.type";
import { motion } from "framer-motion";
import { Check, Clock, ShoppingBag, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getProductImage } from "@/src/consts/product.const";
import { displayCurrency } from "@/src/utils/currency";

interface IProps {
  product: TProduct;
  onEdit: (product: TProduct) => void;
  onDelete: (id: string) => void;
  t: (key: string) => string;
  /** Selection is off unless the catalogue asks for it, so the card is unchanged by default. */
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (product: TProduct) => void;
  /** View: the customer-style preview (3 Dec 2026). Without it, View opens the details page. */
  onView?: (product: TProduct) => void;
}

export default function ProductCard({
  product,
  onEdit,
  onDelete,
  t,
  selectable = false,
  selected = false,
  onToggleSelect,
  onView,
}: IProps) {
  const { lang } = useStore();
  const router = useRouter();

  const statusColors = {
    ACTIVE: "bg-green-100 text-green-800",
    INACTIVE: "bg-gray-100 text-gray-800",
    DELETED: "bg-red-100 text-red-800",
  };

  const availabilityColors = {
    "In Stock": "bg-green-100 text-green-800",
    "Out of Stock": "bg-red-100 text-red-800",
    Limited: "bg-yellow-100 text-yellow-800",
  };

  // VAT helpers (supports common field names)
  const taxPercentage = product.pricing?.taxRate ?? null;
  const taxAmount = product.pricing?.taxAmount ?? null;

  const hasTax =
    (taxAmount !== null && taxAmount !== undefined);

  return (
    <motion.div
      onClick={selectable ? () => onToggleSelect?.(product) : undefined}
      // `h-full` + a column: the grid stretches the card, and without this the
      // spare height pooled at the bottom instead of being distributed, so two
      // cards in the same row put their buttons at different heights.
      className={`flex h-full flex-col bg-white rounded-lg shadow-md overflow-hidden border transition-all ${selectable ? "cursor-pointer" : ""
        } ${selected
          ? "border-[#DC3173] ring-2 ring-[#DC3173]/30"
          : "border-gray-100"
        }`}
      // A fade only. It used to rise 20px as well, and with a page of new
      // cards arriving under the vendor's eye that read as the list moving.
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      transition={{
        duration: 0.3,
      }}
      whileHover={{
        y: -5,
        boxShadow: "0 10px 20px rgba(220, 49, 115, 0.15)",
        transition: {
          duration: 0.2,
        },
      }}
    >
      <div className="relative h-48 shrink-0 flex items-center justify-center overflow-hidden">
        {/* A brand wash over the photo while selected. The mark tells you which
            card; this tells you at a glance how many, without reading corners. */}
        {selectable && selected && (
          <div
            className="pointer-events-none absolute inset-0 z-[1] bg-[#DC3173]/15"
            aria-hidden="true"
          />
        )}
        {/* Clone checkbox: on the photo's bottom-right corner (3 Dec 2026). */}
        {selectable && (
          <span
            className={`absolute bottom-2 right-2 z-[2] flex h-6 w-6 items-center justify-center rounded-md border-2 shadow-sm transition-colors ${selected
              ? "border-[#DC3173] bg-[#DC3173] text-white"
              : "border-[#DC3173] bg-white text-[#DC3173]/25"
              }`}
            aria-hidden="true"
          >
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
        )}
        {getProductImage(product) ? (
          <Image
            src={getProductImage(product) as string}
            alt={product?.name?.[lang] as string}
            // `cover`, not `fill`: `fill` stretches a photo to the box, which
            // is why a wide banner and a square dish looked differently
            // proportioned side by side.
            className="w-full h-full object-cover"
            width={500}
            height={500}
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <ShoppingBag className="h-12 w-12 text-gray-400" />
          </div>
        )}
        {/* {product.meta.isFeatured && (
          <div className="absolute top-2 right-2 z-[2] bg-[#DC3173] text-white text-xs font-bold px-2 py-1 rounded-md">
            Featured
          </div>
        )} */}
        <div
          className={`absolute top-2 left-2 z-[2] text-xs font-medium px-2 py-1 rounded-md ${statusColors[
            product.isDeleted ? "DELETED" : product.meta.status
          ]
            }`}
        >
          {product.isDeleted ? "DELETED" : product.meta.status}
        </div>
        {/* SDR: this product carries the container deposit. */}
        {product.sdr?.applicable && (
          <div
            className="absolute bottom-2 left-2 z-[2] text-xs font-semibold px-2 py-1 rounded-md bg-sky-100 text-sky-800"
            title={t("sdr_container_deposit")}
          >
            SDR
          </div>
        )}
        {/* `> 0`, not truthiness: a discount of 0 rendered a stray "0" here. */}
        {Number(product?.pricing?.discount) > 0 && <div
          className={`absolute top-2 right-2 z-[2] text-xs font-medium px-2 py-1 rounded-md bg-[#DC3173] text-white`}
        >
          {/* A FLAT discount is an amount in euros, not a percentage:
              Chocolate Salami's €0.60 off read as "0.6 % OFF". */}
          {product.pricing?.discountType === "FLAT"
            ? `${new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(product.pricing.discount))}\u00A0€ OFF`
            : `${product.pricing?.discount} % OFF`}
        </div>}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex justify-between items-start mb-2">
          {/* Cut with "…" when long; `title` shows the whole name on hover. */}
          <h3 className="text-lg font-bold text-gray-900 truncate" title={product.name?.[lang]}>
            {product.name?.[lang]}
          </h3>
          <div className="flex items-center">
            <Star
              className="h-4 w-4 text-yellow-400 mr-1"
              fill="currentColor"
            />
            <span className="text-sm font-medium">
              {product.rating ? product.rating.average.toFixed(1) : "N/A"}
            </span>
          </div>
        </div>

        {/* Rendered even when empty. Dropping the element moved the price and
            the buttons up by two lines, so a product without a description
            never lined up with the one beside it. */}
        <p
          className="text-gray-600 text-sm mb-3 line-clamp-2 min-h-[2.5rem]"
          title={product.description?.[lang] || undefined}
        >
          {product.description?.[lang]}
        </p>

        {/* Price + VAT. VAT sits beside the price as "VAT 23%" only (3 Dec 2026);
            it used to have its own line, "Inc. VAT 23% (0,32 €)". */}
        <div className="mb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="text-lg font-bold text-[#DC3173]">
                {new Intl.NumberFormat("de-DE", {
                  minimumFractionDigits: 2,
                }).format(product.pricing.finalPrice)}
                &nbsp;{displayCurrency(product.pricing.currency)}
              </span>

              {product?.pricing?.discount ? (
                <span className="text-xs line-through text-gray-400">
                  {new Intl.NumberFormat("de-DE", {
                    minimumFractionDigits: 2,
                  }).format(product.pricing.price)}
                  &nbsp;{displayCurrency(product.pricing.currency)}
                </span>
              ) : null}

              {/* VAT beside the price, rate only (3 Dec 2026). */}
              {hasTax && taxPercentage !== null && taxPercentage !== undefined && (
                <span className="shrink-0 whitespace-nowrap rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">
                  {t("vat")} {taxPercentage}%
                </span>
              )}
            </div>

            {product.stock?.availabilityStatus && (
              <div
                className={`shrink-0 text-xs px-2 py-1 rounded-full ${availabilityColors[product.stock.availabilityStatus]
                  }`}
              >
                {product.stock.availabilityStatus}
              </div>
            )}
          </div>
        </div>

        {product.deliveryInfo && (
          <div className="flex items-center text-xs text-gray-500 mb-3">
            <Clock className="h-3 w-3 mr-1" />
            <span>{product.deliveryInfo.deliveryType}</span>
            {product.deliveryInfo.estimatedTime && (
              <span className="ml-1">
                • {product.deliveryInfo.estimatedTime}
              </span>
            )}
          </div>
        )}

        {/* `flex-wrap`: the button group is `shrink-0`, so on a narrow card the
            row used to overflow and press the tick flat against View — worst
            on products with no vendor name, where nothing sits between them to
            absorb it. Wrapping drops the buttons to their own line instead;
            at normal widths nothing moves. */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-3 pt-3 border-t border-gray-100">
          {/* Vendor name. View/Edit/Delete are hidden while selecting; the
              clone checkbox is on the photo's bottom-right corner. */}
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs text-gray-500" title={product.vendor?.vendorName}>
              {product.vendor?.vendorName}
            </span>
          </div>
          {/* Hidden while selecting (3 Dec 2026). */}
          {!selectable && <div
            className="flex shrink-0 space-x-2"
            onClick={(event) => event.stopPropagation()}
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() =>
                onView
                  ? onView(product)
                  : router.push(`/vendor/all-items/${product.productId}`)
              }
              className="text-xs px-3 py-1 rounded-md border border-[#DC3173] text-[#DC3173] hover:bg-[#DC3173] hover:text-white transition-colors"
            >
              {t("view")}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onEdit(product)}
              className="text-xs px-3 py-1 rounded-md border border-[#DC3173] text-[#DC3173] hover:bg-[#DC3173] hover:text-white transition-colors"
            >
              {t("edit")}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onDelete(product.productId)}
              className="px-2 py-1 rounded-md border border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
              title={t("delete")}
              aria-label={t("delete")}
            >
              <Trash2 className="w-4 h-4" />
            </motion.button>
          </div>}
        </div>
      </div>
    </motion.div>
  );
}