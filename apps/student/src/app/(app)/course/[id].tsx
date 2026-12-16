import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { BatchCard } from "@/features/courses/batch-card";
import { formatDate, languageLabel } from "@/features/courses/batch-format";
import { fetchCourse, requestEnrollment } from "@/features/courses/course-detail-api";
import { formatDuration, formatFee, levelLabel } from "@/features/courses/format";
import type { BatchOption } from "@/features/courses/types";
import { useColors, useGradients } from "@/hooks/use-colors";
import { ApiError } from "@/lib/api";
import { assetUrl } from "@/lib/config";

type IconName = keyof typeof Ionicons.glyphMap;

function Pill({ icon, text }: { icon: IconName; text: string }) {
  const colors = useColors();
  return (
    <View style={[styles.pill, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <Ionicons name={icon} size={14} color={colors.primary} />
      <Text style={{ color: colors.text, fontSize: 13, fontWeight: "600" }}>{text}</Text>
    </View>
  );
}

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const gradients = useGradients();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [scrolled, setScrolled] = useState(false);

  const query = useQuery({
    queryKey: ["student", "course", id],
    queryFn: () => fetchCourse(id),
    enabled: Boolean(id),
  });
  const course = query.data;

  const enroll = useMutation({
    mutationFn: (batchId: string) => requestEnrollment(batchId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["student", "course", id] }),
        queryClient.invalidateQueries({ queryKey: ["student", "courses"] }),
        queryClient.invalidateQueries({ queryKey: ["student", "enrollments"] }),
      ]);
      Alert.alert("Request sent", "The institute will review your request and confirm your seat.");
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: ["student", "course", id] });
      Alert.alert("Could not enroll", error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
    },
  });

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/" as Href);
  }

  function confirmEnroll(batch: BatchOption) {
    Alert.alert(
      "Request a seat?",
      `${batch.name} starts on ${formatDate(batch.startDate)}. The institute will review your request and confirm your seat.`,
      [
        { text: "Not now", style: "cancel" },
        { text: "Request seat", onPress: () => enroll.mutate(batch.id) },
      ],
    );
  }

  const backButton = (
    <Pressable onPress={goBack} hitSlop={8} accessibilityLabel="Go back" style={[styles.back, { top: insets.top + 8 }]}>
      <Ionicons name="arrow-back" size={22} color="#ffffff" />
    </Pressable>
  );

  let content;
  if (query.isPending) {
    content = (
      <View style={{ paddingTop: insets.top + 64, paddingHorizontal: 24, gap: 14 }}>
        <Skeleton style={{ aspectRatio: 16 / 9, width: "100%", borderRadius: 20 }} />
        <Skeleton style={{ height: 24, width: "75%" }} />
        <Skeleton style={{ height: 16, width: "50%" }} />
        <Skeleton style={{ height: 90, width: "100%" }} />
      </View>
    );
  } else if (query.isError || !course) {
    const missing = query.error instanceof ApiError && query.error.code === "NOT_FOUND";
    content = (
      <View style={{ paddingTop: insets.top + 72 }}>
        {missing ? (
          <EmptyState icon="book-outline" title="Course not available" message="This course may have been unpublished." actionLabel="Go back" onAction={goBack} />
        ) : (
          <ErrorState
            message={query.error instanceof ApiError ? query.error.message : "Could not load this course. Please try again."}
            onRetry={() => void query.refetch()}
          />
        )}
      </View>
    );
  } else {
    const image = assetUrl(course.thumbnailUrl);
    const about = course.description ?? course.shortDescription;

    content = (
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y > 160)}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={styles.hero}>
          {image ? (
            <Image source={{ uri: image }} style={styles.heroImage} contentFit="cover" transition={300} />
          ) : (
            <LinearGradient colors={gradients.hero} style={[styles.heroImage, styles.heroPlaceholder]}>
              <Ionicons name="book" size={56} color="rgba(255,255,255,0.85)" />
            </LinearGradient>
          )}
          <LinearGradient colors={["rgba(0,0,0,0.5)", "transparent"]} style={styles.heroShade} pointerEvents="none" />
        </View>

        <Animated.View entering={FadeInDown.duration(450)} style={styles.body}>
          <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 13 }}>{course.category.name}</Text>
          <Text style={[styles.title, { color: colors.text }]}>{course.title}</Text>

          <View style={styles.pills}>
            <Pill icon="stats-chart" text={levelLabel(course.level)} />
            <Pill icon="hourglass-outline" text={formatDuration(course.durationValue, course.durationUnit)} />
            <Pill icon="language" text={languageLabel(course.language)} />
          </View>

          <View style={[styles.feeCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Course fee</Text>
            <Text style={{ color: colors.primary, fontSize: 24, fontWeight: "800" }}>{formatFee(course.feePaise)}</Text>
          </View>

          {about ? (
            <View style={{ gap: 6 }}>
              <Text style={[styles.section, { color: colors.text }]}>About this course</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 15, lineHeight: 22 }}>{about}</Text>
            </View>
          ) : null}
        </Animated.View>

        <View style={styles.batches}>
          <Text style={[styles.section, { color: colors.text }]}>Available batches</Text>
          {course.batches.length === 0 ? (
            <EmptyState icon="calendar-outline" title="No open batches" message="New batches are added regularly. Please check back soon." />
          ) : (
            course.batches.map((batch, index) => (
              <BatchCard
                key={batch.id}
                batch={batch}
                courseFeePaise={course.feePaise}
                index={index}
                busy={enroll.isPending && enroll.variables === batch.id}
                onEnroll={confirmEnroll}
              />
            ))
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style={course && !scrolled ? "light" : "auto"} />
      {course && scrolled ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={[
            styles.topBar,
            { height: insets.top + 56, paddingTop: insets.top, backgroundColor: colors.background, borderBottomColor: colors.border },
          ]}>
          <Text numberOfLines={1} style={[styles.topTitle, { color: colors.text }]}>
            {course.title}
          </Text>
        </Animated.View>
      ) : null}
      {backButton}
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: {
    position: "absolute",
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
    justifyContent: "center",
    paddingLeft: 68,
    paddingRight: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topTitle: { fontSize: 17, fontWeight: "700" },
  hero: { aspectRatio: 16 / 9, width: "100%" },
  heroImage: { width: "100%", height: "100%" },
  heroPlaceholder: { alignItems: "center", justifyContent: "center" },
  heroShade: { position: "absolute", top: 0, left: 0, right: 0, height: 120 },
  body: { padding: 24, gap: 14 },
  title: { fontSize: 26, fontWeight: "800", lineHeight: 32 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  feeCard: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 2 },
  section: { fontSize: 18, fontWeight: "700" },
  batches: { paddingHorizontal: 24, gap: 14 },
});
