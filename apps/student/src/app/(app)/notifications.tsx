import { StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { EmptyState } from "@/components/ui/state-views";
import { useColors } from "@/hooks/use-colors";

export default function NotificationsScreen() {
  const colors = useColors();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title="Notifications" subtitle="Announcements and updates" />
      <EmptyState
        icon="notifications-outline"
        title="You are all caught up"
        message="Announcements from the institute, enrollment updates and live class reminders will appear here."
      />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });