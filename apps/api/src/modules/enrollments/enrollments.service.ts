import {
  BatchStatus,
  CourseStatus,
  EnrollmentStatus,
  UserStatus,
} from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import { isUniqueViolation } from "../../lib/prisma-errors";
import type {
  CreateEnrollmentInput,
  ListEnrollmentsQuery,
  UpdateEnrollmentInput,
} from "./enrollments.schemas";

// Seats are taken by pending and active enrollments.
const OPEN_SEAT_STATUSES: EnrollmentStatus[] = [EnrollmentStatus.PENDING, EnrollmentStatus.ACTIVE];
const ENROLLABLE_BATCH_STATUSES: BatchStatus[] = [BatchStatus.UPCOMING, BatchStatus.ONGOING];

const TRANSITIONS: Record<EnrollmentStatus, EnrollmentStatus[]> = {
  PENDING: [EnrollmentStatus.ACTIVE, EnrollmentStatus.CANCELLED],
  ACTIVE: [EnrollmentStatus.COMPLETED, EnrollmentStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

const enrollmentSelect = {
  id: true,
  status: true,
  feeAmountPaise: true,
  discountPaise: true,
  discountReason: true,
  enrolledAt: true,
  completedAt: true,
  cancelledAt: true,
  cancelReason: true,
  createdAt: true,
  updatedAt: true,
  student: {
    select: {
      id: true,
      studentCode: true,
      user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
    },
  },
  batch: {
    select: {
      id: true,
      code: true,
      name: true,
      status: true,
      mode: true,
      startDate: true,
      endDate: true,
      course: { select: { id: true, title: true } },
    },
  },
} as const;

interface StudentLike {
  id: string;
  studentCode: string;
  user: { id: string; firstName: string; lastName: string; email: string | null; phone: string | null };
}

function toDto<T extends { feeAmountPaise: number; discountPaise: number; student: StudentLike }>(row: T) {
  const { student, ...rest } = row;
  return {
    ...rest,
    netPaise: row.feeAmountPaise - row.discountPaise,
    student: {
      id: student.id,
      studentCode: student.studentCode,
      userId: student.user.id,
      name: `${student.user.firstName} ${student.user.lastName}`,
      email: student.user.email,
      phone: student.user.phone,
    },
  };
}

const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });

function invalidField(path: string, message: string) {
  return new AppError(400, "Request validation failed", "VALIDATION_ERROR", [{ path, message }]);
}

export async function getEnrollment(id: string) {
  const row = await prisma.enrollment.findUnique({ where: { id }, select: enrollmentSelect });
  if (!row) throw AppError.notFound("Enrollment not found");
  return toDto(row);
}

export async function listEnrollments(query: ListEnrollmentsQuery) {
  const { page, pageSize, search, status, batchId, studentId } = query;

  const where = {
    ...(status ? { status } : {}),
    ...(batchId ? { batchId } : {}),
    ...(studentId ? { studentId } : {}),
    ...(search
      ? {
          OR: [
            { student: { studentCode: contains(search) } },
            { student: { user: { firstName: contains(search) } } },
            { student: { user: { lastName: contains(search) } } },
            { student: { user: { email: contains(search) } } },
            { student: { user: { phone: contains(search) } } },
            { batch: { name: contains(search) } },
            { batch: { code: contains(search) } },
            { batch: { course: { title: contains(search) } } },
          ],
        }
      : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.enrollment.count({ where }),
    prisma.enrollment.findMany({
      where,
      orderBy: [{ enrolledAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: enrollmentSelect,
    }),
  ]);

  return {
    items: rows.map(toDto),
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}

export async function getSummary() {
  const rows = await prisma.enrollment.groupBy({ by: ["status"], _count: { _all: true } });
  const summary: Record<EnrollmentStatus, number> = { PENDING: 0, ACTIVE: 0, COMPLETED: 0, CANCELLED: 0 };
  for (const row of rows) summary[row.status] = row._count._all;
  return summary;
}

export async function listStudentOptions(search: string | undefined, batchId: string | undefined) {
  const term = search?.trim();

  const rows = await prisma.studentProfile.findMany({
    where: {
      user: { status: UserStatus.ACTIVE, deletedAt: null },
      ...(term
        ? {
            OR: [
              { studentCode: contains(term) },
              { user: { firstName: contains(term) } },
              { user: { lastName: contains(term) } },
              { user: { email: contains(term) } },
              { user: { phone: contains(term) } },
            ],
          }
        : {}),
    },
    orderBy: [{ user: { firstName: "asc" } }, { id: "asc" }],
    take: 15,
    select: {
      id: true,
      studentCode: true,
      user: { select: { firstName: true, lastName: true, email: true, phone: true } },
    },
  });

  // Students who already hold a place in the chosen batch cannot be picked again.
  const taken = new Map<string, EnrollmentStatus>();
  if (batchId && rows.length > 0) {
    const existing = await prisma.enrollment.findMany({
      where: {
        batchId,
        studentId: { in: rows.map((row) => row.id) },
        status: { not: EnrollmentStatus.CANCELLED },
      },
      select: { studentId: true, status: true },
    });
    for (const item of existing) taken.set(item.studentId, item.status);
  }

  return rows.map((row) => ({
    id: row.id,
    name: `${row.user.firstName} ${row.user.lastName}`,
    studentCode: row.studentCode,
    email: row.user.email,
    phone: row.user.phone,
    enrolledStatus: taken.get(row.id) ?? null,
  }));
}

export async function listBatchOptions(studentId: string | undefined) {
  const rows = await prisma.batch.findMany({
    where: {
      deletedAt: null,
      status: { in: ENROLLABLE_BATCH_STATUSES },
      enrollmentOpen: true,
      course: { status: CourseStatus.PUBLISHED, deletedAt: null },
    },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    take: 200,
    select: {
      id: true,
      code: true,
      name: true,
      mode: true,
      startDate: true,
      endDate: true,
      capacity: true,
      feePaiseOverride: true,
      course: { select: { title: true, feePaise: true } },
      _count: { select: { enrollments: { where: { status: { in: OPEN_SEAT_STATUSES } } } } },
    },
  });

  const taken = new Map<string, EnrollmentStatus>();
  if (studentId && rows.length > 0) {
    const existing = await prisma.enrollment.findMany({
      where: {
        studentId,
        batchId: { in: rows.map((row) => row.id) },
        status: { not: EnrollmentStatus.CANCELLED },
      },
      select: { batchId: true, status: true },
    });
    for (const item of existing) taken.set(item.batchId, item.status);
  }

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    mode: row.mode,
    startDate: row.startDate,
    endDate: row.endDate,
    capacity: row.capacity,
    seatsLeft: row.capacity === null ? null : Math.max(0, row.capacity - row._count.enrollments),
    effectiveFeePaise: row.feePaiseOverride ?? row.course.feePaise,
    courseTitle: row.course.title,
    enrolledStatus: taken.get(row.id) ?? null,
  }));
}

export async function createEnrollment(actorId: string, input: CreateEnrollmentInput, ipAddress?: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { id: input.studentId },
    select: { id: true, user: { select: { status: true, deletedAt: true } } },
  });
  if (!student || student.user.deletedAt) throw invalidField("studentId", "Choose a valid student");
  if (student.user.status !== UserStatus.ACTIVE) {
    throw invalidField("studentId", "This student's account is not active");
  }

  try {
    const row = await prisma.$transaction(async (tx) => {
      // Lock the batch while seats are counted, so two enrollments cannot take the last seat together.
      await tx.$queryRaw`SELECT id FROM batches WHERE id = ${input.batchId}::uuid FOR UPDATE`;

      const batch = await tx.batch.findFirst({
        where: { id: input.batchId, deletedAt: null },
        select: {
          id: true,
          status: true,
          enrollmentOpen: true,
          capacity: true,
          feePaiseOverride: true,
          course: { select: { status: true, feePaise: true } },
        },
      });
      if (!batch) throw invalidField("batchId", "Choose a valid batch");
      if (!ENROLLABLE_BATCH_STATUSES.includes(batch.status)) {
        throw invalidField("batchId", "This batch is not accepting students");
      }
      if (!batch.enrollmentOpen) throw invalidField("batchId", "Enrollment is closed for this batch");
      if (batch.course.status !== CourseStatus.PUBLISHED) {
        throw invalidField("batchId", "The course of this batch is not published");
      }

      const existing = await tx.enrollment.findUnique({
        where: { studentId_batchId: { studentId: input.studentId, batchId: input.batchId } },
        select: { id: true, status: true },
      });
      if (existing && existing.status !== EnrollmentStatus.CANCELLED) {
        throw AppError.conflict("This student is already enrolled in this batch");
      }

      const taken = await tx.enrollment.count({
        where: { batchId: input.batchId, status: { in: OPEN_SEAT_STATUSES } },
      });
      if (batch.capacity !== null && taken >= batch.capacity) {
        throw AppError.conflict("This batch is full");
      }

      // The price is copied now, so later fee changes never alter what this student agreed to.
      const fee = batch.feePaiseOverride ?? batch.course.feePaise;
      const discountPaise = input.discountPaise ?? 0;
      if (discountPaise > fee) throw invalidField("discountPaise", "The discount cannot be more than the fee");

      const data = {
        status: input.status,
        feeAmountPaise: fee,
        discountPaise,
        discountReason: discountPaise > 0 ? (input.discountReason ?? null) : null,
        enrolledAt: new Date(),
        completedAt: null,
        cancelledAt: null,
        cancelReason: null,
      };

      return existing
        ? tx.enrollment.update({ where: { id: existing.id }, data, select: enrollmentSelect })
        : tx.enrollment.create({
            data: { studentId: input.studentId, batchId: input.batchId, ...data },
            select: enrollmentSelect,
          });
    });

    await writeAudit({
      actorId,
      action: "ENROLLMENT_CREATED",
      entityType: "Enrollment",
      entityId: row.id,
      metadata: { studentId: input.studentId, batchId: input.batchId, status: input.status },
      ipAddress,
    });

    return toDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw AppError.conflict("This student is already enrolled in this batch");
    throw error;
  }
}

export async function updateEnrollment(
  actorId: string,
  id: string,
  input: UpdateEnrollmentInput,
  ipAddress?: string,
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id },
    select: { id: true, status: true, feeAmountPaise: true, discountPaise: true },
  });
  if (!existing) throw AppError.notFound("Enrollment not found");

  if (existing.status !== EnrollmentStatus.PENDING && existing.status !== EnrollmentStatus.ACTIVE) {
    throw AppError.conflict("Only pending or active enrollments can be changed");
  }

  const discountPaise = input.discountPaise ?? existing.discountPaise;
  if (discountPaise > existing.feeAmountPaise) {
    throw invalidField("discountPaise", "The discount cannot be more than the fee");
  }

  const row = await prisma.enrollment.update({
    where: { id },
    data: { discountPaise, discountReason: discountPaise === 0 ? null : input.discountReason },
    select: enrollmentSelect,
  });

  await writeAudit({
    actorId,
    action: "ENROLLMENT_UPDATED",
    entityType: "Enrollment",
    entityId: id,
    metadata: { discountPaise },
    ipAddress,
  });

  return toDto(row);
}

export async function changeEnrollmentStatus(
  actorId: string,
  id: string,
  to: EnrollmentStatus,
  reason: string | undefined,
  ipAddress?: string,
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id },
    select: { id: true, status: true, batch: { select: { status: true } } },
  });
  if (!existing) throw AppError.notFound("Enrollment not found");
  if (existing.status === to) return getEnrollment(id);

  if (!TRANSITIONS[existing.status].includes(to)) {
    throw AppError.badRequest(`A ${existing.status.toLowerCase()} enrollment cannot be changed to ${to.toLowerCase()}`);
  }
  if (
    to === EnrollmentStatus.ACTIVE &&
    (existing.batch.status === BatchStatus.CANCELLED || existing.batch.status === BatchStatus.COMPLETED)
  ) {
    throw AppError.conflict("This batch is no longer running. Cancel the enrollment instead.");
  }

  const row = await prisma.enrollment.update({
    where: { id },
    data: {
      status: to,
      completedAt: to === EnrollmentStatus.COMPLETED ? new Date() : undefined,
      cancelledAt: to === EnrollmentStatus.CANCELLED ? new Date() : undefined,
      cancelReason: to === EnrollmentStatus.CANCELLED ? reason || null : undefined,
    },
    select: enrollmentSelect,
  });

  await writeAudit({
    actorId,
    action: "ENROLLMENT_STATUS_CHANGED",
    entityType: "Enrollment",
    entityId: id,
    metadata: { from: existing.status, to, reason: reason || null },
    ipAddress,
  });

  return toDto(row);
}
