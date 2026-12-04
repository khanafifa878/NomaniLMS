import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import {
  createUserSchema,
  idParamSchema,
  setStatusSchema,
  updateUserSchema,
} from "./user-management.schemas";
import type {
  CreateUserInput,
  SetStatusInput,
  UpdateUserInput,
} from "./user-management.schemas";
import {
  createUser,
  getUser,
  resetUserPassword,
  setUserStatus,
  updateUser,
} from "./user-management.service";
import { listUsersQuerySchema } from "./users.schemas";
import { listUsers } from "./users.service";

export const usersRouter = Router();

usersRouter.use(authenticate, requireRole(UserRole.ADMIN));

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

usersRouter.get("/", async (req, res) => {
  const query = listUsersQuerySchema.parse(req.query);
  const data = await listUsers(query);
  res.json({ success: true, data });
});

usersRouter.post("/", validateBody(createUserSchema), async (req, res) => {
  const data = await createUser(actorId(req), req.body as CreateUserInput, { ipAddress: req.ip });
  res.status(201).json({ success: true, data });
});

usersRouter.get("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const user = await getUser(id);
  res.json({ success: true, data: { user } });
});

usersRouter.patch("/:id", validateBody(updateUserSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const user = await updateUser(actorId(req), id, req.body as UpdateUserInput, { ipAddress: req.ip });
  res.json({ success: true, data: { user } });
});

usersRouter.post("/:id/status", validateBody(setStatusSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const user = await setUserStatus(actorId(req), id, req.body as SetStatusInput, { ipAddress: req.ip });
  res.json({ success: true, data: { user } });
});

usersRouter.post("/:id/reset-password", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const data = await resetUserPassword(actorId(req), id, { ipAddress: req.ip });
  res.json({ success: true, data });
});
