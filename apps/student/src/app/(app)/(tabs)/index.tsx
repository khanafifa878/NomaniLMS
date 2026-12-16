import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GradientHero } from "@/components/ui/gradient-hero";
import { useAuth } from "@/features/auth/auth-context";
import { useColors } from "@/hooks/use-colors";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      <GradientHero style={{ paddingTop: insets.top + 20, paddingBottom: 32 }}>
        <Animated.View entering={FadeInDown.duration(500)} style={styles.headerRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.welcome}>Assalamu Alaikum</Text>
            <Text style={styles.name} numberOfLines={1}>
              {user?.firstName} {user?.lastName}
            </Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </Animated.View>
      </GradientHero>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          entering={FadeInDown.duration(500).delay(150)}
          style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Featured courses</Text>
          <Text style={{ color: colors.textSecondary }}>Featured courses and categories will appear here.</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  welcome: { fontSize: 14, color: "rgba(255,255,255,0.8)" },
  name: { fontSize: 24, fontWeight: "700", color: "#ffffff" },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 16 },
  content: { padding: 24, gap: 20 },
  card: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 6 },
  cardTitle: { fontSize: 17, fontWeight: "600" },
});
