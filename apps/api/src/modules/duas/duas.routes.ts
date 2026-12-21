import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import {
  createDuaCategorySchema,
  createDuaSchema,
  duaReviewSchema,
  listDuasQuerySchema,
  updateDuaCategorySchema,
  updateDuaSchema,
} from "./duas.schemas";
import type {
  CreateDuaCategoryInput,
  CreateDuaInput,
  UpdateDuaCategoryInput,
  UpdateDuaInput,
} from "./duas.schemas";
import {
  createDua,
  createDuaCategory,
  deleteDua,
  deleteDuaCategory,
  getDua,
  listDuaCategories,
  listDuas,
  setDuaReviewed,
  updateDua,
  updateDuaCategory,
} from "./duas.service";

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

export const duaCategoriesAdminRouter = Router();
duaCategoriesAdminRouter.use(authenticate, requireRole(UserRole.ADMIN));

duaCategoriesAdminRouter.get("/", async (_req, res) => {
  const items = await listDuaCategories();
  res.json({ success: true, data: { items } });
});

duaCategoriesAdminRouter.post("/", validateBody(createDuaCategorySchema), async (req, res) => {
  const category = await createDuaCategory(actorId(req), req.body as CreateDuaCategoryInput, req.ip);
  res.status(201).json({ success: true, data: { category } });
});

duaCategoriesAdminRouter.patch("/:id", validateBody(updateDuaCategorySchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const category = await updateDuaCategory(actorId(req), id, req.body as UpdateDuaCategoryInput, req.ip);
  res.json({ success: true, data: { category } });
});

duaCategoriesAdminRouter.delete("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteDuaCategory(actorId(req), id, req.ip);
  res.json({ success: true, data: { message: "Category deleted" } });
});

export const duasAdminRouter = Router();
duasAdminRouter.use(authenticate, requireRole(UserRole.ADMIN));

duasAdminRouter.get("/", async (req, res) => {
  const data = await listDuas(listDuasQuerySchema.parse(req.query));
  res.json({ success: true, data });
});

duasAdminRouter.get("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const dua = await getDua(id);
  res.json({ success: true, data: { dua } });
});

duasAdminRouter.post("/", validateBody(createDuaSchema), async (req, res) => {
  const dua = await createDua(actorId(req), req.body as CreateDuaInput, req.ip);
  res.status(201).json({ success: true, data: { dua } });
});

duasAdminRouter.patch("/:id", validateBody(updateDuaSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const dua = await updateDua(actorId(req), id, req.body as UpdateDuaInput, req.ip);
  res.json({ success: true, data: { dua } });
});

duasAdminRouter.post("/:id/review", validateBody(duaReviewSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { reviewed } = req.body as { reviewed: boolean };
  const dua = await setDuaReviewed(actorId(req), id, reviewed, req.ip);
  res.json({ success: true, data: { dua } });
});

duasAdminRouter.delete("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteDua(actorId(req), id, req.ip);
  res.json({ success: true, data: { message: "Dua deleted" } });
});