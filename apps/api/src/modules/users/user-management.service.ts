import { UserRole, UserStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import {
  generateEmployeeCode,
  generateStudentCode,
  generateTemporaryPassword,
} from "../../lib/codes";
import { hashPassword } from "../../lib/password";
import { prisma } from "../../lib/prisma";
import type { CreateUserInput, SetStatusInput, UpdateUserInput } from "./user-management.schemas";

interface Meta {
  ipAddress?: string;
}

const userDetailSelect = {
  id: true,
  role: true,
  status: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  avatarUrl: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  studentProfile: true,
  teacherProfile: true,
} as const;

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

const identityConflict = () =>
  AppError.conflict("An account with this email or phone number already exists");

async function loadManageableUser(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, role: true, status: true, email: true, phone: true },
  });
  if (!user) throw AppError.notFound("User not found");
  if (user.role === UserRole.ADMIN) {
    throw AppError.forbidden("Admin accounts cannot be changed here");
  }
  return user;
}

export async function getUser(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: userDetailSelect,
  });
  if (!user) throw AppError.notFound("User not found");
  return user;
}

export async function createUser(actorId: string, input: CreateUserInput, meta: Meta) {
  const identityFilter = [
    ...(input.email ? [{ email: input.email }] : []),
    ...(input.phone ? [{ phone: input.phone }] : []),
  ];

  if (await prisma.user.findFirst({ where: { OR: identityFilter }, select: { id: true } })) {
    throw identityConflict();
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  const base = {
    email: input.email ?? null,
    phone: input.phone ?? null,
    passwordHash,
    status: UserStatus.ACTIVE,
    mustChangePassword: true,
    firstName: input.firstName,
    lastName: input.lastName,
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const user =
        input.role === "STUDENT"
          ? await prisma.user.create({
              data: {
                ...base,
                role: UserRole.STUDENT,
                studentProfile: { create: { studentCode: generateStudentCode(), ...input.profile } },
              },
              select: userDetailSelect,
            })
          : await prisma.user.create({
              data: {
                ...base,
                role: UserRole.TEACHER,
                teacherProfile: { create: { employeeCode: generateEmployeeCode(), ...input.profile } },
              },
              select: userDetailSelect,
            });

      await writeAudit({
        actorId,
        action: "USER_CREATED",
        entityType: "User",
        entityId: user.id,
        metadata: { role: user.role },
        ipAddress: meta.ipAddress,
      });

      return { user, temporaryPassword };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // Either the same email/phone was taken at the same moment, or the random code collided.
      if (await prisma.user.findFirst({ where: { OR: identityFilter }, select: { id: true } })) {
        throw identityConflict();
      }
    }
  }

  throw new AppError(500, "Could not create the account, please try again", "CREATE_USER_FAILED");
}

export async function updateUser(actorId: string, id: string, input: UpdateUserInput, meta: Meta) {
  const target = await loadManageableUser(id);

  const nextEmail = input.email === undefined ? target.email : input.email;
  const nextPhone = input.phone === undefined ? target.phone : input.phone;
  if (!nextEmail && !nextPhone) {
    throw AppError.badRequest("A user needs an email or a phone number");
  }

  const clashFilter = [
    ...(input.email ? [{ email: input.email }] : []),
    ...(input.phone ? [{ phone: input.phone }] : []),
  ];
  if (
    clashFilter.length > 0 &&
    (await prisma.user.findFirst({
      where: { OR: clashFilter, NOT: { id: target.id } },
      select: { id: true },
    }))
  ) {
    throw identityConflict();
  }

  const p = input.profile;
  const studentData = p && {
    dateOfBirth: p.dateOfBirth,
    gender: p.gender,
    guardianName: p.guardianName,
    guardianPhone: p.guardianPhone,
    addressLine: p.addressLine,
    city: p.city,
    state: p.state,
    postalCode: p.postalCode,
  };
  const teacherData = p && {
    qualification: p.qualification,
    specialization: p.specialization,
    bio: p.bio,
    experienceYears: p.experienceYears,
    joinedOn: p.joinedOn,
  };

  if (p && target.role === UserRole.STUDENT && Object.values(teacherData ?? {}).some((v) => v !== undefined)) {
    throw AppError.badRequest("Teacher profile fields cannot be set on a student");
  }
  if (p && target.role === UserRole.TEACHER && Object.values(studentData ?? {}).some((v) => v !== undefined)) {
    throw AppError.badRequest("Student profile fields cannot be set on a teacher");
  }

  try {
    await prisma.user.update({
      where: { id: target.id },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        ...(target.role === UserRole.STUDENT && studentData
          ? { studentProfile: { update: studentData } }
          : {}),
        ...(target.role === UserRole.TEACHER && teacherData
          ? { teacherProfile: { update: teacherData } }
          : {}),
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw identityConflict();
    throw error;
  }

  await writeAudit({
    actorId,
    action: "USER_UPDATED",
    entityType: "User",
    entityId: target.id,
    metadata: { fields: Object.keys(input).join(",") },
    ipAddress: meta.ipAddress,
  });

  return getUser(target.id);
}

export async function setUserStatus(actorId: string, id: string, input: SetStatusInput, meta: Meta) {
  const target = await loadManageableUser(id);
  if (target.status === input.status) return getUser(target.id);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: target.id }, data: { status: input.status } });
    if (input.status === UserStatus.SUSPENDED) {
      await tx.refreshToken.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  });

  await writeAudit({
    actorId,
    action: "USER_STATUS_CHANGED",
    entityType: "User",
    entityId: target.id,
    metadata: { from: target.status, to: input.status, reason: input.reason ?? null },
    ipAddress: meta.ipAddress,
  });

  return getUser(target.id);
}

export async function resetUserPassword(actorId: string, id: string, meta: Meta) {
  const target = await loadManageableUser(id);

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: { passwordHash, mustChangePassword: true },
    });
    await tx.refreshToken.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });

  await writeAudit({
    actorId,
    action: "USER_PASSWORD_RESET",
    entityType: "User",
    entityId: target.id,
    ipAddress: meta.ipAddress,
  });

  return { temporaryPassword };
}
