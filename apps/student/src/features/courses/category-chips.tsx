import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { useColors } from "@/hooks/use-colors";
import type { StudentCategory } from "./types";

interface CategoryChipsProps {
  categories: StudentCategory[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.backgroundElement,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}>
      <Text style={{ color: active ? colors.primaryForeground : colors.text, fontWeight: "600", fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function CategoryChips({ categories, selectedId, onSelect }: CategoryChipsProps) {
  if (categories.length === 0) return null;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroll}>
      <Chip label="All" active={selectedId === null} onPress={() => onSelect(null)} />
      {categories.map((category) => (
        <Chip
          key={category.id}
          label={category.name}
          active={selectedId === category.id}
          onPress={() => onSelect(selectedId === category.id ? null : category.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  row: { paddingHorizontal: 24, paddingVertical: 4, gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
});
