import { z } from "zod";
import { EnrollmentStatus } from "../../generated/prisma/client";

const reasonText = z
  .string()
  .trim()
  .max(300, "Use 300 characters or fewer")
  .transform((value) => (value === "" ? null : value))
  .nullable();

const discount = z
  .number()
  .int()
  .min(0, "The discount cannot be negative")
  .max(100_000_000, "The discount is too large");

export const createEnrollmentSchema = z.object({
  studentId: z.uuid("Choose a student"),
  batchId: z.uuid("Choose a batch"),
  status: z.enum(["ACTIVE", "PENDING"]).default("ACTIVE"),
  discountPaise: discount.optional(),
  discountReason: reasonText.optional(),
});

export const updateEnrollmentSchema = z
  .object({
    discountPaise: discount.optional(),
    discountReason: reasonText.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export const enrollmentStatusSchema = z.object({
  status: z.enum(["ACTIVE", "CANCELLED", "COMPLETED"]),
  reason: z.string().trim().max(300, "Use 300 characters or fewer").optional(),
});

export const listEnrollmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  status: z.enum(EnrollmentStatus).optional(),
  batchId: z.uuid().optional(),
  studentId: z.uuid().optional(),
});

export const studentOptionsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  batchId: z.uuid().optional(),
});

export const batchOptionsQuerySchema = z.object({ studentId: z.uuid().optional() });

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;
export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentSchema>;
export type ListEnrollmentsQuery = z.infer<typeof listEnrollmentsQuerySchema>;
