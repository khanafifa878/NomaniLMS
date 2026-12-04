import { Router } from "express";
import type { Request } from "express";
import { AppError } from "../../lib/app-error";
import { authenticate } from "../../middleware/authenticate";
import { validateBody } from "../../middleware/validate";
import { loginSchema, registerSchema } from "./auth.schemas";
import type { LoginInput, RegisterInput } from "./auth.schemas";
import { getCurrentUser, login, registerStudent } from "./auth.service";

export const authRouter = Router();

function getMeta(req: Request, deviceName?: string) {
  return { ipAddress: req.ip, userAgent: req.get("user-agent"), deviceName };
}

authRouter.post("/register", validateBody(registerSchema), async (req, res) => {
  const body = req.body as RegisterInput;
  const data = await registerStudent(body, getMeta(req, body.deviceName));
  res.status(201).json({ success: true, data });
});

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const body = req.body as LoginInput;
  const data = await login(body, getMeta(req, body.deviceName));
  res.json({ success: true, data });
});

authRouter.get("/me", authenticate, async (req, res) => {
  if (!req.auth) throw AppError.unauthorized();
  const user = await getCurrentUser(req.auth.userId);
  res.json({ success: true, data: { user } });
});
