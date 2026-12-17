import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export interface Place {
  latitude: number;
  longitude: number;
  label: string;
  source: "device" | "default";
}

// Used until the phone's location is known (or if the student never allows it).
export const DEFAULT_PLACE: Place = { latitude: 19.6967, longitude: 72.7699, label: "Palghar", source: "default" };

const PLACE_KEY = "nomani.place.v1";
const ASKED_KEY = "nomani.locationAsked.v1";

async function readPosition(): Promise<Location.LocationObjectCoords | null> {
  const last = await Location.getLastKnownPositionAsync({ maxAge: 6 * 3_600_000 });
  if (last) return last.coords;
  const current = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 10_000)),
  ]);
  return current ? current.coords : null;
}

async function placeFromDevice(): Promise<Place | null> {
  const coords = await readPosition();
  if (!coords) return null;
  let label = "Your location";
  try {
    const [address] = await Location.reverseGeocodeAsync({ latitude: coords.latitude, longitude: coords.longitude });
    label = address?.city ?? address?.subregion ?? address?.district ?? address?.region ?? label;
  } catch {
    // The place name is optional.
  }
  return { latitude: coords.latitude, longitude: coords.longitude, label, source: "device" };
}

function isPlace(value: unknown): value is Place {
  const place = value as Place | null;
  return (
    place !== null &&
    typeof place === "object" &&
    typeof place.latitude === "number" &&
    typeof place.longitude === "number" &&
    typeof place.label === "string"
  );
}

interface PlaceContextValue {
  place: Place;
  locating: boolean;
  locateMe: () => Promise<boolean>;
}

const PlaceContext = createContext<PlaceContextValue | null>(null);

export function PlaceProvider({ children }: { children: ReactNode }) {
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [locating, setLocating] = useState(false);

  const save = useCallback(async (next: Place) => {
    setPlace(next);
    try {
      await AsyncStorage.setItem(PLACE_KEY, JSON.stringify(next));
    } catch {
      // Not saving only means the place is looked up again next time.
    }
  }, []);

  const locateMe = useCallback(async (): Promise<boolean> => {
    setLocating(true);
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (permission.status !== "granted" && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      if (permission.status !== "granted") return false;
      const next = await placeFromDevice();
      if (!next) return false;
      await save(next);
      return true;
    } catch {
      return false;
    } finally {
      setLocating(false);
    }
  }, [save]);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      try {
        const saved = await AsyncStorage.getItem(PLACE_KEY);
        if (saved && !cancelled) {
          const parsed: unknown = JSON.parse(saved);
          if (isPlace(parsed)) setPlace(parsed);
        }
        const permission = await Location.getForegroundPermissionsAsync();
        if (permission.status === "granted") {
          const next = await placeFromDevice();
          if (next && !cancelled) await save(next);
        } else if (!(await AsyncStorage.getItem(ASKED_KEY))) {
          // Ask only once on its own. After that, Settings has a button for it.
          await AsyncStorage.setItem(ASKED_KEY, "1");
          if (!cancelled) await locateMe();
        }
      } catch {
        // Keep whatever place is already set.
      }
    }
    void start();
    return () => {
      cancelled = true;
    };
  }, [save, locateMe]);

  const value = useMemo(() => ({ place, locating, locateMe }), [place, locating, locateMe]);
  return <PlaceContext.Provider value={value}>{children}</PlaceContext.Provider>;
}

export function usePlace(): PlaceContextValue {
  const context = useContext(PlaceContext);
  if (!context) throw new Error("usePlace must be used inside PlaceProvider");
  return context;
}