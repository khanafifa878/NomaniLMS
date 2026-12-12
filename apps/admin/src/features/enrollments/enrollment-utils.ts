import type { EnrollmentStatus } from "./types";

export const ENROLLMENT_STATUS_OPTIONS: { value: EnrollmentStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const FEE_PATTERN = /^\d{1,7}(\.\d{1,2})?$/;

export function seatsLeftLabel(seatsLeft: number | null): string {
  if (seatsLeft === null) return "no seat limit";
  if (seatsLeft === 0) return "full";
  return `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`;
}
