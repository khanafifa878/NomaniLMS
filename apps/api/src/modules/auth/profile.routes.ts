import { Router } from "express";
import { AppError } from "../../lib/app-error";
import { authenticate } from "../../middleware/authenticate";
import { validateBody } from "../../middleware/validate";
import { updateProfileSchema } from "./profile.schemas";
import type { UpdateProfileInput } from "./profile.schemas";
import { updateProfile } from "./profile.service";

export const profileRouter = Router();

profileRouter.patch("/me", authenticate, validateBody(updateProfileSchema), async (req, res) => {
  if (!req.auth) throw AppError.unauthorized();
  const user = await updateProfile(req.auth.userId, req.body as UpdateProfileInput, req.ip);
  res.json({ success: true, data: { user } });
});
