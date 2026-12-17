import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type PrayerMethod =
  | "Karachi"
  | "MuslimWorldLeague"
  | "Egyptian"
  | "UmmAlQura"
  | "MoonsightingCommittee"
  | "NorthAmerica";

export type AsrMethod = "Hanafi" | "Shafi";

export interface AppSettings {
  prayerMethod: PrayerMethod;
  asrMethod: AsrMethod;
  hijriAdjust: number;
  hijriChangesAtMaghrib: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  prayerMethod: "Karachi",
  asrMethod: "Hanafi",
  hijriAdjust: 0,
  hijriChangesAtMaghrib: true,
};

const METHODS: PrayerMethod[] = [
  "Karachi",
  "MuslimWorldLeague",
  "Egyptian",
  "UmmAlQura",
  "MoonsightingCommittee",
  "NorthAmerica",
];

const STORAGE_KEY = "nomani.settings.v1";

function sanitize(raw: Partial<AppSettings>): AppSettings {
  return {
    prayerMethod: METHODS.includes(raw.prayerMethod as PrayerMethod) ? (raw.prayerMethod as PrayerMethod) : DEFAULT_SETTINGS.prayerMethod,
    asrMethod: raw.asrMethod === "Shafi" ? "Shafi" : "Hanafi",
    hijriAdjust: typeof raw.hijriAdjust === "number" ? Math.max(-2, Math.min(2, Math.round(raw.hijriAdjust))) : 0,
    hijriChangesAtMaghrib: typeof raw.hijriChangesAtMaghrib === "boolean" ? raw.hijriChangesAtMaghrib : true,
  };
}

interface SettingsContextValue {
  settings: AppSettings;
  update: (patch: Partial<AppSettings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved && !cancelled) setSettings(sanitize(JSON.parse(saved) as Partial<AppSettings>));
      } catch {
        // Fall back to the defaults.
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ready) void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings)).catch(() => undefined);
  }, [settings, ready]);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((previous) => sanitize({ ...previous, ...patch }));
  }, []);

  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside SettingsProvider");
  return context;
}