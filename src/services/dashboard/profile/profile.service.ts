"use server";

import { serverCachedGet, serverFetch, serverRequest } from "@/lib/serverFetch";
import { NO_MIN_DISCOUNT, TMinDiscountRule } from "@/src/utils/minDiscount";
import { CACHE_SECONDS, CACHE_TAGS } from "@/src/consts/cache.const";
import { cache } from "react";
import { TVendor } from "@/src/types/vendor.type";
import { catchAsync } from "@/src/utils/catchAsync";
import { getDecodedToken } from "@/src/utils/getDecodedToken";

/**
 * The signed-in account's own record.
 *
 * `/profile` answers **403** for a `SUB_VENDOR` — "Access denied. You do not
 * have permission to view this section." — so every branch account used to run
 * the whole dashboard on `{}`: no role, no `businessTypeSlug`, nothing. That is
 * not visible as an error anywhere; it just makes each feature that reads the
 * vendor quietly behave as though it were a fresh main vendor. The Branch
 * Management menu showing to branches was one symptom of it.
 *
 * `/vendors/{userId}` is not restricted and returns the same shape — including
 * `role`, `parentVendorId` and `businessDetails` — so it is the fallback.
 * Verified 26 Sep 2026 against `SV-BJQPVEMB`.
 *
 * Cached two ways:
 * - **Per request**, with React `cache()`. The dashboard layout and the page
 *   under it both ask for the vendor, and without it each request made two to
 *   four of these calls.
 * - **Across requests** for `CACHE_SECONDS.profile`, per session and language
 *   (`serverCachedGet`; see `cache.const.ts`). Pages that need the vendor before
 *   their own data, such as all-items, otherwise wait one extra round trip on
 *   every navigation.
 * It is wrapped rather than exported directly, because a `"use server"` file
 * may only export plain async functions.
 *
 * Update 15 Dec 2026: `/profile` serves branches again, so everyone asks it
 * first; the 403 above no longer happens.
 */
const PROFILE_CACHE = { revalidate: CACHE_SECONDS.profile, tags: [CACHE_TAGS.profile] };

const loadProfile = cache(async () => {
  const decoded = await getDecodedToken();

  // Branches too since Dec 2026: `/profile` answers 200 for SUB_VENDOR again
  // (checked 15 Dec 2026 with SV-53OR1HUY) and is the only place with
  // `isMinProductDiscountEnabled`. `/vendors/{userId}` stays as the fallback.
  const result = await catchAsync<TVendor>(async () => {
    return await serverCachedGet("/profile", PROFILE_CACHE);
  });

  if (result?.success) return result.data;

  if (!decoded?.userId) return {};

  const fallback = await catchAsync<TVendor>(async () => {
    return await serverCachedGet(`/vendors/${decoded.userId}`, PROFILE_CACHE);
  });

  if (fallback?.success) return fallback.data;

  return {};
});

export const getProfileData = async () => loadProfile();


export const getVendorDetails = async (userId: string) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.get(`/vendors/${userId}`);

    return await response.json();
  });

  return result;
};

/**
 * The minimum-discount rule, read fresh (no cache) each time a product form
 * opens, because the admin can switch it at any moment (guide §3.5:
 * "refresh the profile when the product form opens"). A failure means
 * "no client check": the server still enforces it.
 *
 * Postman: Deligo Server (Panel-Wise) > 02. Vendor & Sub-Vendor Panel >
 * 01. Onboarding & Account Setup > 3. Get My Profile
 */
export const getMinDiscountRuleReq = async (): Promise<TMinDiscountRule> => {
  const result = await catchAsync<TVendor>(async () => await serverRequest.get("/profile"));
  if (!result?.success || !result.data) return NO_MIN_DISCOUNT;
  return {
    enabled: result.data.isMinProductDiscountEnabled === true,
    min: Number(result.data.agreedTerms?.minProductDiscount) || 0,
  };
};
