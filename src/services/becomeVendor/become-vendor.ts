"use server";

import { TSignAgreementPayload } from "@/src/types/vendor-rank.type";
import { serverFetch, serverRequest } from "@/lib/serverFetch";
import { TVendor } from "@/src/types/vendor.type";
import { catchAsync } from "@/src/utils/catchAsync";
import { TVendorAgreementForm } from "@/src/validations/become-vendor/agreement.validation";
import { CACHE_TAGS } from "@/src/consts/cache.const";
import { revalidatePath, revalidateTag, updateTag } from "next/cache";

// `referralCode` is optional and only sent when filled (guide §3.5); the
// server matches it case-insensitively and answers 404 INVALID_REFERRAL_CODE
// for an unknown code or another account type's code.
export const registerVendorReq = async (data: Partial<TVendor> & { referralCode?: string }) => {
  return catchAsync<TVendor>(async () => {
    return await serverRequest.post("/auth/register", {
      data,
    });
  });
};

// These change the vendor's own record, which the dashboard caches
// (`getProfileData`), so each expires that cache on success.
export const updateVendorReq = async (id: string, data: Partial<TVendor>) => {
  const result = await catchAsync<null>(async () => {
    return await serverRequest.patch(`/vendors/${id}`, {
      data,
    });
  });
  if (result.success) updateTag(CACHE_TAGS.profile);
  return result;
};

export const submitForApprovalReq = async (id: string) => {
  const result = await catchAsync<null>(async () => {
    return await serverRequest.patch(`/auth/${id}/submitForApproval`);
  });
  if (result.success) updateTag(CACHE_TAGS.profile);
  return result;
};


// ---> agreement related apis
// create agreement
export const createAgreement = async (id: string, data: Partial<TVendorAgreementForm>) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.post(`/agreements/party/${id}`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("agreements", {});
    revalidatePath("/become-vendor/agreement-sign");
  };


  return result;
};


// sign agreement
// Postman: 02. Vendor & Sub-Vendor Panel > 01. Onboarding & Account Setup > 9. Sign Agreement
export const signAgreement = async (id: string, data: TSignAgreementPayload) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.post(`/agreements/${id}/sign`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    // `updateTag`, not `revalidateTag`: the latter may still serve the old
    // agreement once, and the topbar asks again right after a signature.
    updateTag("agreements");
    updateTag(CACHE_TAGS.profile);
    revalidatePath("/become-vendor/agreement-sign");
  };

  return result;

};


// get single agreement
export const getSingleAgreement = async (id: string) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.get(`/agreements/${id}`, {
      next: {
        tags: ["agreements"]
      }
    });

    return await response.json();
  });

  return result;
};

// get vendor agreement history
export const getAgreementHistory = async (vendorId: string, query?: string) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.get(`/agreements/party/${vendorId}${query ? `?${query}` : ""}`, {
      next: {
        tags: ["agreements"]
      }
    });

    return await response.json();
  });

  return result;
};

// get vendor current agreement
export const getCurrentAgreementVersion = async () => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.get(`/agreements/current`, {
      next: {
        tags: ["agreements"]
      }
    });

    return await response.json();
  });

  return result;
};

/**
 * The vendor finished the changes the admin allowed: closes the open
 * correction request and locks the profile again. No body.
 * Postman: Deligo Server > Corrections Request > 5. Confirm Corrections >
 * Vendor - Confirm corrections (re-locks profile)
 */
export const confirmCorrectionsReq = async (id: string) => {
  const result = await catchAsync<null>(async () => {
    return await serverRequest.patch(`/auth/${id}/confirm-corrections`);
  });
  if (result.success) updateTag(CACHE_TAGS.profile);
  return result;
};
