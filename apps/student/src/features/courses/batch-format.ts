import type { DeliveryMode } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Dates arrive as UTC midnight; read them as UTC so the day never shifts.
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

const LANGUAGES: Record<string, string> = { ur: "Urdu", en: "English", ar: "Arabic", hi: "Hindi" };

export function languageLabel(code: string): string {
  return LANGUAGES[code] ?? code.toUpperCase();
}

const MODES: Record<DeliveryMode, string> = { ONLINE: "Online", OFFLINE: "In person", HYBRID: "Hybrid" };

export function modeLabel(mode: DeliveryMode): string {
  return MODES[mode];
}

export function seatsText(seatsLeft: number | null): string {
  if (seatsLeft === null) return "Unlimited seats";
  if (seatsLeft === 0) return "No seats left";
  return `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left`;
}
