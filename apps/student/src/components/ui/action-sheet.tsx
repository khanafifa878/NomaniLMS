import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/use-colors";

export interface SheetAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  title: string;
  actions: SheetAction[];
  onClose: () => void;
}

export function ActionSheet({ visible, title, actions, onClose }: ActionSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  function choose(action: SheetAction) {
    onClose();
    // Give the sheet a moment to close before the camera or gallery opens.
    setTimeout(action.onPress, 250);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View
          entering={SlideInDown.duration(260)}
          style={[styles.sheet, { backgroundColor: colors.background, borderColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          {actions.map((action) => (
            <Pressable
              key={action.label}
              onPress={() => choose(action)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}>
              <Ionicons name={action.icon} size={22} color={action.destructive ? colors.destructive : colors.primary} />
              <Text style={{ color: action.destructive ? colors.destructive : colors.text, fontSize: 16, fontWeight: "600" }}>
                {action.label}
              </Text>
            </Pressable>
          ))}
          <Pressable onPress={onClose} accessibilityRole="button" style={[styles.cancel, { borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16 }}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, paddingTop: 10, paddingHorizontal: 20, gap: 4 },
  handle: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, marginBottom: 10 },
  title: { fontSize: 18, fontWeight: "800", marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 54 },
  cancel: { marginTop: 8, minHeight: 50, borderWidth: 1, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});