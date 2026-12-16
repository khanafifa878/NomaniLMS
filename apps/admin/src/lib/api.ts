const API_BASE = "/api/v1";

export type UserRole = "STUDENT" | "TEACHER" | "ADMIN";

export interface AuthUser {
  id: string;
  role: UserRole;
  status: string;
  mustChangePassword: boolean;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
}

export interface SessionPayload {
  user: AuthUser;
  accessToken: string;
  expiresIn: number;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface Envelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string; details?: ApiErrorDetail[] };
}

// The access token is kept in memory only. The refresh token lives in an httpOnly cookie.
let accessToken: string | null = null;
let sessionLostHandler: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setSessionLostHandler(handler: (() => void) | null): void {
  sessionLostHandler = handler;
}

function loseSession(): void {
  accessToken = null;
  sessionLostHandler?.();
}

async function parseResponse<T>(response: Response): Promise<T> {
  let payload: Envelope<T> | null = null;
  try {
    payload = (await response.json()) as Envelope<T>;
  } catch {
    payload = null;
  }

  if (response.ok && payload?.success) {
    return payload.data as T;
  }

  throw new ApiError(
    response.status,
    payload?.error?.code ?? "UNKNOWN_ERROR",
    payload?.error?.message ??
      (response.status >= 500
        ? "The server is not responding. Please try again shortly."
        : "Something went wrong. Please try again."),
    payload?.error?.details,
  );
}

function send(path: string, method: string, body: unknown, withAuth: boolean): Promise<Response> {
  const headers: Record<string, string> = { "X-Client-Type": "web" };
  if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (withAuth && accessToken) headers.Authorization = `Bearer ${accessToken}`;

  return fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    credentials: "same-origin",
  });
}

// Refresh tokens rotate, so two refreshes at once would look like token theft to the server.
// Every caller therefore shares a single in-flight request.
let refreshInFlight: Promise<SessionPayload> | null = null;

export function refreshSession(): Promise<SessionPayload> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const session = await parseResponse<SessionPayload>(
          await send("/auth/refresh", "POST", {}, false),
        );
        accessToken = session.accessToken;
        return session;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  try {
    return await parseResponse<T>(await send(path, method, body, true));
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || accessToken === null) {
      throw error;
    }
    if (error.code !== "TOKEN_EXPIRED") {
      // Not an expiry (for example the account was suspended): this session is no longer usable.
      loseSession();
      throw error;
    }
  }

  // The access token expired: renew it once, then retry the original request.
  try {
    await refreshSession();
  } catch {
    loseSession();
    throw new ApiError(401, "SESSION_EXPIRED", "Your session has expired. Please sign in again.");
  }
  return parseResponse<T>(await send(path, method, body, true));
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown = {}) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown = {}) => request<T>("PATCH", path, body),
  upload: <T>(path: string, form: FormData) => request<T>("POST", path, form),
  delete: <T>(path: string) => request<T>("DELETE", path),
  put: <T>(path: string, body: unknown = {}) => request<T>("PUT", path, body),
};
