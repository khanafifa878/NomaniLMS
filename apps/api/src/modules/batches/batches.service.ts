import {
  BatchStatus,
  CourseStatus,
  DeliveryMode,
  EnrollmentStatus,
  UserStatus,
} from "../../generated/prisma/client";
import type { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { generateBatchCode } from "../../lib/codes";
import { prisma } from "../../lib/prisma";
import { isUniqueViolation } from "../../lib/prisma-errors";
import type {
  CreateBatchInput,
  ListBatchesQuery,
  SetTeachersInput,
  UpdateBatchInput,
} from "./batches.schemas";

// Seats are taken by pending and active enrollments.
const OPEN_SEAT_STATUSES: EnrollmentStatus[] = [EnrollmentStatus.PENDING, EnrollmentStatus.ACTIVE];

// A normal (mutable) array: "as const" below would make it read-only, which Prisma rejects.
const teacherOrder: Prisma.BatchTeacherOrderByWithRelationInput[] = [{ isPrimary: "desc" }, { assignedAt: "asc" }];

const batchSelect = {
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
  createdAt: true,
  updatedAt: true,
  course: {
    select: {
      id: true,
      title: true,
      status: true,
      feePaise: true,
      durationValue: true,
      durationUnit: true,
    },
  },
  center: { select: { id: true, name: true, code: true } },
  teachers: {
    orderBy: teacherOrder,
    select: {
      isPrimary: true,
      teacher: {
        select: {
          id: true,
          employeeCode: true,
          specialization: true,
          user: { select: { firstName: true, lastName: true } },
        },
      },
    },
  },
  _count: { select: { enrollments: { where: { status: { in: OPEN_SEAT_STATUSES } } } } },
} as const;

interface BatchRowLike {
  feePaiseOverride: number | null;
  course: { feePaise: number };
  teachers: {
    isPrimary: boolean;
    teacher: {
      id: string;
      employeeCode: string;
      specialization: string | null;
      user: { firstName: string; lastName: string };
    };
  }[];
  _count: { enrollments: number };
}

function toDto<T extends BatchRowLike>(row: T) {
  const { _count, teachers, ...rest } = row;
  return {
    ...rest,
    effectiveFeePaise: row.feePaiseOverride ?? row.course.feePaise,
    enrolledCount: _count.enrollments,
    teachers: teachers.map((item) => ({
      id: item.teacher.id,
      name: `${item.teacher.user.firstName} ${item.teacher.user.lastName}`,
      employeeCode: item.teacher.employeeCode,
      specialization: item.teacher.specialization,
      isPrimary: item.isPrimary,
    })),
  };
}

const TRANSITIONS: Record<BatchStatus, BatchStatus[]> = {
  UPCOMING: [BatchStatus.ONGOING, BatchStatus.CANCELLED],
  ONGOING: [BatchStatus.COMPLETED, BatchStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [BatchStatus.UPCOMING],
};

const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
const toDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const toDateString = (value: Date) => value.toISOString().slice(0, 10);

function invalidField(path: string, message: string) {
  return new AppError(400, "Request validation failed", "VALIDATION_ERROR", [{ path, message }]);
}

function assertDates(start: string, end: string | null | undefined): void {
  if (end && end < start) throw invalidField("endDate", "The end date cannot be before the start date");
}

async function resolveCenter(mode: DeliveryMode, centerId: string | null | undefined): Promise<string | null> {
  if (mode === DeliveryMode.ONLINE) return null;
  if (!centerId) throw invalidField("centerId", "Choose the center where classes are held");

  const center = await prisma.center.findUnique({ where: { id: centerId }, select: { isActive: true } });
  if (!center) throw invalidField("centerId", "Choose a valid center");
  if (!center.isActive) throw invalidField("centerId", "This center is inactive. Choose an active one.");
  return centerId;
}

async function assertNameFree(courseId: string, name: string, exceptId?: string): Promise<void> {
  const clash = await prisma.batch.findFirst({
    where: {
      courseId,
      deletedAt: null,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw invalidField("name", "This course already has a batch with this name");
}

export async function listBatches(query: ListBatchesQuery) {
  const { page, pageSize, search, status, courseId, mode } = query;

  const where = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(courseId ? { courseId } : {}),
    ...(mode ? { mode } : {}),
    ...(search
      ? {
          OR: [
            { name: contains(search) },
            { code: contains(search) },
            { course: { title: contains(search) } },
          ],
        }
      : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.batch.count({ where }),
    prisma.batch.findMany({
      where,
      orderBy: [{ startDate: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: batchSelect,
    }),
  ]);

  return {
    items: rows.map(toDto),
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}

export async function getBatch(id: string) {
  const row = await prisma.batch.findFirst({ where: { id, deletedAt: null }, select: batchSelect });
  if (!row) throw AppError.notFound("Batch not found");
  return toDto(row);
}

export async function listTeacherOptions() {
  const rows = await prisma.teacherProfile.findMany({
    where: { user: { status: UserStatus.ACTIVE, deletedAt: null } },
    orderBy: [{ user: { firstName: "asc" } }, { user: { lastName: "asc" } }],
    select: {
      id: true,
      employeeCode: true,
      specialization: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: `${row.user.firstName} ${row.user.lastName}`,
    employeeCode: row.employeeCode,
    specialization: row.specialization,
  }));
}

export async function createBatch(actorId: string, input: CreateBatchInput, ipAddress?: string) {
  const course = await prisma.course.findFirst({
    where: { id: input.courseId, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!course) throw invalidField("courseId", "Choose a valid course");
  if (course.status === CourseStatus.ARCHIVED) {
    throw invalidField("courseId", "Archived courses cannot get new batches");
  }

  await assertNameFree(input.courseId, input.name);
  assertDates(input.startDate, input.endDate);
  const centerId = await resolveCenter(input.mode, input.centerId);

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const row = await prisma.batch.create({
        data: {
          courseId: input.courseId,
          centerId,
          code: generateBatchCode(),
          name: input.name,
          mode: input.mode,
          startDate: toDate(input.startDate),
          endDate: input.endDate ? toDate(input.endDate) : null,
          capacity: input.capacity ?? null,
          feePaiseOverride: input.feePaiseOverride ?? null,
          scheduleNotes: input.scheduleNotes ?? null,
        },
        select: batchSelect,
      });

      await writeAudit({
        actorId,
        action: "BATCH_CREATED",
        entityType: "Batch",
        entityId: row.id,
        metadata: { name: row.name, code: row.code },
        ipAddress,
      });

      return toDto(row);
    } catch (error) {
      // A clash on the random code is retried. Anything else is a real failure.
      if (!isUniqueViolation(error)) throw error;
    }
  }

  throw new AppError(500, "Could not create the batch, please try again", "CREATE_BATCH_FAILED");
}

export async function updateBatch(actorId: string, id: string, input: UpdateBatchInput, ipAddress?: string) {
  const existing = await prisma.batch.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      courseId: true,
      name: true,
      status: true,
      mode: true,
      centerId: true,
      startDate: true,
      endDate: true,
      _count: { select: { enrollments: { where: { status: { in: OPEN_SEAT_STATUSES } } } } },
    },
  });
  if (!existing) throw AppError.notFound("Batch not found");

  if (existing.status === BatchStatus.CANCELLED) throw AppError.conflict("Reopen this batch before editing it");
  if (existing.status === BatchStatus.COMPLETED) throw AppError.conflict("Completed batches cannot be edited");

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    await assertNameFree(existing.courseId, input.name, id);
  }

  const nextStart = input.startDate ?? toDateString(existing.startDate);
  const nextEnd =
    input.endDate === undefined ? (existing.endDate ? toDateString(existing.endDate) : null) : input.endDate;
  assertDates(nextStart, nextEnd);

  if (typeof input.capacity === "number" && input.capacity < existing._count.enrollments) {
    throw invalidField(
      "capacity",
      `${existing._count.enrollments} seats are already taken. Choose at least ${existing._count.enrollments}.`,
    );
  }

  const nextMode = input.mode ?? existing.mode;
  const nextCenterId = input.centerId === undefined ? existing.centerId : input.centerId;
  const touchesLocation = input.mode !== undefined || input.centerId !== undefined;
  const centerId = touchesLocation ? await resolveCenter(nextMode, nextCenterId) : undefined;

  const row = await prisma.batch.update({
    where: { id },
    data: {
      name: input.name,
      mode: input.mode,
      centerId,
      startDate: input.startDate ? toDate(input.startDate) : undefined,
      endDate: input.endDate === undefined ? undefined : input.endDate ? toDate(input.endDate) : null,
      capacity: input.capacity,
      feePaiseOverride: input.feePaiseOverride,
      scheduleNotes: input.scheduleNotes,
    },
    select: batchSelect,
  });

  await writeAudit({
    actorId,
    action: "BATCH_UPDATED",
    entityType: "Batch",
    entityId: id,
    metadata: { fields: Object.keys(input).join(",") },
    ipAddress,
  });

  return toDto(row);
}

export async function changeBatchStatus(
  actorId: string,
  id: string,
  to: BatchStatus,
  reason: string | undefined,
  ipAddress?: string,
) {
  const batch = await prisma.batch.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!batch) throw AppError.notFound("Batch not found");
  if (batch.status === to) return getBatch(id);

  if (!TRANSITIONS[batch.status].includes(to)) {
    throw AppError.badRequest(`A ${batch.status.toLowerCase()} batch cannot be changed to ${to.toLowerCase()}`);
  }

  const closing = to === BatchStatus.COMPLETED || to === BatchStatus.CANCELLED;

  await prisma.batch.update({
    where: { id },
    data: { status: to, ...(closing ? { enrollmentOpen: false } : {}) },
  });

  await writeAudit({
    actorId,
    action: "BATCH_STATUS_CHANGED",
    entityType: "Batch",
    entityId: id,
    metadata: { from: batch.status, to, reason: reason || null },
    ipAddress,
  });

  return getBatch(id);
}

export async function setEnrollmentOpen(actorId: string, id: string, open: boolean, ipAddress?: string) {
  const batch = await prisma.batch.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, status: true, enrollmentOpen: true },
  });
  if (!batch) throw AppError.notFound("Batch not found");

  if (open && batch.status !== BatchStatus.UPCOMING && batch.status !== BatchStatus.ONGOING) {
    throw AppError.conflict("Enrollment can only be opened for upcoming or ongoing batches");
  }
  if (batch.enrollmentOpen === open) return getBatch(id);

  await prisma.batch.update({ where: { id }, data: { enrollmentOpen: open } });

  await writeAudit({
    actorId,
    action: "BATCH_ENROLLMENT_TOGGLED",
    entityType: "Batch",
    entityId: id,
    metadata: { open },
    ipAddress,
  });

  return getBatch(id);
}

export async function setBatchTeachers(actorId: string, id: string, input: SetTeachersInput, ipAddress?: string) {
  const batch = await prisma.batch.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, teachers: { select: { teacherId: true } } },
  });
  if (!batch) throw AppError.notFound("Batch not found");

  const list = input.teachers.map((item) => ({ ...item }));
  const primaries = list.filter((item) => item.isPrimary).length;
  if (primaries > 1) throw invalidField("teachers", "Choose only one primary teacher");
  if (list.length > 0 && primaries === 0 && list[0]) list[0].isPrimary = true;

  // Only newly added teachers must be active, so an already assigned teacher is never dropped by accident.
  const alreadyAssigned = new Set(batch.teachers.map((item) => item.teacherId));
  const newIds = list.map((item) => item.teacherId).filter((teacherId) => !alreadyAssigned.has(teacherId));
  if (newIds.length > 0) {
    const available = await prisma.teacherProfile.count({
      where: { id: { in: newIds }, user: { status: UserStatus.ACTIVE, deletedAt: null } },
    });
    if (available !== newIds.length) {
      throw invalidField("teachers", "One or more teachers are not available. Refresh and try again.");
    }
  }

  await prisma.$transaction([
    prisma.batchTeacher.deleteMany({ where: { batchId: id } }),
    prisma.batchTeacher.createMany({
      data: list.map((item) => ({ batchId: id, teacherId: item.teacherId, isPrimary: item.isPrimary })),
    }),
  ]);

  await writeAudit({
    actorId,
    action: "BATCH_TEACHERS_UPDATED",
    entityType: "Batch",
    entityId: id,
    metadata: { teachers: list.length },
    ipAddress,
  });

  return getBatch(id);
}

export async function deleteBatch(actorId: string, id: string, ipAddress?: string) {
  const batch = await prisma.batch.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, name: true, code: true, status: true, _count: { select: { enrollments: true } } },
  });
  if (!batch) throw AppError.notFound("Batch not found");

  if (batch._count.enrollments > 0) {
    throw AppError.conflict("This batch has enrollments, so it cannot be deleted. Cancel it instead.");
  }
  if (batch.status === BatchStatus.ONGOING || batch.status === BatchStatus.COMPLETED) {
    throw AppError.conflict("Only upcoming or cancelled batches can be deleted");
  }

  await prisma.batch.delete({ where: { id } });

  await writeAudit({
    actorId,
    action: "BATCH_DELETED",
    entityType: "Batch",
    entityId: id,
    metadata: { name: batch.name, code: batch.code },
    ipAddress,
  });
}
