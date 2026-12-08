import type { UserListItem } from "./types";

const dateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function formatDate(value: string | null, fallback = "Never"): string {
  return value ? dateFormatter.format(new Date(value)) : fallback;
}

export function formatDateTime(value: string | null, fallback = "Never"): string {
  return value ? dateTimeFormatter.format(new Date(value)) : fallback;
}

export function fullNameOf(user: Pick<UserListItem, "firstName" | "lastName">): string {
  return `${user.firstName} ${user.lastName}`;
}

export function initialsOf(user: Pick<UserListItem, "firstName" | "lastName">): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

export function contactOf(user: Pick<UserListItem, "email" | "phone">): string {
  return user.email ?? user.phone ?? "";
}

// Dates without a time (birth dates, joining dates) are stored as UTC midnight, so they must be
// shown in UTC. Otherwise some time zones would display the previous day.
const calendarDateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

export function formatCalendarDate(value: string | null, fallback = "Not set"): string {
  return value ? calendarDateFormatter.format(new Date(value)) : fallback;
}
