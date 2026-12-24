import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ReadingFonts } from "@/constants/fonts";
import { useGradients } from "@/hooks/use-colors";
import { useResponsive } from "@/hooks/use-responsive";
import type { StudentDua } from "./types";

export function DuaOfTheDayCard({ dua, onPress }: { dua: StudentDua; onPress: () => void }) {
  const gradients = useGradients();
  const { size } = useResponsive();

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Dua of the day: ${dua.title}`}>
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View pointerEvents="none" style={styles.circleLarge} />
        <View pointerEvents="none" style={styles.circleSmall} />
        <View style={styles.kickerRow}>
          <Ionicons name="sparkles" size={16} color="rgba(255,255,255,0.85)" />
          <Text style={styles.kicker}>Dua of the day</Text>
        </View>
        <Text style={[styles.arabic, { fontSize: size(26), lineHeight: size(54) }]} numberOfLines={3}>
          {dua.arabic}
        </Text>
        <View style={styles.footer}>
          <Text style={styles.title} numberOfLines={1}>
            {dua.title}
          </Text>
          <View style={styles.readPill}>
            <Text style={styles.readText}>Read</Text>
            <Ionicons name="arrow-forward" size={14} color="#ffffff" />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 18, gap: 10, overflow: "hidden" },
  circleLarge: { position: "absolute", width: 200, height: 200, borderRadius: 100, top: -70, right: -50, backgroundColor: "rgba(255,255,255,0.08)" },
  circleSmall: { position: "absolute", width: 110, height: 110, borderRadius: 55, bottom: -30, left: -20, backgroundColor: "rgba(255,255,255,0.06)" },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  kicker: { color: "rgba(255,255,255,0.85)", fontSize: 13, fontWeight: "600" },
  arabic: { color: "#ffffff", fontFamily: ReadingFonts.arabic, textAlign: "right", writingDirection: "rtl" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  title: { flex: 1, color: "#ffffff", fontSize: 15, fontWeight: "700" },
  readPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.2)" },
  readText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
});