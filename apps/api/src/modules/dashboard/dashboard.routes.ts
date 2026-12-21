import { Router } from "express";
import { UserRole } from "../../generated/prisma/client";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { getDashboard } from "./dashboard.service";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate, requireRole(UserRole.ADMIN));

dashboardRouter.get("/", async (_req, res) => {
  const data = await getDashboard();
  res.json({ success: true, data });
});
