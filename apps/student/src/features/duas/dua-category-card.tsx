import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ReadingFonts } from "@/constants/fonts";
import { useColors } from "@/hooks/use-colors";
import { iconFor } from "./icons";
import type { StudentDuaCategory } from "./types";

interface DuaCategoryCardProps {
  category: StudentDuaCategory;
  width: number;
  onPress: () => void;
}

export function DuaCategoryCard({ category, width, onPress }: DuaCategoryCardProps) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={category.name}
      style={({ pressed }) => [
        styles.card,
        { width, backgroundColor: colors.backgroundElement, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: `${colors.primary}22` }]}>
        <Ionicons name={iconFor(category.icon)} size={24} color={colors.primary} />
      </View>
      <Text style={{ color: colors.text, fontSize: 15, fontWeight: "700" }} numberOfLines={2}>
        {category.name}
      </Text>
      {category.nameUrdu ? (
        <Text style={{ color: colors.textSecondary, fontFamily: ReadingFonts.urdu, fontSize: 14, lineHeight: 34 }} numberOfLines={1}>
          {category.nameUrdu}
        </Text>
      ) : null}
      <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
        {category.duaCount} dua{category.duaCount === 1 ? "" : "s"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 2 },
  iconCircle: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", marginBottom: 8 },
});