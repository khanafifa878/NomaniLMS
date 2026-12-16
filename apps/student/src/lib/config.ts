const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? "";

// "http://192.168.0.134:4000/api/v1" -> "http://192.168.0.134:4000"
export const API_ORIGIN = apiUrl.replace(/\/api\/v1\/?$/, "");

// Images from the admin are either full https links or paths on our own server.
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return API_ORIGIN ? `${API_ORIGIN}${path}` : null;
}
