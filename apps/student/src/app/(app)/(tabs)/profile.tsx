import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { ScreenHeader } from "@/components/ui/screen-header";
import { useAuth } from "@/features/auth/auth-context";
import { useColors, useGradients } from "@/hooks/use-colors";

type IconName = keyof typeof Ionicons.glyphMap;

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{label}</Text>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}>{value}</Text>
      </View>
    </View>
  );
}

function ActionRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.actionRow,
        { backgroundColor: colors.backgroundElement, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
      ]}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: "600" }}>{label}</Text>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const gradients = useGradients();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();

  function confirmSignOut() {
    Alert.alert("Sign out?", "You will need to sign in again to see your courses.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => void signOut() },
    ]);
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Profile" subtitle="Your account" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(450)} style={styles.identity}>
          <LinearGradient colors={gradients.button} style={styles.avatar}>
            <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>{initials}</Text>
          </LinearGradient>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: "800" }}>
            {user?.firstName} {user?.lastName}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Student</Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(450).delay(100)}
          style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <InfoRow icon="mail-outline" label="Email" value={user?.email ?? "Not added"} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <InfoRow icon="call-outline" label="Phone" value={user?.phone ?? "Not added"} />
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(450).delay(200)} style={{ gap: 12 }}>
          <ActionRow icon="create-outline" label="Edit profile" onPress={() => router.push("/edit-profile" as Href)} />
          <ActionRow icon="lock-closed-outline" label="Change password" onPress={() => router.push("/change-password" as Href)} />
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(450).delay(300)}>
          <AppButton title="Sign out" variant="outline" onPress={confirmSignOut} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 24, gap: 20, paddingBottom: 40 },
  identity: { alignItems: "center", gap: 6, paddingTop: 4 },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  avatarText: { fontSize: 30, fontWeight: "800" },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 14 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  divider: { height: StyleSheet.hairlineWidth },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, minHeight: 56 },
});
