import { clearTokens, readTokens, saveTokens } from "./token-storage";

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public details: { path: string; message: string }[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface Session<TUser = Record<string, unknown>> {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: TUser;
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: Method;
  body?: unknown;
  auth?: boolean;
}

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

export async function loadStoredAccessToken(): Promise<boolean> {
  const tokens = await readTokens();
  accessToken = tokens?.accessToken ?? null;
  return tokens !== null;
}

export async function startSession(session: Pick<Session, "accessToken" | "refreshToken">): Promise<void> {
  accessToken = session.accessToken;
  await saveTokens({ accessToken: session.accessToken, refreshToken: session.refreshToken });
}

export async function endSession(): Promise<void> {
  accessToken = null;
  await clearTokens();
}

async function send(path: string, { method = "GET", body, auth = true }: RequestOptions) {
  if (!API_URL) throw new ApiError("CONFIG_ERROR", "The app is missing its server address.", 0);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => null);
    return { status: response.status, json };
  } catch {
    throw new ApiError("NETWORK_ERROR", "Can't reach the server. Check your internet connection and try again.", 0);
  } finally {
    clearTimeout(timer);
  }
}

async function refreshSession(): Promise<boolean> {
  const tokens = await readTokens();
  if (!tokens) return false;
  try {
    const { status, json } = await send("/auth/refresh", {
      method: "POST",
      body: { refreshToken: tokens.refreshToken },
      auth: false,
    });
    if (status !== 200 || !json?.success) {
      await endSession();
      return false;
    }
    await startSession(json.data as Session);
    return true;
  } catch {
    // Network problem: keep the tokens so the student is not signed out by bad signal.
    return false;
  }
}

function refreshOnce(): Promise<boolean> {
  if (!refreshing) {
    refreshing = refreshSession().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let result = await send(path, options);

  const expired = result.status === 401 && result.json?.error?.code === "TOKEN_EXPIRED";
  if (expired && options.auth !== false) {
    const refreshed = await refreshOnce();
    if (refreshed) {
      result = await send(path, options);
    } else if (!(await readTokens())) {
      onSessionExpired?.();
    }
  }

  if (result.json?.success) return result.json.data as T;

  const error = result.json?.error;
  throw new ApiError(
    error?.code ?? "UNKNOWN_ERROR",
    error?.message ?? "Something went wrong. Please try again.",
    result.status,
    error?.details ?? [],
  );
}
