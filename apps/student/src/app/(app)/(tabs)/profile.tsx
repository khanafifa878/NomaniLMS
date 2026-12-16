import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { ScreenHeader } from "@/components/ui/screen-header";
import { useAuth } from "@/features/auth/auth-context";
import { useColors } from "@/hooks/use-colors";

function Row({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const { user, signOut } = useAuth();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Profile" subtitle="Your account" />
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          entering={FadeInDown.duration(500).delay(100)}
          style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Row label="Name" value={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()} />
          <Row label="Email" value={user?.email ?? "Not added"} />
          <Row label="Phone" value={user?.phone ?? "Not added"} />
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(500).delay(250)}>
          <AppButton title="Sign out" variant="outline" onPress={() => void signOut()} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 24, gap: 20 },
  card: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 14 },
  row: { gap: 2 },
  label: { fontSize: 13 },
  value: { fontSize: 16, fontWeight: "600" },
});
