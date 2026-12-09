import type { CourseLevel, DurationUnit } from "./types";

export const LEVEL_OPTIONS: { value: CourseLevel; label: string }[] = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

export const UNIT_OPTIONS: { value: DurationUnit; label: string }[] = [
  { value: "DAYS", label: "Days" },
  { value: "WEEKS", label: "Weeks" },
  { value: "MONTHS", label: "Months" },
];

export const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "ur", label: "Urdu" },
  { value: "ar", label: "Arabic" },
  { value: "hi", label: "Hindi" },
  { value: "mr", label: "Marathi" },
  { value: "gu", label: "Gujarati" },
] as const;

export function levelLabel(level: CourseLevel): string {
  return LEVEL_OPTIONS.find((option) => option.value === level)?.label ?? level;
}

export function languageLabel(code: string): string {
  return LANGUAGE_OPTIONS.find((option) => option.value === code)?.label ?? code.toUpperCase();
}

const UNIT_NAMES: Record<DurationUnit, [string, string]> = {
  DAYS: ["day", "days"],
  WEEKS: ["week", "weeks"],
  MONTHS: ["month", "months"],
};

export function formatDuration(value: number, unit: DurationUnit): string {
  return `${value} ${UNIT_NAMES[unit][value === 1 ? 0 : 1]}`;
}

export function formatFee(paise: number): string {
  if (paise === 0) return "Free";
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function rupeesToPaise(value: string): number {
  return Math.round(Number(value) * 100);
}

export function paiseToRupees(paise: number): string {
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}
