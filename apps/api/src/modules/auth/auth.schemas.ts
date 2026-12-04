import { z } from "zod";

export function normalizePhone(value: string): string {
  const cleaned = value.replace(/[\s-]/g, "");
  return /^[6-9]\d{9}$/.test(cleaned) ? `+91${cleaned}` : cleaned;
}

export const nameSchema = z.string().trim().min(1, "Required").max(60, "Must be 60 characters or fewer");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\+[1-9]\d{9,14}$/, "Enter a valid phone number"));

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be 128 characters or fewer")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export const registerSchema = z
  .object({
    firstName: nameSchema,
    lastName: nameSchema,
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    password: passwordSchema,
    deviceName: z.string().trim().max(100).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: "Provide an email or a phone number",
    path: ["email"],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your email or phone number").max(254),
  password: z.string().min(1, "Enter your password").max(128),
  deviceName: z.string().trim().max(100).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
