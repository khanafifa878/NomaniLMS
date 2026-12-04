import { z } from "zod";
import { Gender } from "../../generated/prisma/client";
import { emailSchema, nameSchema, phoneSchema } from "../auth/auth.schemas";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();

const optionalDate = z.iso
  .date()
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .nullable()
  .optional();

const studentFields = {
  dateOfBirth: optionalDate,
  gender: z.enum(Gender).nullable().optional(),
  guardianName: optionalText(100),
  guardianPhone: phoneSchema.nullable().optional(),
  addressLine: optionalText(200),
  city: optionalText(80),
  state: optionalText(80),
  postalCode: optionalText(12),
};

const teacherFields = {
  qualification: optionalText(200),
  specialization: optionalText(200),
  bio: optionalText(2000),
  experienceYears: z.number().int().min(0).max(70).nullable().optional(),
  joinedOn: optionalDate,
};

const identityFields = {
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
};

export const createUserSchema = z
  .discriminatedUnion("role", [
    z.object({
      role: z.literal("STUDENT"),
      ...identityFields,
      profile: z.strictObject(studentFields).optional(),
    }),
    z.object({
      role: z.literal("TEACHER"),
      ...identityFields,
      profile: z.strictObject(teacherFields).optional(),
    }),
  ])
  .refine((data) => Boolean(data.email || data.phone), {
    message: "Provide an email or a phone number",
    path: ["email"],
  });

export const updateUserSchema = z
  .object({
    firstName: nameSchema.optional(),
    lastName: nameSchema.optional(),
    email: emailSchema.nullable().optional(),
    phone: phoneSchema.nullable().optional(),
    profile: z.strictObject({ ...studentFields, ...teacherFields }).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "Nothing to update" });

export const setStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().max(300).optional(),
});

export const idParamSchema = z.object({ id: z.uuid() });

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type SetStatusInput = z.infer<typeof setStatusSchema>;
