import { Router } from "express";
import type { Request } from "express";
import { AppError } from "../../lib/app-error";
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

sessionRouter.post("/refresh", refreshLimiter, validateBody(refreshSchema), async (req, res) => {
  const body = req.body as RefreshInput;
  const data = await refreshSession(body.refreshToken, getMeta(req, body.deviceName));
  res.json({ success: true, data });
});

sessionRouter.post("/logout", validateBody(logoutSchema), async (req, res) => {
  const body = req.body as LogoutInput;
  await logout(body.refreshToken);
  res.json({ success: true, data: { message: "Logged out" } });
});

sessionRouter.post("/logout-all", authenticate, async (req, res) => {
  if (!req.auth) throw AppError.unauthorized();
  await logoutAll(req.auth.userId, getMeta(req));
  res.json({ success: true, data: { message: "Logged out from all devices" } });
});
