import { UserRole } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { hashPassword, verifyPassword } from "../../lib/password";
import { prisma } from "../../lib/prisma";
import { issueSession } from "./auth.service";
import type { SessionMeta } from "./auth.service";

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  meta: SessionMeta,
) {
  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!user) throw AppError.unauthorized();

  if (!(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new AppError(400, "Your current password is incorrect", "INVALID_CURRENT_PASSWORD");
  }
  if (currentPassword === newPassword) {
    throw AppError.badRequest("Choose a new password that is different from the current one");
  }
  if (user.role !== UserRole.STUDENT && newPassword.length < 12) {
    throw AppError.badRequest("Staff passwords must be at least 12 characters long");
  }

  const newHash = await hashPassword(newPassword);

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash, mustChangePassword: false },
    });
    // End every existing session, including other devices.
    await tx.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return saved;
  });

  await writeAudit({
    actorId: user.id,
    action: "AUTH_PASSWORD_CHANGED",
    entityType: "User",
    entityId: user.id,
    ipAddress: meta.ipAddress,
  });

  // Keep the current device signed in with a fresh session.
  return issueSession(updated, meta);
}
