import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import { createCategorySchema, updateCategorySchema } from "./categories.schemas";
import type { CreateCategoryInput, UpdateCategoryInput } from "./categories.schemas";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from "./categories.service";

export const categoriesRouter = Router();

categoriesRouter.use(authenticate, requireRole(UserRole.ADMIN));

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

categoriesRouter.get("/", async (_req, res) => {
  const items = await listCategories();
  res.json({ success: true, data: { items } });
});

categoriesRouter.post("/", validateBody(createCategorySchema), async (req, res) => {
  const category = await createCategory(actorId(req), req.body as CreateCategoryInput, req.ip);
  res.status(201).json({ success: true, data: { category } });
});

categoriesRouter.patch("/:id", validateBody(updateCategorySchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const category = await updateCategory(actorId(req), id, req.body as UpdateCategoryInput, req.ip);
  res.json({ success: true, data: { category } });
});

categoriesRouter.delete("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteCategory(actorId(req), id, req.ip);
  res.json({ success: true, data: { message: "Category deleted" } });
});
