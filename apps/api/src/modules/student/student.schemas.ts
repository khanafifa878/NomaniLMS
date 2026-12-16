import { z } from "zod";

export const listStudentCoursesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  categoryId: z.uuid().optional(),
});

export const studentEnrollSchema = z.object({ batchId: z.uuid("Choose a batch") });

export type ListStudentCoursesQuery = z.infer<typeof listStudentCoursesQuerySchema>;
