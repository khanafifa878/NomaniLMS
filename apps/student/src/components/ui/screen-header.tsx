import { StatusBar } from "expo-status-bar";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native";

import { GradientHero } from "@/components/ui/gradient-hero";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
}

export function ScreenHeader({ title, subtitle }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <GradientHero style={{ paddingTop: insets.top + 16, paddingBottom: 24 }}>
      <StatusBar style="light" />
      <Animated.Text entering={FadeInDown.duration(450)} style={styles.title}>
        {title}
      </Animated.Text>
      {subtitle ? (
        <Animated.Text entering={FadeInDown.duration(450).delay(100)} style={styles.subtitle}>
          {subtitle}
        </Animated.Text>
      ) : null}
    </GradientHero>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: "#ffffff" },
  subtitle: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 2 },
});
