import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, StyleSheet, Text, Vibration, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";

import { useColors, useGradients } from "@/hooks/use-colors";

// Tap to count towards the number of repetitions. Give it a key so it starts again for each dua.
export function AdhkarCounter({ target }: { target: number }) {
  const colors = useColors();
  const gradients = useGradients();
  const [count, setCount] = useState(0);
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const done = count >= target;

  function tap() {
    if (done) return;
    const next = count + 1;
    setCount(next);
    scale.set(withSequence(withTiming(0.94, { duration: 60 }), withSpring(1)));
    Vibration.vibrate(next >= target ? [0, 60, 60, 60] : 8);
  }

  return (
    <View style={[styles.wrap, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Counter</Text>

      <Animated.View style={animated}>
        <Pressable onPress={tap} accessibilityRole="button" accessibilityLabel={`Count, ${count} of ${target}`}>
          <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.circle}>
            {done ? (
              <Ionicons name="checkmark" size={58} color="#ffffff" />
            ) : (
              <Text style={styles.count}>{count}</Text>
            )}
            <Text style={styles.of}>{done ? "Completed" : `of ${target}`}</Text>
          </LinearGradient>
        </Pressable>
      </Animated.View>

      <View style={[styles.track, { backgroundColor: colors.backgroundSelected }]}>
        <View style={[styles.fill, { backgroundColor: colors.primary, width: `${Math.min(100, Math.round((count / target) * 100))}%` }]} />
      </View>

      <Pressable onPress={() => setCount(0)} hitSlop={10} accessibilityRole="button" style={styles.reset}>
        <Ionicons name="refresh" size={16} color={colors.primary} />
        <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 14 }}>Start again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderRadius: 20, padding: 18, alignItems: "center", gap: 14 },
  circle: { width: 160, height: 160, borderRadius: 80, alignItems: "center", justifyContent: "center" },
  count: { color: "#ffffff", fontSize: 54, fontWeight: "800", lineHeight: 62 },
  of: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontWeight: "600" },
  track: { height: 6, borderRadius: 3, overflow: "hidden", alignSelf: "stretch" },
  fill: { height: "100%", borderRadius: 3 },
  reset: { flexDirection: "row", alignItems: "center", gap: 6 },
});