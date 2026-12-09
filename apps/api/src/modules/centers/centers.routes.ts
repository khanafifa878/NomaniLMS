import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import { createCenterSchema, updateCenterSchema } from "./centers.schemas";
import type { CreateCenterInput, UpdateCenterInput } from "./centers.schemas";
import { createCenter, deleteCenter, listCenters, updateCenter } from "./centers.service";

export const centersRouter = Router();

centersRouter.use(authenticate, requireRole(UserRole.ADMIN));

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

centersRouter.get("/", async (_req, res) => {
  const items = await listCenters();
  res.json({ success: true, data: { items } });
});

centersRouter.post("/", validateBody(createCenterSchema), async (req, res) => {
  const center = await createCenter(actorId(req), req.body as CreateCenterInput, req.ip);
  res.status(201).json({ success: true, data: { center } });
});

centersRouter.patch("/:id", validateBody(updateCenterSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const center = await updateCenter(actorId(req), id, req.body as UpdateCenterInput, req.ip);
  res.json({ success: true, data: { center } });
});

centersRouter.delete("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteCenter(actorId(req), id, req.ip);
  res.json({ success: true, data: { message: "Center deleted" } });
});
