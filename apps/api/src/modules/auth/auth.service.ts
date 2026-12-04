import { randomInt } from "node:crypto";
import { UserRole, UserStatus } from "../../generated/prisma/client";
import type { User } from "../../generated/prisma/client";
import { env } from "../../config/env";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { hashPassword, verifyPassword } from "../../lib/password";
import { prisma } from "../../lib/prisma";
import { generateRefreshToken, signAccessToken } from "../../lib/tokens";
import { normalizePhone } from "./auth.schemas";
import type { LoginInput, RegisterInput } from "./auth.schemas";

export interface SessionMeta {
  ipAddress?: string;
  userAgent?: string;
  deviceName?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toPublicUser(user: User) {
  return {
    id: user.id,
    role: user.role,
    status: user.status,
    mustChangePassword: user.mustChangePassword,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function generateStudentCode(): string {
  const year = String(new Date().getFullYear()).slice(-2);
  return `NIS-${year}-${randomInt(100000, 1000000)}`;
}

// Used to keep login timing the same when the account does not exist.
let dummyHash: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("not-a-real-password");
  return dummyHash;
}

export async function issueSession(user: User, meta: SessionMeta) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refresh = generateRefreshToken();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: refresh.tokenHash,
      deviceName: meta.deviceName ?? null,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
      ipAddress: meta.ipAddress ?? null,
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * DAY_MS),
    },
  });

  return {
    user: toPublicUser(user),
    accessToken,
    refreshToken: refresh.token,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  };
}

export async function registerStudent(input: RegisterInput, meta: SessionMeta) {
  const identityFilter = [
    ...(input.email ? [{ email: input.email }] : []),
    ...(input.phone ? [{ phone: input.phone }] : []),
  ];
  const conflict = () =>
    AppError.conflict("An account with this email or phone number already exists");

  if (await prisma.user.findFirst({ where: { OR: identityFilter }, select: { id: true } })) {
    throw conflict();
  }

  const passwordHash = await hashPassword(input.password);

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const user = await prisma.user.create({
        data: {
          email: input.email ?? null,
          phone: input.phone ?? null,
          passwordHash,
          role: UserRole.STUDENT,
          status: UserStatus.ACTIVE,
          firstName: input.firstName,
          lastName: input.lastName,
          studentProfile: { create: { studentCode: generateStudentCode() } },
        },
      });

      await writeAudit({
        actorId: user.id,
        action: "AUTH_REGISTER",
        entityType: "User",
        entityId: user.id,
        ipAddress: meta.ipAddress,
      });

      return await issueSession(user, meta);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // Either someone registered with the same email/phone at the same moment,
      // or the random student code collided. Tell them apart, then retry if needed.
      if (await prisma.user.findFirst({ where: { OR: identityFilter }, select: { id: true } })) {
        throw conflict();
      }
    }
  }

  throw new AppError(500, "Could not create the account, please try again", "REGISTRATION_FAILED");
}

export async function login(input: LoginInput, meta: SessionMeta) {
  const where = input.identifier.includes("@")
    ? { email: input.identifier.toLowerCase() }
    : { phone: normalizePhone(input.identifier) };

  const user = await prisma.user.findFirst({ where: { ...where, deletedAt: null } });
  const passwordOk = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), input.password);

  if (!user || !passwordOk) {
    await writeAudit({
      action: "AUTH_LOGIN_FAILED",
      entityType: "User",
      entityId: user?.id ?? null,
      ipAddress: meta.ipAddress,
    });
    throw AppError.unauthorized("Invalid email, phone number or password");
  }

  if (user.status === UserStatus.SUSPENDED) {
    throw AppError.forbidden("This account has been suspended. Please contact the institute.");
  }
  if (user.status !== UserStatus.ACTIVE) {
    throw AppError.forbidden("This account is not active yet.");
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await writeAudit({
    actorId: user.id,
    action: "AUTH_LOGIN",
    entityType: "User",
    entityId: user.id,
    ipAddress: meta.ipAddress,
  });

  return issueSession(updated, meta);
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    include: {
      studentProfile: { select: { studentCode: true } },
      teacherProfile: { select: { employeeCode: true } },
    },
  });

  if (!user) throw AppError.notFound("User not found");

  return {
    ...toPublicUser(user),
    studentCode: user.studentProfile?.studentCode ?? null,
    employeeCode: user.teacherProfile?.employeeCode ?? null,
  };
}
