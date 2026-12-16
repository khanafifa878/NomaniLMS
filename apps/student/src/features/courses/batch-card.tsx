import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { useColors } from "@/hooks/use-colors";
import { formatDate, modeLabel, seatsText } from "./batch-format";
import { formatFee } from "./format";
import type { BatchOption } from "./types";

type IconName = keyof typeof Ionicons.glyphMap;

function InfoRow({ icon, text }: { icon: IconName; text: string }) {
  const colors = useColors();
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={colors.textSecondary} />
      <Text style={[styles.infoText, { color: colors.text }]}>{text}</Text>
    </View>
  );
}

function StatusPill({ icon, text, color }: { icon: IconName; text: string; color: string }) {
  return (
    <View style={[styles.pill, { borderColor: color }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={{ color, fontWeight: "700", fontSize: 14, flexShrink: 1 }}>{text}</Text>
    </View>
  );
}

interface BatchCardProps {
  batch: BatchOption;
  courseFeePaise: number;
  index: number;
  busy: boolean;
  onEnroll: (batch: BatchOption) => void;
}

export function BatchCard({ batch, courseFeePaise, index, busy, onEnroll }: BatchCardProps) {
  const colors = useColors();
  const mine = batch.myEnrollmentStatus;
  const lowSeats = batch.seatsLeft !== null && batch.seatsLeft > 0 && batch.seatsLeft <= 3;

  let action: ReactNode;
  if (mine === "ACTIVE") {
    action = <StatusPill icon="checkmark-circle" text="You are enrolled" color={colors.primary} />;
  } else if (mine === "PENDING") {
    action = <StatusPill icon="time" text="Request sent - awaiting approval" color={colors.warning} />;
  } else if (mine === "COMPLETED") {
    action = <StatusPill icon="ribbon" text="Course completed" color={colors.primary} />;
  } else if (!batch.enrollmentOpen) {
    action = <StatusPill icon="lock-closed" text="Enrollment closed" color={colors.textSecondary} />;
  } else if (batch.seatsLeft === 0) {
    action = <StatusPill icon="people" text="This batch is full" color={colors.textSecondary} />;
  } else {
    action = (
      <AppButton title={mine === "CANCELLED" ? "Enroll again" : "Request a seat"} onPress={() => onEnroll(batch)} loading={busy} />
    );
  }

  const where =
    batch.mode === "ONLINE" ? "Live online classes" : (batch.center?.name ?? (batch.mode === "HYBRID" ? "Online and in person" : "At the institute"));

  return (
    <Animated.View
      entering={FadeInDown.duration(420).delay(Math.min(index, 5) * 70)}
      style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <View style={styles.top}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.name, { color: colors.text }]}>{batch.name}</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{modeLabel(batch.mode)}</Text>
        </View>
        <Text style={{ color: lowSeats ? colors.warning : colors.textSecondary, fontSize: 13, fontWeight: "700" }}>
          {seatsText(batch.seatsLeft)}
        </Text>
      </View>

      <View style={styles.info}>
        <InfoRow
          icon="calendar-outline"
          text={batch.endDate ? `${formatDate(batch.startDate)} to ${formatDate(batch.endDate)}` : `Starts ${formatDate(batch.startDate)}`}
        />
        <InfoRow icon={batch.mode === "ONLINE" ? "videocam-outline" : "location-outline"} text={where} />
        {batch.scheduleNotes ? <InfoRow icon="time-outline" text={batch.scheduleNotes} /> : null}
        {batch.feePaise !== courseFeePaise ? <InfoRow icon="pricetag-outline" text={`Batch fee ${formatFee(batch.feePaise)}`} /> : null}
      </View>

      {action}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 14 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  name: { fontSize: 16, fontWeight: "700" },
  info: { gap: 8 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoText: { fontSize: 14, flexShrink: 1 },
  pill: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, minHeight: 48 },
});
