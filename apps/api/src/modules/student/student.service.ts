import { prisma } from "../../lib/prisma";
import { BatchStatus, CourseStatus, EnrollmentStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { createEnrollment } from "../enrollments/enrollments.service";
import type { ListStudentCoursesQuery } from "./student.schemas";

// Seats are held by pending and active enrollments.
const SEAT_STATUSES = [EnrollmentStatus.PENDING, EnrollmentStatus.ACTIVE];
const OPEN_BATCH_STATUSES = [BatchStatus.UPCOMING, BatchStatus.ONGOING];

async function getStudentProfileId(userId: string): Promise<string> {
  const profile = await prisma.studentProfile.findFirst({
    where: { user: { id: userId } },
    select: { id: true },
  });
  if (!profile) throw new AppError(403, "No student profile found for this account", "FORBIDDEN");
  return profile.id;
}

function seatsLeft(capacity: number | null, taken: number): number | null {
  return capacity === null ? null : Math.max(capacity - taken, 0);
}

export async function listCourses(query: ListStudentCoursesQuery) {
  const where = {
    status: CourseStatus.PUBLISHED,
    deletedAt: null,
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.search ? { title: { contains: query.search, mode: "insensitive" as const } } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.course.count({ where }),
    prisma.course.findMany({
      where,
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        title: true,
        slug: true,
        shortDescription: true,
        thumbnailUrl: true,
        level: true,
        language: true,
        durationValue: true,
        durationUnit: true,
        feePaise: true,
        currency: true,
        isFeatured: true,
        category: { select: { id: true, name: true } },
        _count: {
          select: {
            batches: { where: { deletedAt: null, enrollmentOpen: true, status: { in: OPEN_BATCH_STATUSES } } },
          },
        },
      },
    }),
  ]);

  const items = rows.map(({ _count, ...course }) => ({ ...course, openBatchCount: _count.batches }));
  return { items, page: query.page, pageSize: query.pageSize, total };
}

export async function getCourse(id: string, userId: string) {
  const studentId = await getStudentProfileId(userId);

  const course = await prisma.course.findFirst({
    where: { id, status: CourseStatus.PUBLISHED, deletedAt: null },
    select: {
      id: true,
      title: true,
      slug: true,
      shortDescription: true,
      description: true,
      thumbnailUrl: true,
      level: true,
      language: true,
      durationValue: true,
      durationUnit: true,
      feePaise: true,
      currency: true,
      category: { select: { id: true, name: true } },
      batches: {
        where: { deletedAt: null, status: { in: OPEN_BATCH_STATUSES } },
        orderBy: { startDate: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          mode: true,
          startDate: true,
          endDate: true,
          capacity: true,
          feePaiseOverride: true,
          status: true,
          enrollmentOpen: true,
          scheduleNotes: true,
          center: { select: { id: true, name: true } },
          enrollments: { where: { studentId }, select: { status: true } },
          _count: { select: { enrollments: { where: { status: { in: SEAT_STATUSES } } } } },
        },
      },
    },
  });
  if (!course) throw new AppError(404, "Course not found", "NOT_FOUND");

  const { batches, ...rest } = course;
  return {
    course: {
      ...rest,
      batches: batches.map(({ enrollments, _count, ...batch }) => ({
        ...batch,
        feePaise: batch.feePaiseOverride ?? course.feePaise,
        seatsLeft: seatsLeft(batch.capacity, _count.enrollments),
        myEnrollmentStatus: enrollments[0]?.status ?? null,
      })),
    },
  };
}

export async function listMyEnrollments(userId: string) {
  const studentId = await getStudentProfileId(userId);
  const items = await prisma.enrollment.findMany({
    where: { studentId },
    orderBy: { enrolledAt: "desc" },
    select: {
      id: true,
      status: true,
      feeAmountPaise: true,
      discountPaise: true,
      enrolledAt: true,
      batch: {
        select: {
          id: true,
          code: true,
          name: true,
          mode: true,
          startDate: true,
          endDate: true,
          status: true,
          center: { select: { id: true, name: true } },
          course: { select: { id: true, title: true, thumbnailUrl: true, level: true } },
        },
      },
    },
  });
  return { items };
}

export async function enrollInBatch(userId: string, batchId: string, ipAddress?: string) {
  const studentId = await getStudentProfileId(userId);
  const enrollment = await createEnrollment(userId, { studentId, batchId, status: "PENDING" }, ipAddress);
  return { enrollment };
}

export async function listCategories() {
  const rows = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      imageUrl: true,
      _count: { select: { courses: { where: { status: CourseStatus.PUBLISHED, deletedAt: null } } } },
    },
  });
  const items = rows
    .filter((row) => row._count.courses > 0)
    .map(({ _count, ...category }) => ({ ...category, courseCount: _count.courses }));
  return { items };
}
