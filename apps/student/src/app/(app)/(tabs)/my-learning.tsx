import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenHeader } from "@/components/ui/screen-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { EnrollmentCard } from "@/features/enrollments/enrollment-card";
import { fetchMyEnrollments } from "@/features/enrollments/enrollments-api";
import { useColors } from "@/hooks/use-colors";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { ApiError } from "@/lib/api";

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PENDING", label: "Pending" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

export default function MyLearningScreen() {
  const colors = useColors();
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("ALL");

  const query = useQuery({ queryKey: ["student", "enrollments"], queryFn: fetchMyEnrollments });
  useRefreshOnFocus(query.refetch);
  const all = query.data ?? [];
  const count = (key: FilterKey) => (key === "ALL" ? all.length : all.filter((item) => item.status === key).length);
  const visible = filter === "ALL" ? all : all.filter((item) => item.status === filter);

  const active = count("ACTIVE");
  const pending = count("PENDING");
  const subtitle = query.isSuccess
    ? all.length === 0
      ? "Your enrollments"
      : `${active} active${pending > 0 ? ` \u00B7 ${pending} pending` : ""}`
    : "Your enrollments";

  let body;
  if (query.isPending) {
    body = (
      <View style={styles.list}>
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} style={{ height: 150, width: "100%", borderRadius: 18, marginBottom: 14 }} />
        ))}
      </View>
    );
  } else if (query.isError && all.length === 0) {
    body = (
      <ErrorState
        message={query.error instanceof ApiError ? query.error.message : "Could not load your enrollments. Please try again."}
        onRetry={() => void query.refetch()}
      />
    );
  } else {
    body = (
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.batch.course.title}
            onPress={() => router.push(`/course/${item.batch.course.id}` as Href)}
            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
            <EnrollmentCard enrollment={item} index={index} />
          </Pressable>
        )}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        ListEmptyComponent={
          all.length === 0 ? (
            <EmptyState
              icon="school-outline"
              title="No enrollments yet"
              message="Find a course you like and request a seat in one of its batches."
              actionLabel="Browse courses"
              onAction={() => router.navigate("/courses" as Href)}
            />
          ) : (
            <EmptyState
              icon="funnel-outline"
              title="Nothing here"
              message="You have no enrollments with this status."
              actionLabel="Show all"
              onAction={() => setFilter("ALL")}
            />
          )
        }
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="My Learning" subtitle={subtitle} />

      {all.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipRow}>
          {FILTERS.map((item) => {
            const selected = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primary : colors.backgroundElement,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}>
                <Text style={{ color: selected ? colors.primaryForeground : colors.text, fontWeight: "600", fontSize: 14 }}>
                  {item.label} {count(item.key)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={{ flex: 1, marginTop: 12 }}>{body}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  chipScroll: { flexGrow: 0, marginTop: 16 },
  chipRow: { paddingHorizontal: 24, paddingVertical: 4, gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
});
