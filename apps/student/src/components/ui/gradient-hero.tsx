import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

import { useGradients } from "@/hooks/use-colors";

interface GradientHeroProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GradientHero({ children, style }: GradientHeroProps) {
  const gradients = useGradients();

  return (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.hero, style]}>
      <View pointerEvents="none" style={[styles.circle, styles.circleLarge]} />
      <View pointerEvents="none" style={[styles.circle, styles.circleSmall]} />
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: {
    overflow: "hidden",
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  circle: { position: "absolute", backgroundColor: "rgba(255,255,255,0.08)" },
  circleLarge: { width: 260, height: 260, borderRadius: 130, top: -90, right: -70 },
  circleSmall: { width: 140, height: 140, borderRadius: 70, bottom: -40, left: -30 },
});
