"use client";

/**
 * Profile → Phone / Mobile (plan.md Phase 3, 29 Nov 2026).
 *
 * Shows the number with its status and lets the vendor change it by SMS code:
 * - **Verified**: confirmed by SMS code (mobile) or by an admin (landline).
 * - **Not verified**, mobile: "Verify now" sends a code to it.
 * - **Pending admin verification**, landline: landlines can't get SMS codes,
 *   so Deligo calls the number and an admin verifies it.
 *
 * An approved vendor may not save a new number directly (the API answers
 * CORRECTION_FIELD_OUTSIDE_GRANT), only through the code, so a new number has
 * to be a mobile. Typing a landline turns Send code off and points to support.
 */

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BadgeCheck, Clock, Info, Loader2, PencilLine, PhoneIcon, ShieldAlert } from "lucide-react";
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
import { confirmPhoneChangeReq, sendPhoneOtpReq } from "@/src/services/dashboard/profile/profile.service";
import {
  formatPtPhone,
  isAllowedVendorPhone,
  isPtLandline,
  isPtMobile,
  normalizePtPhone,
  phoneKind,
} from "@/src/utils/ptPhone";

const RESEND_SECONDS = 60;

type TApiResult = {
  success: boolean;
  message?: string;
  data?: { errorKey?: string; errorSources?: { path?: string; message?: string }[] } | null;
};

/** A plain sentence for a failed call: known keys first, then the API's own words. */
function errorText(result: TApiResult, t: (key: string) => string): string {
  const key = result?.data?.errorKey ?? "";
  if (key.endsWith("CONTACT_NUMBER_ALREADY_IN_USE")) return t("phone_err_in_use");
  if (key.endsWith("CONTACT_NUMBER_UPDATE_IN_PROGRESS")) return t("phone_err_in_progress");
  if (key.startsWith("OTP_")) return t("phone_err_code");
  return result?.data?.errorSources?.[0]?.message || result?.message || t("phone_err_generic");
}

export function PhoneStatusBadge({ number, verified }: { number?: string; verified?: boolean }) {
  const { t } = useTranslation();
  if (!number) return null;
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-200">
        <BadgeCheck className="h-3.5 w-3.5" />
        {t("phone_verified")}
      </span>
    );
  }
  const landline = isPtLandline(number);
  return (
    <span
      title={landline ? t("phone_pending_admin_info") : undefined}
      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200"
    >
      {landline ? <Clock className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
      {t(landline ? "phone_pending_admin" : "phone_not_verified")}
    </span>
  );
}

export default function ProfilePhone({ number, verified }: { number?: string; verified?: boolean }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"change" | "verify" | null>(null);
  const kind = phoneKind(number);
  const landlinePending = !verified && kind === "LANDLINE";

  return (
    // Laid out like the other profile rows: icon, grey label, value. The
    // actions sit at the top right as text links, like "Edit Hours".
    <div className="flex items-start gap-3 py-2" data-testid="profile-phone">
      <div className="mt-0.5 h-5 w-5 shrink-0 text-[#DC3173]">
        <PhoneIcon className="h-full w-full" />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="text-sm text-gray-500">{t("phone_mobile")}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {number ? (
            <a href={`tel:${normalizePtPhone(number)}`} className="text-base font-medium text-gray-900 hover:text-[#DC3173]">
              {formatPtPhone(number)}
            </a>
          ) : (
            <span className="text-base font-medium text-gray-900">—</span>
          )}
          <PhoneStatusBadge number={number} verified={verified} />
        </div>
        {/* Top right like "Edit Hours"; under the number on phones. */}
        <div className="mt-2 flex items-center gap-4 sm:absolute sm:right-0 sm:top-0 sm:mt-0">
          {number && !verified && kind === "MOBILE" && (
            <button
              type="button"
              onClick={() => setMode("verify")}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#DC3173] hover:underline"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              {t("phone_verify_now")}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode("change")}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#DC3173] hover:underline"
          >
            <PencilLine className="h-3.5 w-3.5" />
            {t(number ? "phone_change" : "phone_add")}
          </button>
        </div>
        {landlinePending && (
          <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t("phone_pending_admin_info")}
          </p>
        )}
      </div>

      {mode && (
        <PhoneOtpDialog
          key={mode}
          open
          onOpenChange={(open) => !open && setMode(null)}
          currentNumber={number}
          // "Verify now" sends the code to the number already saved.
          presetNumber={mode === "verify" ? number : undefined}
        />
      )}
    </div>
  );
}

function PhoneOtpDialog({
  open,
  onOpenChange,
  currentNumber,
  presetNumber,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentNumber?: string;
  presetNumber?: string;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const inputId = useId();
  const codeRef = useRef<HTMLInputElement>(null);

  const verifyOnly = Boolean(presetNumber);
  const [digits, setDigits] = useState(() => (presetNumber ? normalizePtPhone(presetNumber).slice(4) : ""));
  const [step, setStep] = useState<"number" | "code">("number");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);

  const full = normalizePtPhone(digits);
  const landline = isPtLandline(full);
  const sameAsNow = !verifyOnly && Boolean(currentNumber) && normalizePtPhone(currentNumber) === full;
  const canSend = isPtMobile(full) && !sameAsNow && !busy && wait === 0;

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  const send = async () => {
    if (!isPtMobile(full)) return;
    setBusy(true);
    setError("");
    const result = (await sendPhoneOtpReq(full)) as TApiResult;
    setBusy(false);
    if (!result?.success) {
      setError(errorText(result, t));
      return;
    }
    setSentTo(full);
    setCode("");
    setStep("code");
    setWait(RESEND_SECONDS);
    toast.success(t("phone_code_sent").replace("{number}", formatPtPhone(full)));
  };

  const confirm = async () => {
    setBusy(true);
    setError("");
    const result = (await confirmPhoneChangeReq(code)) as TApiResult;
    setBusy(false);
    if (!result?.success) {
      setError(errorText(result, t));
      return;
    }
    toast.success(t("phone_saved"));
    onOpenChange(false);
    router.refresh();
  };

  // Number-step message: why Send code is off, or what went wrong.
  const numberNote = (() => {
    if (!digits) return null;
    if (landline) return { tone: "amber", text: t("phone_landline_blocked") };
    if (digits.length === 9 && !isAllowedVendorPhone(full)) return { tone: "red", text: t("phone_invalid_pt") };
    if (sameAsNow) return { tone: "gray", text: t("phone_same_number") };
    return null;
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t(verifyOnly ? "phone_verify_title" : "phone_change_title")}</DialogTitle>
          <DialogDescription>
            {step === "number"
              ? t(verifyOnly ? "phone_verify_desc" : "phone_change_desc")
              : t("phone_code_sent").replace("{number}", formatPtPhone(sentTo))}
          </DialogDescription>
        </DialogHeader>

        {step === "number" ? (
          <div className="space-y-2">
            <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
              {t(verifyOnly ? "phone_mobile" : "phone_new_number")}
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
                readOnly={verifyOnly}
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, "");
                  const national =
                    raw.length > 9 && raw.startsWith("00351") ? raw.slice(5)
                      : raw.length > 9 && raw.startsWith("351") ? raw.slice(3)
                        : raw;
                  setDigits(national.slice(0, 9));
                  setError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && canSend && send()}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none read-only:text-gray-600"
              />
            </div>
            {!verifyOnly && <p className="text-xs text-gray-500">{t("phone_change_mobile_only")}</p>}
            {numberNote && (
              <p
                data-testid="phone-number-note"
                className={
                  numberNote.tone === "amber"
                    ? "flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800"
                    : numberNote.tone === "red"
                      ? "text-xs text-red-600"
                      : "text-xs text-gray-500"
                }
              >
                {numberNote.tone === "amber" && <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                <span>
                  {numberNote.text}
                  {numberNote.tone === "amber" && (
                    <>
                      {" "}
                      <Link href="/vendor/contact-support" className="font-semibold underline">
                        {t("phone_contact_support")}
                      </Link>
                    </>
                  )}
                </span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <label htmlFor={`${inputId}-code`} className="text-sm font-medium text-gray-700">
              {t("phone_code_label")}
            </label>
            <input
              ref={codeRef}
              id={`${inputId}-code`}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && code.length >= 4 && !busy && confirm()}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-center text-lg tracking-[0.5em] outline-none focus:border-[#DC3173] focus:ring-2 focus:ring-[#DC3173]/30"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                disabled={wait > 0 || busy}
                onClick={send}
                className="font-medium text-[#DC3173] disabled:cursor-not-allowed disabled:text-gray-400"
              >
                {wait > 0 ? t("phone_resend_in").replace("{seconds}", String(wait)) : t("phone_resend")}
              </button>
              {!verifyOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setStep("number");
                    setError("");
                  }}
                  className="font-medium text-gray-500 hover:text-gray-700"
                >
                  {t("phone_use_other")}
                </button>
              )}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" data-testid="phone-error" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          {step === "number" ? (
            <Button type="button" disabled={!canSend} onClick={send} className="bg-[#DC3173] text-white hover:bg-[#c02a64]">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("phone_send_code")}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={code.length < 4 || busy}
              onClick={confirm}
              className="bg-[#DC3173] text-white hover:bg-[#c02a64]"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("phone_confirm")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
