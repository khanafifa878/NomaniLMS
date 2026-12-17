import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";

import type { AppSettings } from "@/features/settings/settings-context";

export type PrayerKey = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export interface PrayerEntry {
  key: PrayerKey;
  en: string;
  ur: string;
  time: Date;
  isPrayer: boolean;
}

const LABELS: Record<PrayerKey, { en: string; ur: string }> = {
  fajr: { en: "Fajr", ur: "فجر" },
  sunrise: { en: "Sunrise", ur: "طلوع آفتاب" },
  dhuhr: { en: "Dhuhr", ur: "ظہر" },
  asr: { en: "Asr", ur: "عصر" },
  maghrib: { en: "Maghrib", ur: "مغرب" },
  isha: { en: "Isha", ur: "عشاء" },
};

const ORDER: PrayerKey[] = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];

export function computeDay(
  latitude: number,
  longitude: number,
  date: Date,
  method: AppSettings["prayerMethod"],
  asr: AppSettings["asrMethod"],
): PrayerEntry[] {
  const params = CalculationMethod[method]();
  params.madhab = asr === "Hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  const times = new PrayerTimes(new Coordinates(latitude, longitude), date, params);

  return ORDER.map((key) => ({
    key,
    en: LABELS[key].en,
    ur: LABELS[key].ur,
    time: times[key],
    isPrayer: key !== "sunrise",
  }));
}

export function formatClockParts(date: Date): { time: string; meridiem: string } {
  const hours = date.getHours();
  return {
    time: `${hours % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")}`,
    meridiem: hours < 12 ? "AM" : "PM",
  };
}

export function formatClock(date: Date): string {
  const parts = formatClockParts(date);
  return `${parts.time} ${parts.meridiem}`;
}

export function formatCountdown(milliseconds: number): string {
  const total = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}h ${mm}m ${ss}s` : `${minutes}m ${ss}s`;
}