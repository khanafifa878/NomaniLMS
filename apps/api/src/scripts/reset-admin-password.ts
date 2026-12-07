import { UserRole } from "../generated/prisma/client";
import { writeAudit } from "../lib/audit";
import { hashPassword } from "../lib/password";
import { prisma } from "../lib/prisma";
import { passwordSchema } from "../modules/auth/auth.schemas";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("ADMIN_EMAIL is required.");

  const password = passwordSchema.parse(process.env.ADMIN_PASSWORD);
  if (password.length < 12) {
    throw new Error("Admin passwords must be at least 12 characters long.");
  }

  const user = await prisma.user.findFirst({
    where: { email, role: UserRole.ADMIN, deletedAt: null },
    select: { id: true },
  });
  if (!user) throw new Error("No admin account found with that email.");

  const passwordHash = await hashPassword(password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, mustChangePassword: false },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await writeAudit({
    action: "ADMIN_PASSWORD_RESET_SCRIPT",
    entityType: "User",
    entityId: user.id,
    metadata: { via: "reset-admin-password script" },
  });

  console.log(`Password reset for ${email}. All existing sessions were ended.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
