import { UserStatus } from "../../generated/prisma/client";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import { hashToken } from "../../lib/tokens";
import { issueSession } from "./auth.service";
import type { SessionMeta } from "./auth.service";

const invalidSession = () =>
  new AppError(401, "Your session has expired. Please log in again.", "INVALID_REFRESH_TOKEN");

export async function refreshSession(refreshToken: string, meta: SessionMeta) {
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(refreshToken) },
    include: { user: true },
  });
  if (!stored) throw invalidSession();

  if (stored.revokedAt) {
    // A revoked token being used again may mean it was stolen: end every session for this user.
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await writeAudit({
      actorId: stored.userId,
      action: "AUTH_REFRESH_REUSE_DETECTED",
      entityType: "User",
      entityId: stored.userId,
      ipAddress: meta.ipAddress,
    });
    throw invalidSession();
  }

  if (stored.expiresAt <= new Date()) throw invalidSession();
  if (stored.user.deletedAt || stored.user.status !== UserStatus.ACTIVE) throw invalidSession();

  // Claim the token atomically so two simultaneous requests cannot both succeed.
  const claimed = await prisma.refreshToken.updateMany({
    where: { id: stored.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (claimed.count === 0) throw invalidSession();

  return issueSession(stored.user, {
    ...meta,
    deviceName: meta.deviceName ?? stored.deviceName ?? undefined,
  });
}

export async function logout(refreshToken: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function logoutAll(userId: string, meta: SessionMeta): Promise<void> {
  const result = await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await writeAudit({
    actorId: userId,
    action: "AUTH_LOGOUT_ALL",
    entityType: "User",
    entityId: userId,
    metadata: { sessionsRevoked: result.count },
    ipAddress: meta.ipAddress,
  });
}
