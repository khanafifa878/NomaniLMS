import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { formatDate, modeLabel } from "@/features/courses/batch-format";
import { formatFee } from "@/features/courses/format";
import type { MyEnrollmentStatus } from "@/features/courses/types";
import { useColors, useGradients } from "@/hooks/use-colors";
import { assetUrl } from "@/lib/config";
import type { MyEnrollment } from "./types";

const STATUS: Record<MyEnrollmentStatus, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  ACTIVE: { label: "Enrolled", icon: "checkmark-circle" },
  PENDING: { label: "Awaiting approval", icon: "time" },
  COMPLETED: { label: "Completed", icon: "ribbon" },
  CANCELLED: { label: "Cancelled", icon: "close-circle" },
};

export function EnrollmentCard({ enrollment, index }: { enrollment: MyEnrollment; index: number }) {
  const colors = useColors();
  const gradients = useGradients();
  const { batch } = enrollment;
  const image = assetUrl(batch.course.thumbnailUrl);
  const status = STATUS[enrollment.status];
  const tone =
    enrollment.status === "PENDING" ? colors.warning : enrollment.status === "CANCELLED" ? colors.textSecondary : colors.primary;
  const fee = Math.max(enrollment.feeAmountPaise - enrollment.discountPaise, 0);

  return (
    <Animated.View
      entering={FadeInDown.duration(420).delay(Math.min(index, 6) * 60)}
      style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <View style={styles.row}>
        {image ? (
          <Image source={{ uri: image }} style={styles.thumb} contentFit="cover" transition={300} />
        ) : (
          <LinearGradient colors={gradients.hero} style={[styles.thumb, styles.placeholder]}>
            <Ionicons name="book" size={26} color="rgba(255,255,255,0.85)" />
          </LinearGradient>
        )}
        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {batch.course.title}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }} numberOfLines={1}>
            {batch.name} {"\u00B7"} {modeLabel(batch.mode)}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }} numberOfLines={1}>
            {batch.endDate ? `${formatDate(batch.startDate)} to ${formatDate(batch.endDate)}` : `Starts ${formatDate(batch.startDate)}`}
          </Text>
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View style={styles.badge}>
          <Ionicons name={status.icon} size={16} color={tone} />
          <Text style={{ color: tone, fontWeight: "700", fontSize: 13 }}>{status.label}</Text>
        </View>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 14 }}>
          {formatFee(fee)}
          {enrollment.discountPaise > 0 ? <Text style={{ color: colors.textSecondary, fontWeight: "500" }}> after discount</Text> : null}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 12 },
  row: { flexDirection: "row", gap: 14 },
  thumb: { width: 84, height: 84, borderRadius: 14 },
  placeholder: { alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 3, justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  badge: { flexDirection: "row", alignItems: "center", gap: 6 },
});
