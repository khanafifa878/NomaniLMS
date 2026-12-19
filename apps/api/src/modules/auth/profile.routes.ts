import { Router } from "express";
import multer from "multer";
import { AppError } from "../../lib/app-error";
import { authenticate } from "../../middleware/authenticate";
import { validateBody } from "../../middleware/validate";
import { clearAvatar, saveAvatar } from "./avatar.service";
import { updateProfileSchema } from "./profile.schemas";
import type { UpdateProfileInput } from "./profile.schemas";
import { updateProfile } from "./profile.service";

export const profileRouter = Router();

const avatarUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } });

profileRouter.patch("/me", authenticate, validateBody(updateProfileSchema), async (req, res) => {
  if (!req.auth) throw AppError.unauthorized();
  const user = await updateProfile(req.auth.userId, req.body as UpdateProfileInput, req.ip);
  res.json({ success: true, data: { user } });
});

profileRouter.post("/me/avatar", authenticate, (req, res, next) => {
  avatarUpload.single("file")(req, res, (uploadError: unknown) => {
    void (async () => {
      try {
        if (uploadError instanceof multer.MulterError) {
          const message =
            uploadError.code === "LIMIT_FILE_SIZE" ? "The photo must be 3 MB or smaller" : "Could not read the uploaded photo";
          throw new AppError(400, message, "VALIDATION_ERROR");
        }
        if (uploadError) throw uploadError;
        if (!req.auth) throw AppError.unauthorized();
        if (!req.file) throw new AppError(400, "Choose a photo to upload", "VALIDATION_ERROR");

        const user = await saveAvatar(req.auth.userId, req.file.buffer, req.ip);
        res.json({ success: true, data: { user } });
      } catch (error) {
        next(error);
      }
    })();
  });
});

profileRouter.delete("/me/avatar", authenticate, async (req, res) => {
  if (!req.auth) throw AppError.unauthorized();
  const user = await clearAvatar(req.auth.userId, req.ip);
  res.json({ success: true, data: { user } });
});
