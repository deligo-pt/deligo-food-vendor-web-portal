"use client";

/**
 * All Items → View (3 Dec 2026): the customer-style preview with the vendor's
 * own actions in its footer — Edit, Copy to Branch (when there is an approved
 * branch), Delete, and the full Product Details page.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, PencilLine, SquaresSubtract, Trash2 } from "lucide-react";
import CopyToBranchDialog from "@/src/components/Dashboard/Products/CopyToBranchDialog";
import ProductCustomerPreview, {
  type TPreviewAddonGroup,
  type TPreviewProduct,
} from "@/src/components/Dashboard/Products/CustomerPreview/ProductCustomerPreview";
import { getAddonGroupReq } from "@/src/services/dashboard/add-ons/add-ons";
import { getEffectiveSdrDeposit } from "@/src/services/dashboard/sdr/sdr";
import type { TProduct } from "@/src/types/product.type";
import type { TVendor } from "@/src/types/vendor.type";
import { approvedBranches } from "@/src/utils/productCopy";

// Module-level, so the preview's add-on effect sees the same function each render.
const loadAddonGroup = async (id: string) =>
  ((await getAddonGroupReq(id))?.data as TPreviewAddonGroup | undefined) ?? null;
// The SDR amount per container in force (0 when SDR is off).
const loadDepositRate = async () => {
  const sdr = await getEffectiveSdrDeposit();
  return sdr.isActive ? sdr.depositAmount : 0;
};

const BTN =
  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors";

export default function VendorProductPreview({
  product,
  branches,
  lang,
  t,
  onEdit,
  onDelete,
  onClose,
}: {
  product: TProduct;
  branches: TVendor[];
  lang: string;
  t: (key: string) => string;
  onEdit: (product: TProduct) => void;
  onDelete: (productId: string) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [copyOpen, setCopyOpen] = useState(false);
  const canCopy = approvedBranches(branches).length > 0;

  return (
    <>
      {/* Hidden while Copy to Branch is open: the dialog sits below the
          preview's overlay, and comes back to the preview when it closes. */}
      {!copyOpen && <ProductCustomerPreview
        product={product as unknown as TPreviewProduct}
        lang={lang}
        t={t}
        loadAddonGroup={loadAddonGroup}
        loadDepositRate={loadDepositRate}
        onClose={onClose}
        actions={
          <>
            <button
              type="button"
              onClick={() => router.push(`/vendor/all-items/${product.productId}`)}
              className={`${BTN} border-gray-300 text-gray-700 hover:bg-gray-50`}
            >
              <ExternalLink className="h-4 w-4" />
              {t("cpv_full_details")}
            </button>
            {canCopy && (
              <button
                type="button"
                onClick={() => setCopyOpen(true)}
                className={`${BTN} border-[#DC3173] text-[#DC3173] hover:bg-[#DC3173]/5`}
              >
                <SquaresSubtract className="h-4 w-4" />
                {t("copy_to_branch")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className={`${BTN} border-[#DC3173] bg-[#DC3173] text-white hover:bg-[#c02a64]`}
            >
              <PencilLine className="h-4 w-4" />
              {t("edit")}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(product.productId);
              }}
              title={t("delete")}
              aria-label={t("delete")}
              className={`${BTN} border-red-500 text-red-500 hover:bg-red-50`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        }
      />}
      {canCopy && (
        <CopyToBranchDialog
          open={copyOpen}
          onOpenChange={setCopyOpen}
          productIds={[product.productId]}
          branches={branches}
          t={t}
        />
      )}
    </>
  );
}
