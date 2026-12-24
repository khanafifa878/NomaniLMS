import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ScreenHeader } from "@/components/ui/screen-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { AdhkarNowCard } from "@/features/duas/adhkar-now-card";
import { adhkarWindow } from "@/features/duas/adhkar-window";
import { DuaCategoryCard } from "@/features/duas/dua-category-card";
import { DuaListItem } from "@/features/duas/dua-list-item";
import { DuaOfTheDayCard } from "@/features/duas/dua-of-the-day-card";
import type { StudentDua } from "@/features/duas/types";
import { useAllDuas, useDuaCategories, useDuaOfTheDay, useToggleFavorite } from "@/features/duas/use-duas";
import { usePlace } from "@/features/prayer/place-context";
import { usePrayerSchedule } from "@/features/prayer/use-prayer-schedule";
import { useSettings } from "@/features/settings/settings-context";
import { useColors } from "@/hooks/use-colors";
import { useNow } from "@/hooks/use-now";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { useResponsive } from "@/hooks/use-responsive";
import { ApiError } from "@/lib/api";

function matches(dua: StudentDua, query: string): boolean {
  const needle = query.toLowerCase();
  return [dua.title, dua.titleUrdu, dua.transliteration, dua.translationEnglish, dua.translationUrdu, dua.arabic, dua.category.name].some(
    (value) => value?.toLowerCase().includes(needle),
  );
}

export default function DuasScreen() {
  const colors = useColors();
  const router = useRouter();
  const { pad, width } = useResponsive();
  const [search, setSearch] = useState("");

  const duasQuery = useAllDuas();
  const categoriesQuery = useDuaCategories();
  const todayQuery = useDuaOfTheDay();
  const toggle = useToggleFavorite();
  useRefreshOnFocus(duasQuery.refetch);
  useRefreshOnFocus(categoriesQuery.refetch);
  useRefreshOnFocus(todayQuery.refetch);

  const now = useNow(60_000);
  const { place } = usePlace();
  const { settings } = useSettings();
  const { today } = usePrayerSchedule(place, settings, now);
  const slot = adhkarWindow(today, now);

  const duas = duasQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const adhkarCategory = slot ? categories.find((category) => category.kind === (slot === "morning" ? "MORNING" : "EVENING")) : undefined;
  const favoriteCount = duas.filter((dua) => dua.isFavorite).length;
  const query = search.trim();
  const results = query ? duas.filter((dua) => matches(dua, query)) : [];
  const cardWidth = Math.floor((width - pad * 2 - 12) / 2);
  const refreshing = duasQuery.isRefetching || categoriesQuery.isRefetching || todayQuery.isRefetching;

  const openDua = (id: string) => router.push(`/dua/${id}` as Href);
  const openCategory = (id: string) => router.push(`/dua-list?category=${id}` as Href);
  const openFavorites = () => router.push("/dua-list?favorites=1" as Href);

  function refresh() {
    void duasQuery.refetch();
    void categoriesQuery.refetch();
    void todayQuery.refetch();
  }

  let body;
  if (query) {
    body =
      results.length === 0 ? (
        <EmptyState title="No duas found" message="Try a different word, in Arabic, Urdu or English." actionLabel="Clear search" onAction={() => setSearch("")} />
      ) : (
        <View style={{ gap: 12 }}>
          {results.map((dua, index) => (
            <DuaListItem
              key={dua.id}
              dua={dua}
              index={index}
              onPress={() => openDua(dua.id)}
              onToggleFavorite={() => toggle.mutate({ id: dua.id, on: !dua.isFavorite })}
            />
          ))}
        </View>
      );
  } else if (duasQuery.isPending || categoriesQuery.isPending) {
    body = (
      <View style={{ gap: 14 }}>
        <Skeleton style={{ height: 150, width: "100%", borderRadius: 22 }} />
        <Skeleton style={{ height: 64, width: "100%", borderRadius: 18 }} />
        <Skeleton style={{ height: 130, width: "100%", borderRadius: 18 }} />
      </View>
    );
  } else if ((duasQuery.isError || categoriesQuery.isError) && duas.length === 0) {
    const error = duasQuery.error ?? categoriesQuery.error;
    body = <ErrorState message={error instanceof ApiError ? error.message : "Could not load the duas. Please try again."} onRetry={refresh} />;
  } else if (categories.length === 0) {
    body = <EmptyState icon="moon-outline" title="No duas yet" message="Duas and adhkar will appear here once the institute adds them." />;
  } else {
    body = (
      <View style={{ gap: 20 }}>
        {slot && adhkarCategory ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <AdhkarNowCard kind={slot} nameUrdu={adhkarCategory.nameUrdu} onPress={() => openCategory(adhkarCategory.id)} />
          </Animated.View>
        ) : null}

        {todayQuery.data ? (
          <Animated.View entering={FadeInDown.duration(400).delay(100)}>
            <DuaOfTheDayCard dua={todayQuery.data} onPress={() => openDua(todayQuery.data!.id)} />
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.duration(400).delay(180)}>
          <Pressable
            onPress={openFavorites}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.favoritesRow,
              { backgroundColor: colors.backgroundElement, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
            ]}>
            <Ionicons name="heart" size={22} color="#ef4444" />
            <Text style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: "700" }}>Your favourites</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{favoriteCount}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>

        <View style={{ gap: 12 }}>
          <Text style={{ color: colors.text, fontSize: 19, fontWeight: "800" }}>Categories</Text>
          <View style={styles.grid}>
            {categories.map((category) => (
              <DuaCategoryCard key={category.id} category={category} width={cardWidth} onPress={() => openCategory(category.id)} />
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Duas and Adhkar" subtitle="Read, count and save your daily duas" />
      <ScrollView
        contentContainerStyle={{ padding: pad, gap: 20, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}>
        <View style={[styles.searchBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search duas"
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
        {body}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchBox: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14 },
  searchInput: { flex: 1, minHeight: 48, fontSize: 16 },
  favoritesRow: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, minHeight: 56 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
});