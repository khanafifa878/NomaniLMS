import { Router } from "express";
import { AppError } from "../../lib/app-error";
import { authenticate } from "../../middleware/authenticate";
import { passwordLimiter } from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import { changePasswordSchema } from "./password.schemas";
import type { ChangePasswordInput } from "./password.schemas";
import { changePassword } from "./password.service";

export const passwordRouter = Router();

passwordRouter.post(
  "/change-password",
  passwordLimiter,
  authenticate,
  validateBody(changePasswordSchema),
  async (req, res) => {
    if (!req.auth) throw AppError.unauthorized();
    const body = req.body as ChangePasswordInput;
    const data = await changePassword(req.auth.userId, body.currentPassword, body.newPassword, {
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });
    res.json({ success: true, data });
  },
);
