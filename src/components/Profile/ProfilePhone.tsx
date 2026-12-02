"use client";

/**
 * Profile → Phone / Mobile (2 Dec 2026, replaces the SMS-code flow).
 *
 * Vendors don't verify their number: they type a new one (PT mobile or
 * landline) and save it with `PATCH /vendors/:userId`, like any profile field.
 *
 * An approved store's profile is locked (`isUpdateLocked`). While it is, and
 * no admin grant covers `contactNumber`, the API refuses the change
 * (`VENDOR_UPDATE_LOCKED_CONTACT_SUPPORT` / `CORRECTION_FIELD_OUTSIDE_GRANT`),
 * so the dialog says so up front and points to support. If the API refuses
 * anyway, the same message replaces the form.
 */

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Lock, PencilLine, PhoneIcon } from "lucide-react";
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
import { updateVendorReq } from "@/src/services/becomeVendor/become-vendor";
import type { TVendor } from "@/src/types/vendor.type";
import { formatPtPhone, isAllowedVendorPhone, normalizePtPhone, ptNationalDigits } from "@/src/utils/ptPhone";

const SUPPORT_HREF = "/vendor/contact-support";

type TApiResult = {
  success: boolean;
  message?: string;
  data?: { errorKey?: string; errorSources?: { path?: string; message?: string }[] } | null;
};

/** Locked, and no admin grant open for the number. */
export function isPhoneLocked(profile: Pick<TVendor, "isUpdateLocked" | "correctionRequest">): boolean {
  if (!profile.isUpdateLocked) return false;
  const grant = profile.correctionRequest;
  return !(grant?.status === "PENDING" && grant.fields?.includes("contactNumber"));
}

const isLockError = (key: string) => /UPDATE_LOCKED|OUTSIDE_GRANT/.test(key);

export default function ProfilePhone({
  userId,
  number,
  locked,
}: {
  userId: string;
  number?: string;
  locked: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    // Laid out like the other profile rows: icon, grey label, value. The
    // action sits at the top right as a text link, like "Edit Hours".
    <div className="flex items-start gap-3 py-2" data-testid="profile-phone">
      <div className="mt-0.5 h-5 w-5 shrink-0 text-[#DC3173]">
        <PhoneIcon className="h-full w-full" />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="text-sm text-gray-500">{t("phone_mobile")}</p>
        {number ? (
          <a href={`tel:${normalizePtPhone(number)}`} className="text-base font-medium text-gray-900 hover:text-[#DC3173]">
            {formatPtPhone(number)}
          </a>
        ) : (
          <span className="text-base font-medium text-gray-900">—</span>
        )}
        <div className="mt-2 flex items-center gap-4 sm:absolute sm:right-0 sm:top-0 sm:mt-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#DC3173] hover:underline"
          >
            <PencilLine className="h-3.5 w-3.5" />
            {t(number ? "phone_change" : "phone_add")}
          </button>
        </div>
      </div>

      {open && (
        <PhoneChangeDialog
          onClose={() => setOpen(false)}
          userId={userId}
          currentNumber={number}
          locked={locked}
        />
      )}
    </div>
  );
}

function PhoneChangeDialog({
  onClose,
  userId,
  currentNumber,
  locked,
}: {
  onClose: () => void;
  userId: string;
  currentNumber?: string;
  locked: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const inputId = useId();

  const [digits, setDigits] = useState(() => ptNationalDigits(currentNumber));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Starts as the profile says; turns on if the API answers with a lock.
  const [isLocked, setIsLocked] = useState(locked);

  const full = normalizePtPhone(digits);
  const valid = isAllowedVendorPhone(full);
  const sameAsNow = Boolean(currentNumber) && normalizePtPhone(currentNumber) === full;
  const canSave = valid && !sameAsNow && !busy;

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    setError("");
    const result = (await updateVendorReq(userId, { contactNumber: full })) as TApiResult;
    setBusy(false);
    if (!result?.success) {
      const key = result?.data?.errorKey ?? "";
      if (isLockError(key)) setIsLocked(true);
      else if (key.endsWith("CONTACT_NUMBER_ALREADY_IN_USE")) setError(t("phone_err_in_use"));
      else if (key.endsWith("CONTACT_NUMBER_UPDATE_IN_PROGRESS")) setError(t("phone_err_in_progress"));
      else setError(result?.data?.errorSources?.[0]?.message || result?.message || t("phone_err_generic"));
      return;
    }
    toast.success(t("phone_saved"));
    onClose();
    router.refresh();
  };

  const note = (() => {
    if (digits.length === 9 && !valid) return { tone: "text-red-600", text: t("phone_invalid_pt") };
    if (digits && sameAsNow) return { tone: "text-gray-500", text: t("phone_same_number") };
    return null;
  })();

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("phone_change_title")}</DialogTitle>
          {!isLocked && <DialogDescription>{t("phone_change_desc")}</DialogDescription>}
        </DialogHeader>

        {isLocked ? (
          <div
            data-testid="phone-locked"
            className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{t("phone_locked")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
              {t("phone_new_number")}
            </label>
            <div className="flex items-stretch overflow-hidden rounded-lg border border-gray-300 focus-within:border-[#DC3173] focus-within:ring-2 focus-within:ring-[#DC3173]/30">
              <span className="flex items-center border-r border-gray-300 bg-gray-50 px-3 text-sm font-medium text-gray-600">+351</span>
              <input
                id={inputId}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="912 345 678"
                value={digits}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  const national =
                    raw.length > 9 && raw.startsWith("00351") ? raw.slice(5)
                      : raw.length > 9 && raw.startsWith("351") ? raw.slice(3)
                        : raw;
                  setDigits(national.slice(0, 9));
                  setError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && save()}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none"
              />
            </div>
            <p className="text-xs text-gray-500">{t("phone_pt_hint")}</p>
            {note && (
              <p data-testid="phone-number-note" className={`text-xs ${note.tone}`}>
                {note.text}
              </p>
            )}
            {error && (
              <p role="alert" data-testid="phone-error" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          {isLocked ? (
            <Link
              href={SUPPORT_HREF}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[#DC3173] px-4 text-sm font-medium text-white hover:bg-[#c02a64]"
            >
              {t("phone_contact_support")}
            </Link>
          ) : (
            <Button type="button" disabled={!canSave} onClick={save} className="bg-[#DC3173] text-white hover:bg-[#c02a64]">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("phone_save")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
