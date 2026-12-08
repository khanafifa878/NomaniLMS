import { z } from "zod";
import type { ManagedRole } from "./types";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[\d\s-]{10,15}$/;
const today = new Date().toISOString().slice(0, 10);

const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);
const optionalPhone = z
  .string()
  .trim()
  .refine((value) => value === "" || phonePattern.test(value), "Enter a valid phone number");

export const createUserFormSchema = z
  .object({
    firstName: z.string().trim().min(1, "Enter a first name").max(60, "Use 60 characters or fewer"),
    lastName: z.string().trim().min(1, "Enter a last name").max(60, "Use 60 characters or fewer"),
    email: z
      .string()
      .trim()
      .refine((value) => value === "" || emailPattern.test(value), "Enter a valid email address"),
    phone: optionalPhone,
    // Student details
    dateOfBirth: z
      .string()
      .refine((value) => value === "" || value <= today, "Date of birth cannot be in the future"),
    gender: z.enum(["", "MALE", "FEMALE", "OTHER"]),
    guardianName: text(100),
    guardianPhone: optionalPhone,
    addressLine: text(200),
    city: text(80),
    state: text(80),
    postalCode: text(12),
    // Teacher details
    qualification: text(200),
    specialization: text(200),
    experienceYears: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || (/^\d+$/.test(value) && Number(value) <= 70),
        "Enter a whole number from 0 to 70",
      ),
    joinedOn: z.string(),
    bio: text(2000),
  })
  .refine((values) => values.email !== "" || values.phone !== "", {
    message: "Provide an email or a phone number",
    path: ["email"],
  });

export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;

export const emptyFormValues: CreateUserFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  guardianName: "",
  guardianPhone: "",
  addressLine: "",
  city: "",
  state: "",
  postalCode: "",
  qualification: "",
  specialization: "",
  experienceYears: "",
  joinedOn: "",
  bio: "",
};

export const maxBirthDate = today;

// Empty fields are left out so the API only receives what was actually filled in.
const clean = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

export function buildCreatePayload(role: ManagedRole, values: CreateUserFormValues) {
  const identity = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: clean(values.email),
    phone: clean(values.phone),
  };

  if (role === "STUDENT") {
    return {
      role,
      ...identity,
      profile: {
        dateOfBirth: clean(values.dateOfBirth),
        gender: values.gender === "" ? undefined : values.gender,
        guardianName: clean(values.guardianName),
        guardianPhone: clean(values.guardianPhone),
        addressLine: clean(values.addressLine),
        city: clean(values.city),
        state: clean(values.state),
        postalCode: clean(values.postalCode),
      },
    };
  }

  return {
    role,
    ...identity,
    profile: {
      qualification: clean(values.qualification),
      specialization: clean(values.specialization),
      experienceYears:
        values.experienceYears.trim() === "" ? undefined : Number(values.experienceYears),
      joinedOn: clean(values.joinedOn),
      bio: clean(values.bio),
    },
  };
}
