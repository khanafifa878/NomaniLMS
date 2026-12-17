import { useMemo } from "react";

import type { AppSettings } from "@/features/settings/settings-context";
import { computeDay } from "./prayer-times";
import type { PrayerEntry } from "./prayer-times";

export interface PrayerSchedule {
  today: PrayerEntry[];
  next: PrayerEntry | null;
  previous: PrayerEntry | null;
}

const DAY_MS = 86_400_000;

// Today's times, plus the prayer that comes next and the one before it.
// After Isha, the next prayer is tomorrow's Fajr.
export function usePrayerSchedule(
  place: { latitude: number; longitude: number },
  settings: Pick<AppSettings, "prayerMethod" | "asrMethod">,
  now: Date,
): PrayerSchedule {
  const noonMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).getTime();
  const { latitude, longitude } = place;
  const { prayerMethod, asrMethod } = settings;

  const days = useMemo(
    () => ({
      yesterday: computeDay(latitude, longitude, new Date(noonMs - DAY_MS), prayerMethod, asrMethod),
      today: computeDay(latitude, longitude, new Date(noonMs), prayerMethod, asrMethod),
      tomorrow: computeDay(latitude, longitude, new Date(noonMs + DAY_MS), prayerMethod, asrMethod),
    }),
    [noonMs, latitude, longitude, prayerMethod, asrMethod],
  );

  const nowMs = now.getTime();
  const prayers = [...days.yesterday, ...days.today, ...days.tomorrow].filter((entry) => entry.isPrayer);
  const index = prayers.findIndex((entry) => entry.time.getTime() > nowMs);

  return {
    today: days.today,
    next: index >= 0 ? prayers[index] : null,
    previous: index > 0 ? prayers[index - 1] : null,
  };
}