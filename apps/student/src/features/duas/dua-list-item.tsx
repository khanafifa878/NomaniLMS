import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ReadingFonts } from "@/constants/fonts";
import { useColors } from "@/hooks/use-colors";
import type { StudentDua } from "./types";

interface DuaListItemProps {
  dua: StudentDua;
  index?: number;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export function DuaListItem({ dua, index = 0, onPress, onToggleFavorite }: DuaListItemProps) {
  const colors = useColors();

  return (
    <Animated.View entering={FadeInDown.duration(350).delay(Math.min(index, 6) * 50)}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={dua.title}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors.backgroundElement, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
        ]}>
        <View style={styles.top}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }} numberOfLines={2}>
              {dua.title}
            </Text>
            {dua.titleUrdu ? (
              <Text style={{ color: colors.textSecondary, fontFamily: ReadingFonts.urdu, fontSize: 14, lineHeight: 34 }} numberOfLines={1}>
                {dua.titleUrdu}
              </Text>
            ) : null}
          </View>
          {dua.repeatCount > 1 ? (
            <View style={[styles.chip, { backgroundColor: `${colors.primary}22` }]}>
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "700" }}>x{dua.repeatCount}</Text>
            </View>
          ) : null}
          <Pressable
            onPress={onToggleFavorite}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={dua.isFavorite ? "Remove from favourites" : "Add to favourites"}>
            <Ionicons name={dua.isFavorite ? "heart" : "heart-outline"} size={24} color={dua.isFavorite ? "#ef4444" : colors.textSecondary} />
          </Pressable>
        </View>
        <Text style={[styles.arabic, { color: colors.text }]} numberOfLines={1}>
          {dua.arabic}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 6 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  arabic: { fontFamily: ReadingFonts.arabic, fontSize: 22, lineHeight: 46, textAlign: "right", writingDirection: "rtl" },
});