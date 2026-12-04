import { UserRole, UserStatus } from "../generated/prisma/client";
import { writeAudit } from "../lib/audit";
import { hashPassword } from "../lib/password";
import { prisma } from "../lib/prisma";
import { registerSchema } from "../modules/auth/auth.schemas";

async function main() {
  const input = registerSchema.parse({
    firstName: process.env.ADMIN_FIRST_NAME,
    lastName: process.env.ADMIN_LAST_NAME,
    email: process.env.ADMIN_EMAIL,
    phone: process.env.ADMIN_PHONE || undefined,
    password: process.env.ADMIN_PASSWORD,
  });

  if (input.password.length < 12) {
    throw new Error("Admin passwords must be at least 12 characters long.");
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        ...(input.email ? [{ email: input.email }] : []),
        ...(input.phone ? [{ phone: input.phone }] : []),
      ],
    },
    select: { id: true },
  });
  if (existing) {
    throw new Error("A user with this email or phone number already exists.");
  }

  const user = await prisma.user.create({
    data: {
      email: input.email ?? null,
      phone: input.phone ?? null,
      passwordHash: await hashPassword(input.password),
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      firstName: input.firstName,
      lastName: input.lastName,
    },
  });

  await writeAudit({
    action: "ADMIN_CREATED",
    entityType: "User",
    entityId: user.id,
    metadata: { via: "create-admin script" },
  });

  console.log(`Admin account created: ${user.email ?? user.phone} (id ${user.id})`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
