"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { STORE_LOCK_COOKIE, STORE_LOCK_KEYS, TStoreLockKey } from "@/src/consts/agreement.const";
import { useTranslation } from "@/src/hooks/use-translation";
import { FileSignature, Store } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

function readLock(): TStoreLockKey | null {
  const hit = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${STORE_LOCK_COOKIE}=`));
  const value = hit ? decodeURIComponent(hit.split("=")[1] ?? "") : "";
  return (STORE_LOCK_KEYS as readonly string[]).includes(value) ? (value as TStoreLockKey) : null;
}

function clearLock() {
  document.cookie = `${STORE_LOCK_COOKIE}=; Max-Age=0; path=/`;
}

/**
 * Explains a "store locked" 403 wherever it happened (guide §3.6). The server
 * helpers leave a cookie when an order or write call answers
 * `AGREEMENT_RESIGN_REQUIRED` / `BRANCH_PARENT_AGREEMENT_REQUIRED`; this reads
 * it (a server action's cookies reach the browser with its response) and
 * shows one dialog instead of only the raw toast of the action.
 */
export default function StoreLockNotice() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const [lock, setLock] = useState<TStoreLockKey | null>(null);

  const check = useCallback(() => {
    const found = readLock();
    if (!found) return;
    clearLock();
    // Already on the agreement screen: nothing to explain.
    if (found === "AGREEMENT_RESIGN_REQUIRED" && pathname.startsWith("/vendor/agreement")) return;
    setLock(found);
  }, [pathname]);

  useEffect(() => {
    // First look right after mount, then every 1.5 s and on focus.
    const first = window.setTimeout(check, 0);
    const timer = window.setInterval(check, 1500);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [check]);

  const isBranch = lock === "BRANCH_PARENT_AGREEMENT_REQUIRED";
  const Icon = isBranch ? Store : FileSignature;

  return (
    <Dialog open={!!lock} onOpenChange={(open) => !open && setLock(null)}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl"
      >
        <div className="h-1.5 bg-linear-to-r from-[#DC3173] to-[#FF6CAB]" />
        <div className="flex flex-col items-center px-6 pt-7 pb-6 text-center sm:px-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DC3173]/10 ring-8 ring-[#DC3173]/5">
            <Icon className="h-7 w-7 text-[#DC3173]" />
          </div>
          <DialogTitle className="mt-5 text-lg font-bold text-slate-900">
            {isBranch ? t("lock_branch_title") : t("lock_resign_title")}
          </DialogTitle>
          <DialogDescription className="mt-2 text-sm leading-relaxed text-slate-600">
            {isBranch ? t("agr_err_branch_parent_required") : t("agr_err_resign_required")}
          </DialogDescription>
        </div>
        <DialogFooter className="flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-center sm:gap-3 sm:px-8">
          {isBranch ? (
            <Button
              onClick={() => setLock(null)}
              className="h-11 w-full bg-[#DC3173] font-semibold text-white hover:bg-[#c22b65] sm:w-auto sm:min-w-32"
            >
              {t("lock_ok")}
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setLock(null)}
                className="h-11 w-full border-slate-200 font-semibold text-slate-700 hover:bg-white sm:w-auto sm:min-w-28"
              >
                {t("lock_later")}
              </Button>
              <Button
                onClick={() => {
                  setLock(null);
                  router.push("/vendor/agreement");
                  router.refresh();
                }}
                className="h-11 w-full bg-[#DC3173] font-semibold text-white shadow-md shadow-[#DC3173]/25 hover:bg-[#c22b65] sm:w-auto sm:min-w-40"
              >
                {t("lock_open_agreement")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
