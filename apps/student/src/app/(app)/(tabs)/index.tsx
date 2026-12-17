import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-views";
import { CategoryTile } from "@/features/courses/category-tile";
import { CompactCourseCard } from "@/features/courses/compact-course-card";
import { fetchCategories, fetchCourses } from "@/features/courses/courses-api";
import { EnrollmentCard } from "@/features/enrollments/enrollment-card";
import { fetchMyEnrollments } from "@/features/enrollments/enrollments-api";
import { HomeHeader } from "@/features/home/home-header";
import { PrayerCard } from "@/features/prayer/prayer-card";
import { useColors } from "@/hooks/use-colors";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { useResponsive } from "@/hooks/use-responsive";

function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  const colors = useColors();
  const { pad, size } = useResponsive();
  return (
    <View style={[styles.sectionHeader, { paddingHorizontal: pad }]}>
      <Text style={{ color: colors.text, fontSize: size(19), fontWeight: "800" }}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 14 }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function StatTile({
  icon,
  value,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: number | string;
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  const { size } = useResponsive();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.stat,
        { backgroundColor: colors.backgroundElement, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
      ]}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={{ color: colors.text, fontSize: size(24), fontWeight: "800" }}>{value}</Text>
      <Text style={{ color: colors.textSecondary, fontSize: size(13) }}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { pad } = useResponsive();

  const enrollmentsQuery = useQuery({ queryKey: ["student", "enrollments"], queryFn: fetchMyEnrollments });
  const categoriesQuery = useQuery({ queryKey: ["student", "categories"], queryFn: fetchCategories, staleTime: 5 * 60_000 });
  const featuredQuery = useQuery({
    queryKey: ["student", "courses", "featured"],
    queryFn: async () => {
      const result = await fetchCourses({ page: 1, pageSize: 30, search: "", categoryId: null });
      return result.items.filter((course) => course.isFeatured).slice(0, 6);
    },
    staleTime: 60_000,
  });

  useRefreshOnFocus(enrollmentsQuery.refetch);
  useRefreshOnFocus(categoriesQuery.refetch);
  useRefreshOnFocus(featuredQuery.refetch);

  const queries = [enrollmentsQuery, categoriesQuery, featuredQuery];
  const refreshing = queries.some((query) => query.isRefetching);
  const allFailed = queries.every((query) => query.isError);
  const loading = queries.some((query) => query.isPending);

  const enrollments = enrollmentsQuery.data ?? [];
  const active = enrollments.filter((item) => item.status === "ACTIVE");
  const pendingCount = enrollments.filter((item) => item.status === "PENDING").length;
  const categories = categoriesQuery.data ?? [];
  const featured = featuredQuery.data ?? [];

  const openCourse = (id: string) => router.push(`/course/${id}` as Href);
  const openCourses = () => router.navigate("/courses" as Href);
  const openMyLearning = () => router.navigate("/my-learning" as Href);
  const openCategory = (id: string) =>
    router.navigate({ pathname: "/courses", params: { category: id, t: String(Date.now()) } } as Href);

  function refresh() {
    queries.forEach((query) => void query.refetch());
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}>
        <HomeHeader />

        <View style={{ marginTop: -40, paddingHorizontal: pad }}>
          <PrayerCard />
        </View>

        {allFailed ? (
          <ErrorState message="Could not load your courses. Check your connection and try again." onRetry={refresh} />
        ) : loading ? (
          <View style={{ paddingHorizontal: pad, paddingTop: 28, gap: 16 }}>
            <Skeleton style={{ height: 96, width: "100%", borderRadius: 18 }} />
            <Skeleton style={{ height: 150, width: "100%", borderRadius: 18 }} />
          </View>
        ) : (
          <View style={{ gap: 28, paddingTop: 28 }}>
            <Animated.View entering={FadeInDown.duration(450)} style={[styles.statsRow, { paddingHorizontal: pad }]}>
              <StatTile icon="school" value={active.length} label="Active courses" onPress={openMyLearning} />
              <StatTile icon="time" value={pendingCount} label="Pending requests" onPress={openMyLearning} />
            </Animated.View>

            <Animated.View entering={FadeInDown.duration(450).delay(100)} style={{ gap: 12 }}>
              <SectionHeader title="Continue learning" actionLabel={active.length > 0 ? "See all" : undefined} onAction={openMyLearning} />
              <View style={{ paddingHorizontal: pad }}>
                {active.length === 0 ? (
                  <View style={[styles.emptyCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                    <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>
                      {pendingCount > 0 ? "Your request is being reviewed" : "Start your first course"}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 20 }}>
                      {pendingCount > 0
                        ? "The institute will confirm your seat soon. You can browse more courses meanwhile."
                        : "Browse the courses and request a seat in a batch that suits you."}
                    </Text>
                    <AppButton title="Browse courses" onPress={openCourses} />
                  </View>
                ) : (
                  <View style={{ gap: 14 }}>
                    {active.slice(0, 2).map((item, index) => (
                      <Pressable key={item.id} onPress={() => openCourse(item.batch.course.id)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
                        <EnrollmentCard enrollment={item} index={index} />
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            </Animated.View>

            {categories.length > 0 ? (
              <Animated.View entering={FadeInDown.duration(450).delay(200)} style={{ gap: 12 }}>
                <SectionHeader title="Browse by category" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, gap: 14 }}>
                  {categories.map((category) => (
                    <Pressable
                      key={category.id}
                      onPress={() => openCategory(category.id)}
                      accessibilityRole="button"
                      accessibilityLabel={category.name}
                      style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
                      <CategoryTile category={category} />
                    </Pressable>
                  ))}
                </ScrollView>
              </Animated.View>
            ) : null}

            {featured.length > 0 ? (
              <Animated.View entering={FadeInDown.duration(450).delay(300)} style={{ gap: 12 }}>
                <SectionHeader title="Featured courses" actionLabel="See all" onAction={openCourses} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: pad, gap: 14 }}>
                  {featured.map((course) => (
                    <Pressable
                      key={course.id}
                      onPress={() => openCourse(course.id)}
                      accessibilityRole="button"
                      accessibilityLabel={course.title}
                      style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
                      <CompactCourseCard course={course} />
                    </Pressable>
                  ))}
                </ScrollView>
              </Animated.View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  statsRow: { flexDirection: "row", gap: 12 },
  stat: { flex: 1, borderWidth: 1, borderRadius: 18, padding: 16, gap: 4 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  emptyCard: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 10 },
});