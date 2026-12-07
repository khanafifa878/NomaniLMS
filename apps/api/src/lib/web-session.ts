import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env";

export const REFRESH_COOKIE_NAME = "nomani_rt";

const COOKIE_PATH = "/api/v1/auth";
const DAY_MS = 24 * 60 * 60 * 1000;

// Web clients identify themselves with this header. Browsers cannot add a custom header
// to a cross-site request without CORS approval, which protects the refresh route from CSRF.
export function isWebClient(req: Request): boolean {
  return req.get("x-client-type") === "web";
}

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    path: COOKIE_PATH,
  };
}

export function readRefreshCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const value = cookies?.[REFRESH_COOKIE_NAME];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions());
}

// Web clients get the refresh token in an httpOnly cookie, mobile apps get it in the JSON body.
export function sendSession<T extends { refreshToken: string }>(
  req: Request,
  res: Response,
  data: T,
  status = 200,
): void {
  if (isWebClient(req)) {
    const { refreshToken, ...rest } = data;
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      ...cookieOptions(),
      maxAge: env.REFRESH_TOKEN_TTL_DAYS * DAY_MS,
    });
    res.status(status).json({ success: true, data: rest });
    return;
  }
  res.status(status).json({ success: true, data });
}
