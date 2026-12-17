import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useSettings } from "@/features/settings/settings-context";
import { useColors, useGradients } from "@/hooks/use-colors";
import { useNow } from "@/hooks/use-now";
import { useResponsive } from "@/hooks/use-responsive";
import { usePlace } from "./place-context";
import { formatClock, formatClockParts, formatCountdown } from "./prayer-times";
import { usePrayerSchedule } from "./use-prayer-schedule";

export function PrayerCard() {
  const colors = useColors();
  const gradients = useGradients();
  const router = useRouter();
  const { size } = useResponsive();
  const { settings } = useSettings();
  const { place } = usePlace();
  const now = useNow(1000);
  const { today, next, previous } = usePrayerSchedule(place, settings, now);

  if (!next || !previous) return null;

  const remaining = next.time.getTime() - now.getTime();
  const span = next.time.getTime() - previous.time.getTime();
  const progress = span > 0 ? Math.min(Math.max(1 - remaining / span, 0), 1) : 0;
  const nextClock = formatClockParts(next.time);
  const sunrise = today.find((entry) => entry.key === "sunrise");
  const prayers = today.filter((entry) => entry.isPrayer);
  const friday = now.getDay() === 5;

  return (
    <Animated.View
      entering={FadeInDown.duration(500).delay(150)}
      style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <View style={styles.headRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Next prayer</Text>
          <Text style={{ color: colors.primary, fontSize: size(36), lineHeight: size(62), fontWeight: "700" }}>{next.ur}</Text>
          <Text style={{ color: colors.text, fontSize: size(16), fontWeight: "700" }}>{next.en}</Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 8 }}>
          <Text style={{ color: colors.text, fontSize: size(30), fontWeight: "800" }}>
            {nextClock.time}
            <Text style={{ fontSize: size(14), fontWeight: "600", color: colors.textSecondary }}> {nextClock.meridiem}</Text>
          </Text>
          <LinearGradient colors={gradients.button} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.pill}>
            <Text style={{ color: colors.primaryForeground, fontWeight: "700", fontSize: 13, fontVariant: ["tabular-nums"] }}>
              in {formatCountdown(remaining)}
            </Text>
          </LinearGradient>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.backgroundSelected }]}>
        <LinearGradient
          colors={gradients.button}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]}
        />
      </View>

      <View style={styles.cells}>
        {prayers.map((entry) => {
          const isNext = entry.key === next.key && entry.time.getTime() === next.time.getTime();
          const passed = entry.time.getTime() <= now.getTime();
          const parts = formatClockParts(entry.time);
          const label = friday && entry.key === "dhuhr" ? "جمعہ" : entry.ur;

          return (
            <View
              key={entry.key}
              style={[styles.cell, isNext && { backgroundColor: `${colors.primary}26` }, passed && !isNext && { opacity: 0.55 }]}>
              <Text style={{ color: isNext ? colors.primary : colors.text, fontSize: size(15), lineHeight: size(26), fontWeight: "700" }}>
                {label}
              </Text>
              <Text style={{ color: colors.text, fontSize: size(14), fontWeight: "700" }}>{parts.time}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 10 }}>{parts.meridiem}</Text>
            </View>
          );
        })}
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View style={styles.footerItem}>
          <Ionicons name="sunny-outline" size={15} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Sunrise {sunrise ? formatClock(sunrise.time) : "-"}</Text>
        </View>
        <Pressable
          onPress={() => router.push("/settings" as Href)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Prayer time settings"
          style={styles.footerItem}>
          <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{place.label}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    gap: 14,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  cells: { flexDirection: "row", gap: 4 },
  cell: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 12 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  footerItem: { flexDirection: "row", alignItems: "center", gap: 6 },
});