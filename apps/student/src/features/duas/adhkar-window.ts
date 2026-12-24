import type { PrayerEntry } from "@/features/prayer/prayer-times";

export type AdhkarWindow = "morning" | "evening" | null;

// Morning adhkar from Fajr until Dhuhr, evening adhkar from Asr until the end of the day.
export function adhkarWindow(today: PrayerEntry[], now: Date): AdhkarWindow {
  const timeOf = (key: PrayerEntry["key"]) => today.find((entry) => entry.key === key)?.time.getTime();
  const fajr = timeOf("fajr");
  const dhuhr = timeOf("dhuhr");
  const asr = timeOf("asr");
  const current = now.getTime();

  if (fajr !== undefined && dhuhr !== undefined && current >= fajr && current < dhuhr) return "morning";
  if (asr !== undefined && current >= asr) return "evening";
  return null;
}