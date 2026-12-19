import Constants from "expo-constants";

const LAN_ADDRESS = /^(\d{1,3}\.){3}\d{1,3}$/;

// While developing, the API runs on the same computer that serves the app to Expo Go.
// Its address is taken from the address Expo Go used to load the app, so it keeps working
// when the router gives the computer a new number. A release build uses EXPO_PUBLIC_API_URL.
function resolveApiUrl(): string {
  if (__DEV__) {
    const host = Constants.expoConfig?.hostUri?.split(":")[0];
    if (host && (LAN_ADDRESS.test(host) || host === "localhost")) return `http://${host}:4000/api/v1`;
  }
  return process.env.EXPO_PUBLIC_API_URL ?? "";
}

export const API_URL = resolveApiUrl();

// "http://192.168.0.134:4000/api/v1" -> "http://192.168.0.134:4000"
export const API_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "");

// Images from the admin are either full https links or paths on our own server.
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return API_ORIGIN ? `${API_ORIGIN}${path}` : null;
}
