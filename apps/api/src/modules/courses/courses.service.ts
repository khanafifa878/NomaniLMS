import { CourseStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import { isUniqueViolation } from "../../lib/prisma-errors";
import { uniqueSlug } from "../../lib/slug";
import type { CreateCourseInput, ListCoursesQuery, UpdateCourseInput } from "./courses.schemas";

const courseSelect = {
  id: true,
  title: true,
  slug: true,
  shortDescription: true,
  thumbnailUrl: true,
  description: true,
  level: true,
  language: true,
  durationValue: true,
  durationUnit: true,
  feePaise: true,
  currency: true,
  status: true,
  isFeatured: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, isActive: true } },
  _count: { select: { batches: { where: { deletedAt: null } } } },
} as const;

function toDto<T extends { _count: { batches: number } }>(row: T) {
  const { _count, ...rest } = row;
  return { ...rest, batchCount: _count.batches };
}

const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });

function invalidField(path: string, message: string) {
  return new AppError(400, "Request validation failed", "VALIDATION_ERROR", [{ path, message }]);
}

async function requireActiveCategory(categoryId: string): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { isActive: true },
  });
  if (!category) throw invalidField("categoryId", "Choose a valid category");
  if (!category.isActive) throw invalidField("categoryId", "This category is inactive. Choose an active one.");
}

export async function listCourses(query: ListCoursesQuery) {
  const { page, pageSize, search, status, categoryId } = query;

  const where = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(search ? { OR: [{ title: contains(search) }, { shortDescription: contains(search) }] } : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.course.count({ where }),
    prisma.course.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: courseSelect,
    }),
  ]);

  return {
    items: rows.map(toDto),
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}

export async function getCourse(id: string) {
  const row = await prisma.course.findFirst({
    where: { id, deletedAt: null },
    select: courseSelect,
  });
  if (!row) throw AppError.notFound("Course not found");
  return toDto(row);
}

export async function createCourse(actorId: string, input: CreateCourseInput, ipAddress?: string) {
  await requireActiveCategory(input.categoryId);

  const slug = await uniqueSlug(
    input.title,
    "course",
    async (candidate) =>
      (await prisma.course.findUnique({ where: { slug: candidate }, select: { id: true } })) !== null,
  );

  try {
    const row = await prisma.course.create({
      data: {
        title: input.title,
        slug,
        categoryId: input.categoryId,
        shortDescription: input.shortDescription ?? null,
        description: input.description ?? null,
        thumbnailUrl: input.thumbnailUrl ?? null,
        level: input.level,
        language: input.language,
        durationValue: input.durationValue,
        durationUnit: input.durationUnit,
        feePaise: input.feePaise,
        isFeatured: input.isFeatured,
        createdById: actorId,
      },
      select: courseSelect,
    });

    await writeAudit({
      actorId,
      action: "COURSE_CREATED",
      entityType: "Course",
      entityId: row.id,
      metadata: { title: row.title },
      ipAddress,
    });

    return toDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw AppError.conflict("Please try again");
    throw error;
  }
}

export async function updateCourse(actorId: string, id: string, input: UpdateCourseInput, ipAddress?: string) {
  const existing = await prisma.course.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, status: true, categoryId: true },
  });
  if (!existing) throw AppError.notFound("Course not found");

  if (existing.status === CourseStatus.ARCHIVED) {
    throw AppError.conflict("Restore this course to draft before editing it");
  }
  if (input.categoryId && input.categoryId !== existing.categoryId) {
    await requireActiveCategory(input.categoryId);
  }

  // The slug is kept when a course is renamed so existing links keep working.
  const row = await prisma.course.update({
    where: { id },
    data: {
      title: input.title,
      categoryId: input.categoryId,
      shortDescription: input.shortDescription,
      description: input.description,
      thumbnailUrl: input.thumbnailUrl,
      level: input.level,
      language: input.language,
      durationValue: input.durationValue,
      durationUnit: input.durationUnit,
      feePaise: input.feePaise,
      isFeatured: input.isFeatured,
    },
    select: courseSelect,
  });

  await writeAudit({
    actorId,
    action: "COURSE_UPDATED",
    entityType: "Course",
    entityId: id,
    metadata: { fields: Object.keys(input).join(",") },
    ipAddress,
  });

  return toDto(row);
}

export async function changeCourseStatus(
  actorId: string,
  id: string,
  to: CourseStatus,
  ipAddress?: string,
) {
  const course = await prisma.course.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      status: true,
      publishedAt: true,
      shortDescription: true,
      description: true,
      category: { select: { isActive: true } },
    },
  });
  if (!course) throw AppError.notFound("Course not found");
  if (course.status === to) return getCourse(id);

  if (course.status === CourseStatus.ARCHIVED && to !== CourseStatus.DRAFT) {
    throw AppError.badRequest("Restore this course to draft before publishing it");
  }

  if (to === CourseStatus.PUBLISHED) {
    const problems: { path: string; message: string }[] = [];
    if (!course.shortDescription && !course.description) {
      problems.push({ path: "description", message: "Add a description so students know what the course covers" });
    }
    if (!course.category.isActive) {
      problems.push({ path: "categoryId", message: "Move the course to an active category" });
    }
    if (problems.length > 0) {
      throw new AppError(400, "This course is not ready to publish yet", "COURSE_NOT_READY", problems);
    }
  }

  await prisma.course.update({
    where: { id },
    data: {
      status: to,
      ...(to === CourseStatus.PUBLISHED && !course.publishedAt ? { publishedAt: new Date() } : {}),
    },
  });

  await writeAudit({
    actorId,
    action: "COURSE_STATUS_CHANGED",
    entityType: "Course",
    entityId: id,
    metadata: { from: course.status, to },
    ipAddress,
  });

  return getCourse(id);
}

export async function deleteCourse(actorId: string, id: string, ipAddress?: string) {
  const course = await prisma.course.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, title: true, status: true, _count: { select: { batches: true } } },
  });
  if (!course) throw AppError.notFound("Course not found");

  if (course.status !== CourseStatus.DRAFT || course._count.batches > 0) {
    throw AppError.conflict("Only draft courses with no batches can be deleted. Archive it instead.");
  }

  await prisma.course.delete({ where: { id } });

  await writeAudit({
    actorId,
    action: "COURSE_DELETED",
    entityType: "Course",
    entityId: id,
    metadata: { title: course.title },
    ipAddress,
  });
}
