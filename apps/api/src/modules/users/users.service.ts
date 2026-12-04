import { prisma } from "../../lib/prisma";
import type { ListUsersQuery } from "./users.schemas";

const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });

export async function listUsers(query: ListUsersQuery) {
  const { page, pageSize, role, status, search } = query;

  const where = {
    deletedAt: null,
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { firstName: contains(search) },
            { lastName: contains(search) },
            { email: contains(search) },
            { phone: contains(search) },
          ],
        }
      : {}),
  };

  const [total, items] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        role: true,
        status: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        lastLoginAt: true,
        createdAt: true,
        studentProfile: { select: { studentCode: true } },
        teacherProfile: { select: { employeeCode: true } },
      },
    }),
  ]);

  return {
    items,
    pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}
