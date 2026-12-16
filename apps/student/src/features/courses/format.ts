import type { CourseLevel, DurationUnit } from "./types";

// Indian digit grouping: 1,50,000
export function formatFee(paise: number): string {
  if (paise <= 0) return "Free";
  const rupees = String(Math.floor(paise / 100));
  const rest = paise % 100;
  const last3 = rupees.slice(-3);
  const head = rupees.slice(0, -3);
  const grouped = head ? `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
  return `\u20B9${grouped}${rest ? `.${String(rest).padStart(2, "0")}` : ""}`;
}

export function formatDuration(value: number, unit: DurationUnit): string {
  const word = unit.toLowerCase().slice(0, -1);
  return `${value} ${word}${value === 1 ? "" : "s"}`;
}

const LEVELS: Record<CourseLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export function levelLabel(level: CourseLevel): string {
  return LEVELS[level];
}
