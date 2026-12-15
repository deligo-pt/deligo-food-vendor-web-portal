/* eslint-disable @typescript-eslint/no-explicit-any */
import { isStoreLockError } from "@/src/utils/agreementErrors";
import { messaging } from "@/src/config/firebase";
import { updateFcmTockenReq } from "@/src/services/auth/auth";
import { getDeviceInfo } from "@/src/utils/getDeviceInfo";
import { getFid } from "@/src/utils/fid";
import { getToken } from "firebase/messaging";
import { cleanupFirebaseDatabases } from "./firebaseDBCleanup";

let isCleaning = false;

export async function getFcmToken(): Promise<string | null> {
  if (!messaging || !("serviceWorker" in navigator)) return null;

  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("Notification permission not granted");
      return null;
    }

    // Add timeout to prevent infinite hang
    const tokenPromise = getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!,
    });

    const token = await Promise.race([
      tokenPromise,
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("getToken timeout")), 6000)
      )
    ]);

    return token || null;
  } catch (error: any) {
    console.warn("FCM getToken failed:", error);

    const isVersionError = error.name === "VersionError" ||
      error.message?.toLowerCase().includes("version");

    if (isVersionError && !isCleaning) {
      isCleaning = true;
      console.warn("[FCM] Version conflict detected. Running cleanup...");

      try {
        await cleanupFirebaseDatabases();
        await new Promise((r) => setTimeout(r, 1500)); // longer delay

        // Retry with timeout
        const retryToken = await Promise.race([
          getToken(messaging, { vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY! }),
          new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Retry timeout")), 8000))
        ]);

        console.log("[FCM] Recovery successful");
        isCleaning = false;
        return retryToken || null;
      } catch (retryErr) {
        console.error("[FCM] Cleanup + retry failed:", retryErr);
      } finally {
        isCleaning = false;
      }
    }

    return null;
  }
}

// export async function getFcmToken(): Promise<string | null> {
//   if (!messaging) return null;
//   if (!("serviceWorker" in navigator)) return null;

//   const permission = await Notification.requestPermission();
//   if (permission !== "granted") return null;

//   // const registration = await navigator.serviceWorker.ready;

//   return await getToken(messaging, {
//     vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!,
//     // serviceWorkerRegistration: registration,
//   });
// }

// What was last synced, as "fcmToken|fid". A new key (not the old token-only one) so
// browsers that synced before FID support send their FID once.
const SYNC_KEY = "deligo-vendor-push-sync";

export async function updateFcmToken(token: string | null, fid: string | null): Promise<boolean> {
  try {
    const deviceInfo = await getDeviceInfo();

    // FID is the backend's device id; the legacy FCM token is still needed to deliver web push.
    const result = await updateFcmTockenReq({
      deviceId: deviceInfo.deviceId,
      ...(fid && { fid }),
      ...(token && { token }),
    });

    if (result.success) {
      console.log("FCM token updated successfully!");
      return true;
    }

    // While the store is locked the backend refuses this too (seen 15 Dec 2026,
    // although the guide lists Firebase-token updates as open). Not an error:
    // the sync is retried on the next visit, after signing.
    if (isStoreLockError(result)) {
      console.warn("Push token not saved yet: the agreement must be signed first.");
      return false;
    }

    console.error("Failed to update FCM token:", result);
    return false;
  } catch (err) {
    console.error("updateFcmToken failed:", err);
    return false;
  }
}

export async function getAndSaveFcmToken(accessToken: string): Promise<void> {
  try {
    if (!accessToken) {
      console.warn("No access token provided, skipping FCM token update");
      return;
    }

    const [token, fid] = await Promise.all([getFcmToken(), getFid()]);
    if (!token && !fid) return;

    const current = `${token ?? ""}|${fid ?? ""}`;

    // Only hit the update API if the token or FID is new. Remember it only once the
    // backend has it, so a failed sync is retried on the next visit.
    if (current !== localStorage.getItem(SYNC_KEY)) {
      if (await updateFcmToken(token, fid)) {
        localStorage.setItem(SYNC_KEY, current);
        localStorage.removeItem("deligo-vendor-fcm-token");
      }
    }
  } catch (fcmError) {
    console.error("Failed to update FCM token:", fcmError);
  }
}
