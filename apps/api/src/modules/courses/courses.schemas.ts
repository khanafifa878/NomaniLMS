import { z } from "zod";
import { CourseLevel, CourseStatus, DurationUnit } from "../../generated/prisma/client";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .transform((value) => (value === "" ? null : value))
    .nullable();

export const createCourseSchema = z.object({
  title: z.string().trim().min(3, "Enter at least 3 characters").max(120, "Use 120 characters or fewer"),
  categoryId: z.uuid("Choose a category"),
  shortDescription: optionalText(200).optional(),
  description: optionalText(5000).optional(),
  level: z.enum(CourseLevel).optional(),
  language: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z]{2,3}$/, "Use a language code such as en or ur")
    .optional(),
  durationValue: z.number().int().min(1, "Must be at least 1").max(3650, "Must be 3650 or less"),
  durationUnit: z.enum(DurationUnit),
  feePaise: z.number().int().min(0, "The fee cannot be negative").max(100_000_000, "The fee is too large"),
  isFeatured: z.boolean().optional(),
});

export const updateCourseSchema = createCourseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export const courseStatusSchema = z.object({ status: z.enum(CourseStatus) });

export const listCoursesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  status: z.enum(CourseStatus).optional(),
  categoryId: z.uuid().optional(),
});

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type ListCoursesQuery = z.infer<typeof listCoursesQuerySchema>;
