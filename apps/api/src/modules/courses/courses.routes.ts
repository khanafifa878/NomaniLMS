import { Router } from "express";
import type { Request } from "express";
import { UserRole } from "../../generated/prisma/client";
import type { CourseStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { idParamSchema } from "../../lib/params";
import { authenticate } from "../../middleware/authenticate";
import { requireRole } from "../../middleware/require-role";
import { validateBody } from "../../middleware/validate";
import {
  courseStatusSchema,
  createCourseSchema,
  listCoursesQuerySchema,
  updateCourseSchema,
} from "./courses.schemas";
import type { CreateCourseInput, UpdateCourseInput } from "./courses.schemas";
import {
  changeCourseStatus,
  createCourse,
  deleteCourse,
  getCourse,
  listCourses,
  updateCourse,
} from "./courses.service";

export const coursesRouter = Router();

coursesRouter.use(authenticate, requireRole(UserRole.ADMIN));

function actorId(req: Request): string {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}

coursesRouter.get("/", async (req, res) => {
  const data = await listCourses(listCoursesQuerySchema.parse(req.query));
  res.json({ success: true, data });
});

coursesRouter.post("/", validateBody(createCourseSchema), async (req, res) => {
  const course = await createCourse(actorId(req), req.body as CreateCourseInput, req.ip);
  res.status(201).json({ success: true, data: { course } });
});

coursesRouter.get("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const course = await getCourse(id);
  res.json({ success: true, data: { course } });
});

coursesRouter.patch("/:id", validateBody(updateCourseSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const course = await updateCourse(actorId(req), id, req.body as UpdateCourseInput, req.ip);
  res.json({ success: true, data: { course } });
});

coursesRouter.post("/:id/status", validateBody(courseStatusSchema), async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  const { status } = req.body as { status: CourseStatus };
  const course = await changeCourseStatus(actorId(req), id, status, req.ip);
  res.json({ success: true, data: { course } });
});

coursesRouter.delete("/:id", async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  await deleteCourse(actorId(req), id, req.ip);
  res.json({ success: true, data: { message: "Course deleted" } });
});
