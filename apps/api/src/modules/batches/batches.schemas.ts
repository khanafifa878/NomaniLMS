import { z } from "zod";
import { BatchStatus, DeliveryMode } from "../../generated/prisma/client";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .transform((value) => (value === "" ? null : value))
    .nullable();

const batchFields = z.object({
  courseId: z.uuid("Choose a course"),
  name: z.string().trim().min(3, "Enter at least 3 characters").max(100, "Use 100 characters or fewer"),
  mode: z.enum(DeliveryMode),
  centerId: z.uuid("Choose a valid center").nullable().optional(),
  startDate: z.iso.date("Enter a valid start date"),
  endDate: z.iso.date("Enter a valid end date").nullable().optional(),
  capacity: z.number().int().min(1, "Must be at least 1").max(1000, "Must be 1000 or less").nullable().optional(),
  feePaiseOverride: z
    .number()
    .int()
    .min(0, "The fee cannot be negative")
    .max(100_000_000, "The fee is too large")
    .nullable()
    .optional(),
  scheduleNotes: optionalText(1000).optional(),
});

export const createBatchSchema = batchFields;

export const updateBatchSchema = batchFields
  .omit({ courseId: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export const batchStatusSchema = z.object({
  status: z.enum(BatchStatus),
  reason: z.string().trim().max(300, "Use 300 characters or fewer").optional(),
});

export const enrollmentToggleSchema = z.object({ open: z.boolean() });

export const setTeachersSchema = z.object({
  teachers: z
    .array(z.object({ teacherId: z.uuid(), isPrimary: z.boolean() }))
    .max(10, "At most 10 teachers per batch")
    .refine((list) => new Set(list.map((item) => item.teacherId)).size === list.length, {
      message: "A teacher can only be added once",
    }),
});

export const listBatchesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  status: z.enum(BatchStatus).optional(),
  courseId: z.uuid().optional(),
  mode: z.enum(DeliveryMode).optional(),
});

export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
export type SetTeachersInput = z.infer<typeof setTeachersSchema>;
export type ListBatchesQuery = z.infer<typeof listBatchesQuerySchema>;
