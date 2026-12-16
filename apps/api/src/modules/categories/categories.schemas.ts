import { z } from "zod";
import { imageUrlSchema } from "../../lib/image-url";

const name = z
  .string()
  .trim()
  .min(2, "Enter at least 2 characters")
  .max(80, "Use 80 characters or fewer");

const description = z
  .string()
  .trim()
  .max(500, "Use 500 characters or fewer")
  .transform((value) => (value === "" ? null : value))
  .nullable();

export const createCategorySchema = z.object({
  name,
  description: description.optional(),
  imageUrl: imageUrlSchema.optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
