import { z } from "zod";
import { phoneSchema } from "../auth/auth.schemas";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .transform((value) => (value === "" ? null : value))
    .nullable();

export const createCenterSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(100, "Use 100 characters or fewer"),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,12}$/, "Use 2 to 12 letters, numbers or hyphens"),
  addressLine: optionalText(200).optional(),
  city: optionalText(80).optional(),
  state: optionalText(80).optional(),
  postalCode: optionalText(12).optional(),
  phone: phoneSchema.nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateCenterSchema = createCenterSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export type CreateCenterInput = z.infer<typeof createCenterSchema>;
export type UpdateCenterInput = z.infer<typeof updateCenterSchema>;
