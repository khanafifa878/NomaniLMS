import { Ionicons } from "@expo/vector-icons";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";

import { ScreenHeader } from "@/components/ui/screen-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { CategoryChips } from "@/features/courses/category-chips";
import { CourseCard } from "@/features/courses/course-card";
import { fetchCategories, fetchCourses } from "@/features/courses/courses-api";
import { useColors } from "@/hooks/use-colors";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { ApiError } from "@/lib/api";

const PAGE_SIZE = 10;

function CardSkeleton() {
  return (
    <View style={styles.skeletonCard}>
      <Skeleton style={{ aspectRatio: 16 / 9, width: "100%", borderRadius: 20 }} />
      <Skeleton style={{ height: 18, width: "70%" }} />
      <Skeleton style={{ height: 14, width: "45%" }} />
    </View>
  );
}

export default function CoursesScreen() {
  const colors = useColors();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const params = useLocalSearchParams<{ category?: string; t?: string }>();

  // A category tapped on the Home tab arrives here as a parameter.
  useEffect(() => {
    if (params.category) setCategoryId(params.category);
  }, [params.category, params.t]);
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const categoriesQuery = useQuery({
    queryKey: ["student", "categories"],
    queryFn: fetchCategories,
    staleTime: 5 * 60_000,
  });

  const query = useInfiniteQuery({
    queryKey: ["student", "courses", { search: debouncedSearch, categoryId }],
    queryFn: ({ pageParam }) =>
      fetchCourses({ page: pageParam, pageSize: PAGE_SIZE, search: debouncedSearch, categoryId }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });

  useRefreshOnFocus(query.refetch);
  const courses = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;
  const filtering = debouncedSearch !== "" || categoryId !== null;
  const subtitle = query.isSuccess ? `${total} course${total === 1 ? "" : "s"} available` : "Find your next course";

  function refresh() {
    void query.refetch();
    void categoriesQuery.refetch();
  }

  function clearFilters() {
    setSearch("");
    setCategoryId(null);
  }

  let body;
  if (query.isPending) {
    body = (
      <View style={styles.list}>
        <CardSkeleton />
        <CardSkeleton />
      </View>
    );
  } else if (query.isError && courses.length === 0) {
    body = (
      <ErrorState
        message={query.error instanceof ApiError ? query.error.message : "Could not load courses. Please try again."}
        onRetry={refresh}
      />
    );
  } else {
    body = (
      <FlatList
        data={courses}
        keyExtractor={(course) => course.id}
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push(`/course/${item.id}` as Href)}
            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
            <CourseCard course={item} index={index} />
          </Pressable>
        )}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={query.isRefetching && !query.isFetchingNextPage}
        onRefresh={refresh}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        ListEmptyComponent={
          <EmptyState
            title={filtering ? "No courses match" : "No courses yet"}
            message={filtering ? "Try a different search or category." : "New courses will appear here soon."}
            actionLabel={filtering ? "Clear filters" : undefined}
            onAction={filtering ? clearFilters : undefined}
          />
        }
        ListFooterComponent={
          query.isFetchingNextPage ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} /> : undefined
        }
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Courses" subtitle={subtitle} />

      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search courses"
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={10} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <CategoryChips categories={categoriesQuery.data ?? []} selectedId={categoryId} onSelect={setCategoryId} />

      <View style={{ flex: 1, marginTop: 12 }}>{body}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchWrap: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, minHeight: 48, fontSize: 16 },
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  skeletonCard: { gap: 10, marginBottom: 20 },
});
