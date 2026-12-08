import { emptyFormValues } from "./create-user-form";
import type { CreateUserFormValues } from "./create-user-form";
import type { ManagedRole, UserDetail } from "./types";

// A date from the API looks like 2012-05-10T00:00:00.000Z. The date input needs 2012-05-10.
const dateOnly = (value: string | null | undefined): string => (value ? value.slice(0, 10) : "");

export function toFormValues(user: UserDetail): CreateUserFormValues {
  const student = user.studentProfile;
  const teacher = user.teacherProfile;

  return {
    ...emptyFormValues,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email ?? "",
    phone: user.phone ?? "",
    dateOfBirth: dateOnly(student?.dateOfBirth),
    gender: student?.gender ?? "",
    guardianName: student?.guardianName ?? "",
    guardianPhone: student?.guardianPhone ?? "",
    addressLine: student?.addressLine ?? "",
    city: student?.city ?? "",
    state: student?.state ?? "",
    postalCode: student?.postalCode ?? "",
    qualification: teacher?.qualification ?? "",
    specialization: teacher?.specialization ?? "",
    experienceYears:
      teacher?.experienceYears === null || teacher?.experienceYears === undefined
        ? ""
        : String(teacher.experienceYears),
    joinedOn: dateOnly(teacher?.joinedOn),
    bio: teacher?.bio ?? "",
  };
}

// Empty fields are sent as null so that clearing a field really clears it.
const orNull = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

export function buildUpdatePayload(role: ManagedRole, values: CreateUserFormValues) {
  const identity = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: orNull(values.email),
    phone: orNull(values.phone),
  };

  if (role === "STUDENT") {
    return {
      ...identity,
      profile: {
        dateOfBirth: orNull(values.dateOfBirth),
        gender: values.gender === "" ? null : values.gender,
        guardianName: orNull(values.guardianName),
        guardianPhone: orNull(values.guardianPhone),
        addressLine: orNull(values.addressLine),
        city: orNull(values.city),
        state: orNull(values.state),
        postalCode: orNull(values.postalCode),
      },
    };
  }

  return {
    ...identity,
    profile: {
      qualification: orNull(values.qualification),
      specialization: orNull(values.specialization),
      experienceYears: values.experienceYears.trim() === "" ? null : Number(values.experienceYears),
      joinedOn: orNull(values.joinedOn),
      bio: orNull(values.bio),
    },
  };
}
