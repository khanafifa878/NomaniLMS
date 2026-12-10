import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import type { BatchStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import {
  batchStatusSchema,
  createBatchSchema,
  enrollmentToggleSchema,
  listBatchesQuerySchema,
  setTeachersSchema,
  updateBatchSchema,
} from "./batches.schemas";
import type { CreateBatchInput, SetTeachersInput, UpdateBatchInput } from "./batches.schemas";
import {
  changeBatchStatus,
  createBatch,
  deleteBatch,
  getBatch,
  listBatches,
  listTeacherOptions,
  setBatchTeachers,
  setEnrollmentOpen,
  updateBatch,
} from "./batches.service";

export const batchesRouter = Router();

batchesRouter.use(authenticate, requireRole(UserRole.ADMIN));

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

batchesRouter.get("/", async (req, res) => {
  const data = await listBatches(listBatchesQuerySchema.parse(req.query));
  res.json({ success: true, data });
});

// Declared before "/:id" so it is not mistaken for an id.
batchesRouter.get("/teacher-options", async (_req, res) => {
  const items = await listTeacherOptions();
  res.json({ success: true, data: { items } });
});

batchesRouter.post("/", validateBody(createBatchSchema), async (req, res) => {
  const batch = await createBatch(actorId(req), req.body as CreateBatchInput, req.ip);
  res.status(201).json({ success: true, data: { batch } });
});

batchesRouter.get("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const batch = await getBatch(id);
  res.json({ success: true, data: { batch } });
});

batchesRouter.patch("/:id", validateBody(updateBatchSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const batch = await updateBatch(actorId(req), id, req.body as UpdateBatchInput, req.ip);
  res.json({ success: true, data: { batch } });
});

batchesRouter.post("/:id/status", validateBody(batchStatusSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { status, reason } = req.body as { status: BatchStatus; reason?: string };
  const batch = await changeBatchStatus(actorId(req), id, status, reason, req.ip);
  res.json({ success: true, data: { batch } });
});

batchesRouter.post("/:id/enrollment", validateBody(enrollmentToggleSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { open } = req.body as { open: boolean };
  const batch = await setEnrollmentOpen(actorId(req), id, open, req.ip);
  res.json({ success: true, data: { batch } });
});

batchesRouter.put("/:id/teachers", validateBody(setTeachersSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const batch = await setBatchTeachers(actorId(req), id, req.body as SetTeachersInput, req.ip);
  res.json({ success: true, data: { batch } });
});

batchesRouter.delete("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteBatch(actorId(req), id, req.ip);
  res.json({ success: true, data: { message: "Batch deleted" } });
});
