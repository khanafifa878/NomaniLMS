import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ReadingFonts } from "@/constants/fonts";
import { useColors } from "@/hooks/use-colors";

interface AdhkarNowCardProps {
  kind: "morning" | "evening";
  nameUrdu: string | null;
  onPress: () => void;
}

export function AdhkarNowCard({ kind, nameUrdu, onPress }: AdhkarNowCardProps) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: `${colors.primary}18`, borderColor: colors.primary, opacity: pressed ? 0.9 : 1 },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
        <Ionicons name={kind === "morning" ? "sunny" : "moon"} size={22} color={colors.primaryForeground} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>Time for {kind} adhkar</Text>
        {nameUrdu ? (
          <Text style={{ color: colors.textSecondary, fontFamily: ReadingFonts.urdu, fontSize: 14, lineHeight: 34 }}>{nameUrdu}</Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={22} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1.5, borderRadius: 18, padding: 14 },
  iconCircle: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});