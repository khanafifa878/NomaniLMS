import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { useColors, useGradients } from "@/hooks/use-colors";

interface AppButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "outline";
}

export function AppButton({ title, onPress, loading, disabled, variant = "primary" }: AppButtonProps) {
  const colors = useColors();
  const gradients = useGradients();
  const isPrimary = variant === "primary";
  const inactive = disabled || loading;
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const content = loading ? (
    <ActivityIndicator color={isPrimary ? colors.primaryForeground : colors.text} />
  ) : (
    <Text style={[styles.label, { color: isPrimary ? colors.primaryForeground : colors.text }]}>{title}</Text>
  );

  return (
    <Animated.View style={[animatedStyle, { opacity: inactive ? 0.6 : 1 }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        disabled={inactive}
        onPressIn={() => scale.set(withSpring(0.97))}
        onPressOut={() => scale.set(withSpring(1))}>
        {isPrimary ? (
          <LinearGradient
            colors={gradients.button}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.button}>
            {content}
          </LinearGradient>
        ) : (
          <View style={[styles.button, { borderWidth: 1, borderColor: colors.border }]}>{content}</View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  label: { fontSize: 16, fontWeight: "600" },
});
