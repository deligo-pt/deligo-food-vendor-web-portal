"use server";

import { serverRequest } from "@/lib/serverFetch";
import { DEVICE_KEY } from "@/src/consts/device.const";
import { TResponse } from "@/src/types";
import { catchAsync } from "@/src/utils/catchAsync";
import { cookies } from "next/headers";
import {
  REFRESH_TOKEN_COOKIE,
  refreshTokenCookieOptions,
  refreshTokenFrom,
  roleOf,
  withoutRefreshToken,
} from "@/src/utils/refreshTokenCookie";

type TDeviceDetails = {
  deviceId: string;
  deviceType: string;
  deviceName: string;
  userAgent: string;
  /** Firebase Installation ID, the backend's push-device id. */
  fid?: string;
};

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1"

export const loginReq = async (data: {
  email: string;
  password: string;
  forceLogin?: boolean;
  deviceDetails: TDeviceDetails;
}) => {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();

  // The refresh token arrives as the backend's httpOnly cookie now, not in
  // the body (security update, 17 Nov 2026): keep it here, server-side, as
  // the panel's own httpOnly cookie — only for the roles the panel signs in.
  if (result?.success) {
    const role = roleOf(result?.data?.accessToken);
    const refreshToken = refreshTokenFrom(response, result);
    if (refreshToken && (role === "VENDOR" || role === "SUB_VENDOR")) {
      (await cookies()).set(REFRESH_TOKEN_COOKIE, refreshToken, refreshTokenCookieOptions(refreshToken));
    }
  }

  return withoutRefreshToken(result);
};

export const resendOtpReq = async (data: { email: string; role: string }) => {
  return catchAsync<null>(async () => {
    const response = await fetch(`${BASE_URL}/auth/resend-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result?.message || "Resend otp failed!");
    }
    return result as TResponse<null>;
  });
};

/**
 * `keepSession`: this verification signs the vendor in (become-vendor), so
 * its refresh token is kept as the panel's cookie. Off for a branch's
 * verification — that token is the branch's, and keeping it would replace
 * the signed-in vendor's own session.
 */
export const verifyOtpReq = async (
  data: {
    email: string;
    otp: string;
    role: string;
    deviceDetails?: TDeviceDetails;
  },
  options: { keepSession?: boolean } = {},
) => {
  return catchAsync<{ accessToken: string }>(async () => {
    const response = await fetch(`${BASE_URL}/auth/verify-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result?.message || "Verify otp failed!");
    }

    if (options.keepSession) {
      const refreshToken = refreshTokenFrom(response, result);
      if (refreshToken) {
        (await cookies()).set(REFRESH_TOKEN_COOKIE, refreshToken, refreshTokenCookieOptions(refreshToken));
      }
    }

    return withoutRefreshToken(result);
  });
};

// export const logoutReq = async () => {
//   const deviceId = (await cookies()).get(DEVICE_KEY)?.value || "";
//   // const deviceId = "aksjdofiajsdoifa";
//   return catchAsync<null>(async () => {
//     const result = await serverRequest.post("/auth/logout", {
//       data: { deviceId },
//     });
//     console.log("logut service console", result);
//     return result;
//   });
// };

export const logoutReq = async () => {
  const cookieStore = await cookies();
  const deviceId = cookieStore.get(DEVICE_KEY)?.value || "";

  const cookieStr = cookieStore.toString();
  const accessToken = cookieStore.get("accessToken")?.value || "";

  // The refresh token cookie is httpOnly now, so the browser cannot remove
  // it: it goes here, whatever the backend answers.
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  cookieStore.delete("accessToken");

  return catchAsync<null>(async () => {
    const response = await fetch(`${BASE_URL}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken && { authorization: `Bearer ${accessToken}` }),
        ...(cookieStr && { cookie: cookieStr }),
      },
      body: JSON.stringify({
        deviceId
      }
      ),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result?.message || "Logout failed!");
    }

    return result;
  });
};

/**
 * Signs the browser out of the panel: both session cookies, removed on the
 * server (the refresh token's is httpOnly, out of page script's reach).
 */
export const clearSessionReq = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  cookieStore.delete("accessToken");
};

export const updateFcmTockenReq = async (data: {
  token?: string;
  deviceId: string;
  /** Firebase Installation ID. `token` (legacy FCM token) is still sent for web push. */
  fid?: string;
}) => {
  return catchAsync<{ accessToken: string; refreshToken: string }>(async () => {
    return await serverRequest.post("/auth/update-fcm-token", {
      data,
    });
  });
};
