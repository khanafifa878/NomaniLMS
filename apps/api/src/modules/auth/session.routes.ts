import { Router } from "express";
import type { Request } from "express";
import { AppError } from "../../lib/app-error";
import {
  clearRefreshCookie,
  isWebClient,
  readRefreshCookie,
  sendSession,
} from "../../lib/web-session";
import { authenticate } from "../../middleware/authenticate";
import { refreshLimiter } from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import { logoutSchema, refreshSchema } from "./session.schemas";
import type { LogoutInput, RefreshInput } from "./session.schemas";
import { logout, logoutAll, refreshSession } from "./session.service";

export const sessionRouter = Router();

function getMeta(req: Request, deviceName?: string) {
  return { ipAddress: req.ip, userAgent: req.get("user-agent"), deviceName };
}

// Web clients use the cookie, everyone else sends the token in the body.
function resolveRefreshToken(req: Request, bodyToken?: string): string | undefined {
  return isWebClient(req) ? readRefreshCookie(req) : bodyToken;
}

sessionRouter.post("/refresh", refreshLimiter, validateBody(refreshSchema), async (req, res) => {
  const body = req.body as RefreshInput;
  const token = resolveRefreshToken(req, body.refreshToken);

  try {
    if (!token) {
      throw new AppError(401, "Your session has expired. Please log in again.", "INVALID_REFRESH_TOKEN");
    }
    const session = await refreshSession(token, getMeta(req, body.deviceName));
    sendSession(req, res, session);
  } catch (error) {
    if (isWebClient(req)) clearRefreshCookie(res);
    throw error;
  }
});

sessionRouter.post("/logout", validateBody(logoutSchema), async (req, res) => {
  const body = req.body as LogoutInput;
  const token = resolveRefreshToken(req, body.refreshToken);
  if (token) await logout(token);
  if (isWebClient(req)) clearRefreshCookie(res);
  res.json({ success: true, data: { message: "Logged out" } });
});

sessionRouter.post("/logout-all", authenticate, async (req, res) => {
  if (!req.auth) throw AppError.unauthorized();
  await logoutAll(req.auth.userId, getMeta(req));
  if (isWebClient(req)) clearRefreshCookie(res);
  res.json({ success: true, data: { message: "Logged out from all devices" } });
});
