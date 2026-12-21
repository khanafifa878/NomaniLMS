import {
  BatchStatus,
  CourseStatus,
  EnrollmentStatus,
  UserRole,
  UserStatus,
} from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

// Seats are taken by pending and active enrollments.
const OPEN_SEAT_STATUSES: EnrollmentStatus[] = [EnrollmentStatus.PENDING, EnrollmentStatus.ACTIVE];
const LIVE_BATCH_STATUSES: BatchStatus[] = [BatchStatus.UPCOMING, BatchStatus.ONGOING];

function tally<S extends string>(rows: { status: S; _count: { _all: number } }[]): Partial<Record<S, number>> {
  const result: Partial<Record<S, number>> = {};
  for (const row of rows) result[row.status] = row._count._all;
  return result;
}

export async function getDashboard() {
  const live = { deletedAt: null, status: { in: LIVE_BATCH_STATUSES } };
  const withSeatLimit = { ...live, capacity: { not: null } };

  const students = await prisma.user.count({ where: { role: UserRole.STUDENT, deletedAt: null } });
  const teachers = await prisma.user.count({ where: { role: UserRole.TEACHER, deletedAt: null } });
  const suspended = await prisma.user.count({
    where: { status: UserStatus.SUSPENDED, role: { not: UserRole.ADMIN }, deletedAt: null },
  });

  const courseRows = await prisma.course.groupBy({
    by: ["status"],
    where: { deletedAt: null },
    _count: { _all: true },
  });
  const batchRows = await prisma.batch.groupBy({
    by: ["status"],
    where: { deletedAt: null },
    _count: { _all: true },
  });
  const enrollmentRows = await prisma.enrollment.groupBy({ by: ["status"], _count: { _all: true } });

  const openForEnrollment = await prisma.batch.count({
    where: { ...live, enrollmentOpen: true, course: { status: CourseStatus.PUBLISHED } },
  });

  const capacity = await prisma.batch.aggregate({ _sum: { capacity: true }, where: withSeatLimit });
  const taken = await prisma.enrollment.count({
    where: { status: { in: OPEN_SEAT_STATUSES }, batch: withSeatLimit },
  });

  const pendingSums = await prisma.enrollment.aggregate({
    _sum: { feeAmountPaise: true, discountPaise: true },
    where: { status: EnrollmentStatus.PENDING },
  });

  const pendingRows = await prisma.enrollment.findMany({
    where: { status: EnrollmentStatus.PENDING },
    orderBy: [{ enrolledAt: "asc" }, { id: "asc" }],
    take: 5,
    select: {
      id: true,
      enrolledAt: true,
      feeAmountPaise: true,
      discountPaise: true,
      student: {
        select: { studentCode: true, user: { select: { firstName: true, lastName: true } } },
      },
      batch: { select: { name: true, course: { select: { title: true } } } },
    },
  });

  const upcomingRows = await prisma.batch.findMany({
    where: { deletedAt: null, status: BatchStatus.UPCOMING },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    take: 5,
    select: {
      id: true,
      name: true,
      mode: true,
      startDate: true,
      capacity: true,
      course: { select: { title: true } },
      _count: { select: { enrollments: { where: { status: { in: OPEN_SEAT_STATUSES } } } } },
    },
  });

  const courses = tally(courseRows);
  const batches = tally(batchRows);
  const enrollments = tally(enrollmentRows);

  return {
    people: { students, teachers, suspended },
    courses: {
      published: courses.PUBLISHED ?? 0,
      draft: courses.DRAFT ?? 0,
      archived: courses.ARCHIVED ?? 0,
    },
    batches: {
      upcoming: batches.UPCOMING ?? 0,
      ongoing: batches.ONGOING ?? 0,
      openForEnrollment,
    },
    enrollments: {
      pending: enrollments.PENDING ?? 0,
      active: enrollments.ACTIVE ?? 0,
      completed: enrollments.COMPLETED ?? 0,
      cancelled: enrollments.CANCELLED ?? 0,
    },
    seats: { capacity: capacity._sum.capacity ?? 0, taken },
    pendingAmountPaise: (pendingSums._sum.feeAmountPaise ?? 0) - (pendingSums._sum.discountPaise ?? 0),
    pendingQueue: pendingRows.map((row) => ({
      id: row.id,
      studentName: `${row.student.user.firstName} ${row.student.user.lastName}`,
      studentCode: row.student.studentCode,
      batchName: row.batch.name,
      courseTitle: row.batch.course.title,
      netPaise: row.feeAmountPaise - row.discountPaise,
      enrolledAt: row.enrolledAt,
    })),
    upcomingBatches: upcomingRows.map((row) => ({
      id: row.id,
      name: row.name,
      courseTitle: row.course.title,
      mode: row.mode,
      startDate: row.startDate,
      capacity: row.capacity,
      enrolledCount: row._count.enrollments,
    })),
  };
}
