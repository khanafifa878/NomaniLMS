import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GradientHero } from "./gradient-hero";

export function BackHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/" as Href);
  }

  return (
    <GradientHero style={{ paddingTop: insets.top + 12, paddingBottom: 22 }}>
      <StatusBar style="light" />
      <View style={styles.row}>
        <Pressable onPress={goBack} hitSlop={10} accessibilityLabel="Go back" style={styles.back}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Animated.Text entering={FadeInDown.duration(400)} style={styles.title}>
            {title}
          </Animated.Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
    </GradientHero>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  title: { fontSize: 22, fontWeight: "700", color: "#ffffff" },
  subtitle: { fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 2 },
});
