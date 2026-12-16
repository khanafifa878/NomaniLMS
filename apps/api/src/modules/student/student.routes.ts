import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import { listStudentCoursesQuerySchema, studentEnrollSchema } from "./student.schemas";
import { enrollInBatch, getCourse, listCategories, listCourses, listMyEnrollments } from "./student.service";

export const studentRouter = Router();

studentRouter.use(authenticate, requireRole(UserRole.STUDENT));

function currentUserId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

studentRouter.get("/courses", async (req, res) => {
  const data = await listCourses(listStudentCoursesQuerySchema.parse(req.query));
  res.json({ success: true, data });
});

studentRouter.get("/courses/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const data = await getCourse(id, currentUserId(req));
  res.json({ success: true, data });
});

studentRouter.get("/enrollments", async (req, res) => {
  const data = await listMyEnrollments(currentUserId(req));
  res.json({ success: true, data });
});

studentRouter.post("/enrollments", validateBody(studentEnrollSchema), async (req, res) => {
  const { batchId } = req.body as { batchId: string };
  const data = await enrollInBatch(currentUserId(req), batchId, req.ip);
  res.status(201).json({ success: true, data });
});

studentRouter.get("/categories", async (_req, res) => {
  const data = await listCategories();
  res.json({ success: true, data });
});
