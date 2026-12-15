/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, { AxiosError, AxiosRequestConfig } from "axios";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidateTag } from "next/cache";
import { STORE_LOCK_COOKIE, STORE_LOCK_KEYS } from "@/src/consts/agreement.const";
import { CACHE_TAGS } from "@/src/consts/cache.const";

const backendUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

/**
 * The one place that notices "store locked until the agreement is signed"
 * (403 `AGREEMENT_RESIGN_REQUIRED` / `BRANCH_PARENT_AGREEMENT_REQUIRED`,
 * guide §3.6). It leaves a short-lived cookie that `StoreLockNotice` turns
 * into a dialog, and drops the cached profile so the agreement gate sees the
 * new `onboardingStep`. Cookies can only be written from a Server Action or
 * Route Handler; during a page render the write is skipped (the gate covers
 * that case).
 */
/** Background calls the vendor did not ask for: never worth a dialog. */
const QUIET_LOCK_PATHS = ["/auth/update-fcm-token"];

async function noteStoreLock(status: number | undefined, body: any, url = "") {
  if (status !== 403) return;
  if (QUIET_LOCK_PATHS.some((path) => url.startsWith(path))) return;
  const key = body?.errorKey;
  if (!(STORE_LOCK_KEYS as readonly string[]).includes(key)) return;
  try {
    (await cookies()).set(STORE_LOCK_COOKIE, key, { path: "/", maxAge: 300, sameSite: "lax" });
    revalidateTag(CACHE_TAGS.profile, { expire: 0 });
  } catch {
    // Rendering a page: cookies are read-only there.
  }
}

const axiosInstance = axios.create({
  baseURL: backendUrl,
  withCredentials: true,
});


export const serverRequestHelper = async (
  url: string,
  options?: AxiosRequestConfig,
) => {
  const cookieStore = await cookies();
  const cookieStr = cookieStore.toString();
  const accessToken = cookieStore.get("accessToken")?.value || "";
  const activeLang = cookieStore.get("lang")?.value === "pt" ? "pt" : "en";

  try {
    const res = await axiosInstance({
      url,
      ...options,
      headers: {
        ...(options?.headers || {}),
        "Accept-Language": activeLang,
        ...(accessToken && {
          authorization: `Bearer ${accessToken}`,
        }),
        ...(cookieStr && {
          cookie: cookieStr,
        }),
      },
    });

    return res.data;

  } catch (error: any) {

    if (isRedirectError(error)) {
      throw error;
    }

    const err = error as AxiosError;

    const respData = err.response?.data as any;

    await noteStoreLock(err.response?.status, respData, url);

    if (respData?.err?.statusCode === 401 && respData?.message === 'You have been logged out from this device. Please log in again.') {
      console.log("Unauthorized! Redirecting to login...");

      redirect('/login?clearSession=true');
    }


    throw error;
  }
};

export const serverRequest = {
  get: (url: string, options: AxiosRequestConfig = {}) =>
    serverRequestHelper(url, { ...options, method: "GET" }),

  post: (url: string, options: AxiosRequestConfig = {}) =>
    serverRequestHelper(url, { ...options, method: "POST" }),

  patch: (url: string, options: AxiosRequestConfig = {}) =>
    serverRequestHelper(url, { ...options, method: "PATCH" }),

  delete: (url: string, options: AxiosRequestConfig = {}) =>
    serverRequestHelper(url, { ...options, method: "DELETE" }),
};


/**
 * A GET served from Next's fetch cache (see `src/consts/cache.const.ts`).
 *
 * Same auth, language and device-logout rule as `serverRequest`, but through
 * `fetch`, because axios calls can't be cached. It sends only `authorization`
 * and `Accept-Language`, without the cookie string, so the cache key changes
 * only when the session or language does. Returns the parsed body (non-2xx
 * included), or `null` when the body isn't JSON.
 */
export const serverCachedGet = async (
  url: string,
  { revalidate, tags }: { revalidate: number; tags: string[] },
) => {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("accessToken")?.value || "";
  const activeLang = cookieStore.get("lang")?.value === "pt" ? "pt" : "en";

  const res = await fetch(`${backendUrl}${url}`, {
    headers: {
      "Accept-Language": activeLang,
      ...(accessToken && { authorization: `Bearer ${accessToken}` }),
    },
    next: { revalidate, tags },
  });

  const body = await res.json().catch(() => null);

  await noteStoreLock(res.status, body, url);

  if (res.status === 401 && body?.message === 'You have been logged out from this device. Please log in again.') {
    console.log("Unauthorized! Redirecting to login...");
    redirect('/login?clearSession=true');
  }

  return body;
};


/**
 *  using fetch
 */

// CREATE HEADERS
async function createHeaders(
  lang: string,
  headers?: HeadersInit
) {

  const cookieStore = await cookies();

  const cookieStr = cookieStore.toString();

  const accessToken =
    cookieStore.get("accessToken")?.value || "";

  return {
    ...headers,
    "Accept-Language": lang,
    Authorization: accessToken
      ? `Bearer ${accessToken}`
      : "",

    ...(cookieStr && {
      cookie: cookieStr,
    }),
  };
}

// MAIN FETCH HELPER
async function serverFetchHelper(
  endPoint: string,
  options: RequestInit = {},
): Promise<Response> {
  let activeLang: string = "en";

  try {
    const targetUrlParams = new URLSearchParams(endPoint.split("?")[1]);
    if (targetUrlParams.has("lang")) {
      activeLang = targetUrlParams.get("lang") || "en";
    } else {
      const headersList = await headers();
      const referer = headersList.get("referer");

      if (referer) {
        const refererUrl = new URL(referer);
        const langQuery = refererUrl.searchParams.get("lang");
        if (langQuery === "en" || langQuery === "pt") {
          activeLang = langQuery;
        }
      }
    }
  } catch (e) {
    console.error("Failed to parse language query inside serverFetch, defaulting to 'en'", e);
  }

  try {
    const { headers, ...rest } = options;

    const response = await fetch(
      `${backendUrl}${endPoint}`,
      {
        ...rest,
        credentials: "include",
        headers: await createHeaders(activeLang, headers),
      }
    );

    if (response.status === 401) {
      console.log("Unauthorized! Redirecting to login...");
      redirect("/?clearSession=true");
    }

    if (response.status === 403) {
      await noteStoreLock(403, await response.clone().json().catch(() => null), endPoint);
    }

    return response;
  } catch (error) {
    if (isRedirectError(error)) {
      throw error;
    }

    console.error(
      "Server Fetch Helper Error:",
      error
    );

    throw error;
  }
}


export const serverFetch = {
  get: (endPoint: string, options: RequestInit = {}) =>
    serverFetchHelper(endPoint, { method: "GET", ...options }),

  post: (endPoint: string, options: RequestInit = {}) =>
    serverFetchHelper(endPoint, { method: "POST", ...options }),

  put: (endPoint: string, options: RequestInit = {}) =>
    serverFetchHelper(endPoint, { method: "PUT", ...options }),

  patch: (endPoint: string, options: RequestInit = {}) =>
    serverFetchHelper(endPoint, { method: "PATCH", ...options }),

  delete: (endPoint: string, options: RequestInit = {}) =>
    serverFetchHelper(endPoint, { method: "DELETE", ...options }),
};