"use client";

/**
 * Small square picture of a menu item, for the item boxes on Update Discounts
 * and Increase Prices (3 Dec 2026) — the same thumbnail the admin panel shows
 * on its copies of these pages. No picture, or one that fails to load, shows a
 * package icon instead.
 */

import { useState } from "react";
import { Package } from "lucide-react";
import { getProductImage } from "@/src/consts/product.const";

export default function ProductThumb({ product }: { product: { image?: string; images?: string[] } }) {
  const [failed, setFailed] = useState(false);
  const src = getProductImage(product);

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-gray-50">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <Package size={16} className="text-gray-300" />
      )}
    </div>
  );
}
