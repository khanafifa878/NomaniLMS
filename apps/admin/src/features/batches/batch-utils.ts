import { formatCalendarDate } from "@/features/users/user-utils";
import type { BatchMode } from "./types";

export const MODE_OPTIONS: { value: BatchMode; label: string }[] = [
  { value: "ONLINE", label: "Online" },
  { value: "OFFLINE", label: "Offline" },
  { value: "HYBRID", label: "Hybrid" },
];

export function modeLabel(mode: BatchMode): string {
  return MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode;
}

export function formatDateRange(start: string, end: string | null): string {
  return end
    ? `${formatCalendarDate(start)} to ${formatCalendarDate(end)}`
    : `From ${formatCalendarDate(start)}`;
}

export function seatsLabel(enrolled: number, capacity: number | null): string {
  return capacity === null ? `${enrolled} enrolled` : `${enrolled} / ${capacity}`;
}

// Dates arrive as 2027-01-10T00:00:00.000Z. A date input needs 2027-01-10.
export function dateInputValue(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}
