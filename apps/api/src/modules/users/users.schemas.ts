import { z } from "zod";
import { UserRole, UserStatus } from "../../generated/prisma/client";

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  role: z.enum(UserRole).optional(),
  status: z.enum(UserStatus).optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
