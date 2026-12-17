import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import { isUniqueViolation } from "../../lib/prisma-errors";
import type { UpdateProfileInput } from "./profile.schemas";

const publicUser = {
  id: true,
  role: true,
  status: true,
  mustChangePassword: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  avatarUrl: true,
} as const;

const phoneTaken = () =>
  new AppError(409, "This phone number is already used by another account", "CONFLICT", [
    { path: "phone", message: "This phone number is already used by another account" },
  ]);

// A signed-in user may change only their own name and phone number.
export async function updateProfile(userId: string, input: UpdateProfileInput, ipAddress?: string) {
  const existing = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, email: true, phone: true },
  });
  if (!existing) throw AppError.notFound("Account not found");

  const nextPhone = input.phone === undefined ? existing.phone : input.phone;
  if (!existing.email && !nextPhone) {
    throw new AppError(400, "Keep a phone number so you can sign in", "VALIDATION_ERROR", [
      { path: "phone", message: "Keep a phone number so you can sign in" },
    ]);
  }

  if (nextPhone && nextPhone !== existing.phone) {
    const clash = await prisma.user.findFirst({
      where: { phone: nextPhone, NOT: { id: userId } },
      select: { id: true },
    });
    if (clash) throw phoneTaken();
  }

  const phoneChanged = input.phone !== undefined && input.phone !== existing.phone;

  try {
    const row = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        ...(phoneChanged ? { phoneVerifiedAt: null } : {}),
      },
      select: publicUser,
    });

    await writeAudit({
      actorId: userId,
      action: "PROFILE_UPDATED",
      entityType: "User",
      entityId: userId,
      metadata: { fields: Object.keys(input).join(",") },
      ipAddress,
    });

    return row;
  } catch (error) {
    if (isUniqueViolation(error)) throw phoneTaken();
    throw error;
  }
}
