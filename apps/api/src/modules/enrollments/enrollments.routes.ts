import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import type { EnrollmentStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import {
  batchOptionsQuerySchema,
  createEnrollmentSchema,
  enrollmentStatusSchema,
  listEnrollmentsQuerySchema,
  studentOptionsQuerySchema,
  updateEnrollmentSchema,
} from "./enrollments.schemas";
import type { CreateEnrollmentInput, UpdateEnrollmentInput } from "./enrollments.schemas";
import {
  changeEnrollmentStatus,
  createEnrollment,
  getEnrollment,
  getSummary,
  listBatchOptions,
  listEnrollments,
  listStudentOptions,
  updateEnrollment,
} from "./enrollments.service";

export const enrollmentsRouter = Router();

enrollmentsRouter.use(authenticate, requireRole(UserRole.ADMIN));

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

enrollmentsRouter.get("/", async (req, res) => {
  const data = await listEnrollments(listEnrollmentsQuerySchema.parse(req.query));
  res.json({ success: true, data });
});

// The fixed paths below are declared before "/:id" so they are not mistaken for an id.
enrollmentsRouter.get("/summary", async (_req, res) => {
  const summary = await getSummary();
  res.json({ success: true, data: { summary } });
});

enrollmentsRouter.get("/student-options", async (req, res) => {
  const query = studentOptionsQuerySchema.parse(req.query);
  const items = await listStudentOptions(query.search, query.batchId);
  res.json({ success: true, data: { items } });
});

enrollmentsRouter.get("/batch-options", async (req, res) => {
  const query = batchOptionsQuerySchema.parse(req.query);
  const items = await listBatchOptions(query.studentId);
  res.json({ success: true, data: { items } });
});

enrollmentsRouter.post("/", validateBody(createEnrollmentSchema), async (req, res) => {
  const enrollment = await createEnrollment(actorId(req), req.body as CreateEnrollmentInput, req.ip);
  res.status(201).json({ success: true, data: { enrollment } });
});

enrollmentsRouter.get("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const enrollment = await getEnrollment(id);
  res.json({ success: true, data: { enrollment } });
});

enrollmentsRouter.patch("/:id", validateBody(updateEnrollmentSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const enrollment = await updateEnrollment(actorId(req), id, req.body as UpdateEnrollmentInput, req.ip);
  res.json({ success: true, data: { enrollment } });
});

enrollmentsRouter.post("/:id/status", validateBody(enrollmentStatusSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { status, reason } = req.body as { status: EnrollmentStatus; reason?: string };
  const enrollment = await changeEnrollmentStatus(actorId(req), id, status, reason, req.ip);
  res.json({ success: true, data: { enrollment } });
});
