import { DEVICE_KEY } from "@/src/consts/device.const";
import Cookies from "js-cookie";
import { UAParser } from "ua-parser-js";
import { v4 as uuidv4 } from "uuid";
import { getFcmToken } from "./fcmToken";
import { getFid } from "./fid";

export const getDeviceInfo = async () => {
  const parser = new UAParser();
  const result = parser.getResult();
  // Firebase Installation ID is the backend's push-device id; the legacy FCM token is still sent.
  const [token, fid] = await Promise.all([getFcmToken(), getFid()]);

  let deviceId = Cookies.get(DEVICE_KEY);
  if (!deviceId) {
    deviceId = uuidv4();
    Cookies.set(DEVICE_KEY, deviceId);
  }

  return {
    deviceId,
    deviceType: "browser",
    deviceName: `${result.browser.name} ${result.browser.version}`,
    fcmToken: token ? token : "",
    ...(fid && { fid }),
    isLoggedIn: true,
    userAgent: navigator.userAgent,
  };
};
