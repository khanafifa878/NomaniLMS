import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GradientHero } from "@/components/ui/gradient-hero";
import { useAuth } from "@/features/auth/auth-context";
import { usePlace } from "@/features/prayer/place-context";
import { usePrayerSchedule } from "@/features/prayer/use-prayer-schedule";
import { useSettings } from "@/features/settings/settings-context";
import { useNow } from "@/hooks/use-now";
import { useResponsive } from "@/hooks/use-responsive";
import { formatGregorianUrdu, formatHijriUrdu, toHijri } from "@/lib/hijri";
import { assetUrl } from "@/lib/config";

type IconName = keyof typeof Ionicons.glyphMap;

function HeaderIcon({ icon, label, onPress, badge = 0 }: { icon: IconName; label: string; onPress: () => void; badge?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={styles.iconButton}>
      <Ionicons name={icon} size={22} color="#ffffff" />
      {badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function HomeHeader({ unreadCount = 0 }: { unreadCount?: number }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { place } = usePlace();
  const { pad, size } = useResponsive();
  const now = useNow(30_000);
  const { today } = usePrayerSchedule(place, settings, now);

  const maghrib = today.find((entry) => entry.key === "maghrib");
  const pastMaghrib = settings.hijriChangesAtMaghrib && maghrib !== undefined && now.getTime() >= maghrib.time.getTime();
  const hijri = toHijri(now, settings.hijriAdjust + (pastMaghrib ? 1 : 0));
  const avatar = assetUrl(user?.avatarUrl);
  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();

  return (
    <GradientHero style={{ paddingTop: insets.top + 14, paddingBottom: 64, paddingHorizontal: pad }}>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => router.navigate("/profile" as Href)}
          accessibilityRole="button"
          accessibilityLabel="Open your profile"
          style={styles.avatarRing}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <Text style={styles.avatarText}>{initials}</Text>
          )}
        </Pressable>
        <View style={{ flex: 1 }} />
        <HeaderIcon icon="notifications-outline" label="Notifications" badge={unreadCount} onPress={() => router.push("/notifications" as Href)} />
        <HeaderIcon icon="settings-outline" label="Settings" onPress={() => router.push("/settings" as Href)} />
      </View>

      <Animated.View entering={FadeInDown.duration(500)} style={{ marginTop: 14, gap: 2 }}>
        <Text style={[styles.salam, { fontSize: size(17), lineHeight: size(30) }]}>السلام علیکم</Text>
        <Text style={[styles.name, { fontSize: size(26) }]} numberOfLines={1}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={[styles.hijri, { fontSize: size(17), lineHeight: size(30) }]}>{formatHijriUrdu(hijri)}</Text>
        <Text style={[styles.gregorian, { fontSize: size(14), lineHeight: size(26) }]}>{formatGregorianUrdu(now)}</Text>
      </Animated.View>
    </GradientHero>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.55)",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 18 },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ef4444",
  },
  badgeText: { color: "#ffffff", fontSize: 11, fontWeight: "700" },
  salam: { color: "rgba(255,255,255,0.85)", textAlign: "left" },
  name: { color: "#ffffff", fontWeight: "800" },
  hijri: { color: "#ffffff", fontWeight: "600", textAlign: "left" },
  gregorian: { color: "rgba(255,255,255,0.8)", textAlign: "left" },
});