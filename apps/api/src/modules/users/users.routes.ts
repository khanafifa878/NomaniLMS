import { Router } from "express";
import { UserRole } from "../../generated/prisma/client";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { listUsersQuerySchema } from "./users.schemas";
import { listUsers } from "./users.service";

export const usersRouter = Router();

usersRouter.use(authenticate, requireRole(UserRole.ADMIN));

usersRouter.get("/", async (req, res) => {
  const query = listUsersQuerySchema.parse(req.query);
  const data = await listUsers(query);
  res.json({ success: true, data });
});
