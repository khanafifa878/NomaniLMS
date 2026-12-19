import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { AppError } from "../../lib/app-error";
import { writeAudit } from "../../lib/audit";
import { prisma } from "../../lib/prisma";
import { EXTENSIONS, IMAGES_DIR, detectImageType } from "../uploads/uploads.routes";

const OWN_UPLOAD = /^\/api\/v1\/uploads\/images\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/;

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

// Only files this API saved itself are ever deleted.
async function removeOldFile(url: string | null): Promise<void> {
  const match = url ? OWN_UPLOAD.exec(url) : null;
  if (!match) return;
  try {
    await unlink(join(IMAGES_DIR, match[1]));
  } catch {
    // Already gone.
  }
}

export async function saveAvatar(userId: string, file: Buffer, ipAddress?: string) {
  const type = detectImageType(file);
  if (!type) throw new AppError(400, "Only JPG, PNG and WebP images are allowed", "VALIDATION_ERROR");

  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, avatarUrl: true },
  });
  if (!user) throw AppError.notFound("Account not found");

  const name = `${randomUUID()}${EXTENSIONS[type]}`;
  await writeFile(join(IMAGES_DIR, name), file);

  const row = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: `/api/v1/uploads/images/${name}` },
    select: publicUser,
  });
  await removeOldFile(user.avatarUrl);

  await writeAudit({ actorId: userId, action: "AVATAR_UPDATED", entityType: "User", entityId: userId, ipAddress });
  return row;
}

export async function clearAvatar(userId: string, ipAddress?: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, avatarUrl: true },
  });
  if (!user) throw AppError.notFound("Account not found");

  const row = await prisma.user.update({ where: { id: userId }, data: { avatarUrl: null }, select: publicUser });
  await removeOldFile(user.avatarUrl);

  await writeAudit({ actorId: userId, action: "AVATAR_REMOVED", entityType: "User", entityId: userId, ipAddress });
  return row;
}
