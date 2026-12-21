import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { studentDuasQuerySchema } from "./duas.schemas";
import { getDuaOfTheDay, listDuaCategoriesForStudent, listDuasForStudent, setFavorite } from "./student-duas.service";

export const studentDuasRouter = Router();

studentDuasRouter.use(authenticate, requireRole(UserRole.STUDENT));

function userId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

studentDuasRouter.get("/categories", async (_req, res) => {
  const data = await listDuaCategoriesForStudent();
  res.json({ success: true, data });
});

studentDuasRouter.get("/today", async (req, res) => {
  const data = await getDuaOfTheDay(userId(req));
  res.json({ success: true, data });
});

studentDuasRouter.get("/", async (req, res) => {
  const data = await listDuasForStudent(userId(req), studentDuasQuerySchema.parse(req.query));
  res.json({ success: true, data });
});

studentDuasRouter.put("/:id/favorite", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const data = await setFavorite(userId(req), id, true);
  res.json({ success: true, data });
});

studentDuasRouter.delete("/:id/favorite", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const data = await setFavorite(userId(req), id, false);
  res.json({ success: true, data });
});