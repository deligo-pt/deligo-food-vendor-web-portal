/**
 * Sent on `window` once an agreement is signed. The topbar's "Sign your
 * agreement" notice listens for it and checks
 * the agreement again: the topbar lives in the layout, so neither the page
 * change nor `router.refresh()` that follows a signature reloads it.
 */
export const AGREEMENT_SIGNED_EVENT = "deligo:agreement-signed";

/**
 * Set by the server request helpers (`lib/serverFetch.ts`) when the backend
 * answers 403 `AGREEMENT_RESIGN_REQUIRED` or `BRANCH_PARENT_AGREEMENT_REQUIRED`
 * (guide §3.6: "handle the 403 in one global interceptor"). Holds the errorKey;
 * readable by the browser, short-lived. `StoreLockNotice` shows it and clears it.
 */
export const STORE_LOCK_COOKIE = "deligo-store-lock";
export const STORE_LOCK_KEYS = ["AGREEMENT_RESIGN_REQUIRED", "BRANCH_PARENT_AGREEMENT_REQUIRED"] as const;
export type TStoreLockKey = (typeof STORE_LOCK_KEYS)[number];
