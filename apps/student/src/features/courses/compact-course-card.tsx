import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";

import { useColors, useGradients } from "@/hooks/use-colors";
import { useResponsive } from "@/hooks/use-responsive";
import { assetUrl } from "@/lib/config";
import { formatDuration, formatFee, levelLabel } from "./format";
import type { CourseSummary } from "./types";

export function CompactCourseCard({ course }: { course: CourseSummary }) {
  const colors = useColors();
  const gradients = useGradients();
  const { rail, size } = useResponsive();
  const image = assetUrl(course.thumbnailUrl);
  const width = rail(0.62, 200, 300);

  return (
    <View style={[styles.card, { width, backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      {image ? (
        <Image source={{ uri: image }} style={styles.image} contentFit="cover" transition={300} />
      ) : (
        <LinearGradient colors={gradients.hero} style={[styles.image, styles.placeholder]}>
          <Ionicons name="book" size={32} color="rgba(255,255,255,0.85)" />
        </LinearGradient>
      )}
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text, fontSize: size(15), minHeight: size(40) }]} numberOfLines={2}>
          {course.title}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: size(12) }} numberOfLines={1}>
          {levelLabel(course.level)} {"\u00B7"} {formatDuration(course.durationValue, course.durationUnit)}
        </Text>
        <Text style={{ color: colors.primary, fontSize: size(16), fontWeight: "700", marginTop: 4 }}>{formatFee(course.feePaise)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  image: { width: "100%", aspectRatio: 16 / 9 },
  placeholder: { alignItems: "center", justifyContent: "center" },
  body: { padding: 12, gap: 2 },
  title: { fontWeight: "700" },
});