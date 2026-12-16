import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { useColors } from "@/hooks/use-colors";

interface StateViewProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

function StateView({ icon, title, message, actionLabel, onAction }: StateViewProps) {
  const colors = useColors();

  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.wrap}>
      <View style={[styles.iconCircle, { backgroundColor: colors.backgroundElement }]}>
        <Ionicons name={icon} size={30} color={colors.textSecondary} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <AppButton title={actionLabel} variant="outline" onPress={onAction} />
        </View>
      ) : null}
    </Animated.View>
  );
}

export function EmptyState(props: Omit<StateViewProps, "icon"> & { icon?: StateViewProps["icon"] }) {
  return <StateView icon="search-outline" {...props} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StateView icon="cloud-offline-outline" title="Something went wrong" message={message} actionLabel="Try again" onAction={onRetry} />
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingHorizontal: 32, paddingVertical: 48, gap: 8 },
  iconCircle: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  title: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  message: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  action: { marginTop: 12, minWidth: 160 },
});
