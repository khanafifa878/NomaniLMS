import { z } from "zod";
import { DuaCategoryKind } from "../../generated/prisma/client";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .transform((value) => (value === "" ? null : value))
    .nullable();

const nothingToUpdate = { message: "Nothing to update" };

export const createDuaCategorySchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(80, "Use 80 characters or fewer"),
  nameUrdu: optionalText(80).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
  kind: z.enum(DuaCategoryKind).optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
});

export const updateDuaCategorySchema = createDuaCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, nothingToUpdate);

export const createDuaSchema = z.object({
  categoryId: z.uuid("Choose a category"),
  title: z.string().trim().min(2, "Enter at least 2 characters").max(160, "Use 160 characters or fewer"),
  titleUrdu: optionalText(160).optional(),
  arabic: z.string().trim().min(1, "Enter the Arabic text").max(5000, "Use 5000 characters or fewer"),
  transliteration: optionalText(3000).optional(),
  translationUrdu: optionalText(3000).optional(),
  translationEnglish: optionalText(3000).optional(),
  reference: optionalText(300).optional(),
  virtue: optionalText(1000).optional(),
  repeatCount: z.number().int().min(1, "Must be at least 1").max(1000, "Must be 1000 or less").optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  isPublished: z.boolean().optional(),
  featuredOn: z.iso.date("Enter a valid date").nullable().optional(),
});

export const updateDuaSchema = createDuaSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, nothingToUpdate);

export const duaReviewSchema = z.object({ reviewed: z.boolean() });

export const listDuasQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  categoryId: z.uuid().optional(),
  published: z.enum(["true", "false"]).optional(),
});

export const studentDuasQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  categoryId: z.uuid().optional(),
  favorites: z.enum(["true"]).optional(),
});

export type CreateDuaCategoryInput = z.infer<typeof createDuaCategorySchema>;
export type UpdateDuaCategoryInput = z.infer<typeof updateDuaCategorySchema>;
export type CreateDuaInput = z.infer<typeof createDuaSchema>;
export type UpdateDuaInput = z.infer<typeof updateDuaSchema>;
export type ListDuasQuery = z.infer<typeof listDuasQuerySchema>;
export type StudentDuasQuery = z.infer<typeof studentDuasQuerySchema>;