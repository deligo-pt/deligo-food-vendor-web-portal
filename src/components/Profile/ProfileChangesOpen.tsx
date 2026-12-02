"use client";

/**
 * Profile → "Changes allowed" card (2 Dec 2026).
 *
 * When an admin allows changes on a locked profile (Postman: Corrections
 * Request > 1. Admin - Raise Correction Request), `correctionRequest.status`
 * is `PENDING`. This card lists what is open and has the "I'm done" button,
 * which calls `PATCH /auth/:userId/confirm-corrections`: the request closes and
 * the profile locks again. Until then the admin can't allow anything else.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Loader2, LockOpen } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { useTranslation } from "@/src/hooks/use-translation";
import { confirmCorrectionsReq } from "@/src/services/becomeVendor/become-vendor";
import type { TVendor } from "@/src/types/vendor.type";

// Field / document names the admin can open → translation keys.
const LABELS: Record<string, string> = {
  contactNumber: "pcc_f_phone",
  name: "pcc_f_name",
  address: "pcc_f_address",
  businessDetails: "pcc_f_business",
  bankDetails: "pcc_f_bank",
  idProofFront: "pcc_d_id_front",
  idProofBack: "pcc_d_id_back",
  businessLicenseDoc: "pcc_d_license",
  businessLicense: "pcc_d_license",
  taxDoc: "pcc_d_tax",
  agoserisHaccpCertificate: "pcc_d_haccp",
  ibanProof: "pcc_d_iban",
  activityDocument: "pcc_d_activity",
  proofOfAddress: "pcc_d_address",
  myPhoto: "pcc_d_photo",
  storePhoto: "pcc_d_store",
  menuUpload: "pcc_d_menu",
};

export default function ProfileChangesOpen({
  userId,
  correctionRequest,
}: {
  userId: string;
  correctionRequest: TVendor["correctionRequest"];
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (correctionRequest?.status !== "PENDING") return null;

  // "bankDetails.iban" → the "bankDetails" label.
  const label = (name: string) => {
    const key = LABELS[name] ?? LABELS[name.split(".")[0]];
    return key ? t(key) : name;
  };
  const items = [...(correctionRequest.fields ?? []), ...(correctionRequest.docTitles ?? [])].map(label);

  const confirm = async () => {
    setBusy(true);
    const result = await confirmCorrectionsReq(userId);
    setBusy(false);
    if (!result?.success) {
      toast.error(result?.message || t("pcc_failed"));
      return;
    }
    toast.success(t("pcc_done"));
    setAsking(false);
    router.refresh();
  };

  return (
    <div
      data-testid="profile-changes-open"
      className="mb-6 flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex gap-3">
        <LockOpen className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1 text-sm">
          <p className="text-base font-semibold">{t("pcc_title")}</p>
          <p>
            <span className="font-medium">{t("pcc_items")}:</span> {[...new Set(items)].join(", ")}
          </p>
          {correctionRequest.remarks && (
            <p>
              <span className="font-medium">{t("pcc_message")}:</span> {correctionRequest.remarks}
            </p>
          )}
          <p className="text-xs text-amber-800">{t("pcc_hint")}</p>
        </div>
      </div>
      <Button
        type="button"
        onClick={() => setAsking(true)}
        className="shrink-0 bg-[#DC3173] text-white hover:bg-[#c02a64]"
      >
        <CheckCircle2 className="h-4 w-4" />
        {t("pcc_button")}
      </Button>

      {asking && (
        <Dialog open onOpenChange={(o) => !o && !busy && setAsking(false)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("pcc_confirm_title")}</DialogTitle>
              <DialogDescription>{t("pcc_confirm_desc")}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setAsking(false)}>
                {t("cancel")}
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={confirm}
                className="bg-[#DC3173] text-white hover:bg-[#c02a64]"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("pcc_confirm_yes")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
