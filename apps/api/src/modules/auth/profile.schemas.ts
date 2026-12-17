import { z } from "zod";
import { nameSchema, phoneSchema } from "./auth.schemas";

export const updateProfileSchema = z
  .object({
    firstName: nameSchema.optional(),
    lastName: nameSchema.optional(),
    phone: phoneSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
