import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { useColors, useGradients } from "@/hooks/use-colors";
import { assetUrl } from "@/lib/config";
import { formatDuration, formatFee, levelLabel } from "./format";
import type { CourseSummary } from "./types";

export function CourseCard({ course, index }: { course: CourseSummary; index: number }) {
  const colors = useColors();
  const gradients = useGradients();
  const image = assetUrl(course.thumbnailUrl);
  const open = course.openBatchCount;

  return (
    <Animated.View
      entering={FadeInDown.duration(420).delay(Math.min(index, 6) * 60)}
      style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <View style={styles.imageWrap}>
        {image ? (
          <Image source={{ uri: image }} style={styles.image} contentFit="cover" transition={300} />
        ) : (
          <LinearGradient colors={gradients.hero} style={[styles.image, styles.placeholder]}>
            <Ionicons name="book" size={40} color="rgba(255,255,255,0.85)" />
          </LinearGradient>
        )}
        <View style={styles.levelChip}>
          <Text style={styles.levelText}>{levelLabel(course.level)}</Text>
        </View>
        {course.isFeatured ? (
          <View style={styles.featured}>
            <Ionicons name="star" size={14} color="#f59e0b" />
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {course.title}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
          {course.category.name} {"\u00B7"} {formatDuration(course.durationValue, course.durationUnit)}
        </Text>
        {course.shortDescription ? (
          <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
            {course.shortDescription}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text style={[styles.fee, { color: colors.primary }]}>{formatFee(course.feePaise)}</Text>
          <View style={styles.batches}>
            <Ionicons
              name={open > 0 ? "calendar" : "calendar-outline"}
              size={14}
              color={open > 0 ? colors.primary : colors.textSecondary}
            />
            <Text style={{ fontSize: 13, color: open > 0 ? colors.primary : colors.textSecondary, fontWeight: "600" }}>
              {open > 0 ? `${open} open batch${open === 1 ? "" : "es"}` : "No open batches"}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  imageWrap: { aspectRatio: 16 / 9, width: "100%" },
  image: { width: "100%", height: "100%" },
  placeholder: { alignItems: "center", justifyContent: "center" },
  levelChip: {
    position: "absolute",
    left: 12,
    top: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  levelText: { color: "#ffffff", fontSize: 12, fontWeight: "600" },
  featured: {
    position: "absolute",
    right: 12,
    top: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: 16, gap: 4 },
  title: { fontSize: 18, fontWeight: "700" },
  meta: { fontSize: 13 },
  description: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  fee: { fontSize: 18, fontWeight: "700" },
  batches: { flexDirection: "row", alignItems: "center", gap: 5 },
});
