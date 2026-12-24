import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { FlatList, StyleSheet, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { DuaListItem } from "@/features/duas/dua-list-item";
import { useAllDuas, useDuaCategories, useToggleFavorite } from "@/features/duas/use-duas";
import { useColors } from "@/hooks/use-colors";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { useResponsive } from "@/hooks/use-responsive";
import { ApiError } from "@/lib/api";

export default function DuaListScreen() {
  const { category, favorites } = useLocalSearchParams<{ category?: string; favorites?: string }>();
  const colors = useColors();
  const router = useRouter();
  const { pad } = useResponsive();
  const duasQuery = useAllDuas();
  const categoriesQuery = useDuaCategories();
  const toggle = useToggleFavorite();
  useRefreshOnFocus(duasQuery.refetch);

  const all = duasQuery.data ?? [];
  const items = favorites ? all.filter((dua) => dua.isFavorite) : category ? all.filter((dua) => dua.category.id === category) : all;
  const current = categoriesQuery.data?.find((item) => item.id === category);
  const title = favorites ? "Favourites" : (current?.name ?? "Duas");
  const subtitle = favorites ? "Duas you saved" : (current?.nameUrdu ?? "Duas and adhkar");
  const suffix = favorites ? "?favorites=1" : category ? `?category=${category}` : "";

  let body;
  if (duasQuery.isPending) {
    body = (
      <View style={{ padding: pad, gap: 12 }}>
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} style={{ height: 110, width: "100%", borderRadius: 18 }} />
        ))}
      </View>
    );
  } else if (duasQuery.isError && all.length === 0) {
    body = (
      <ErrorState
        message={duasQuery.error instanceof ApiError ? duasQuery.error.message : "Could not load the duas. Please try again."}
        onRetry={() => void duasQuery.refetch()}
      />
    );
  } else {
    body = (
      <FlatList
        data={items}
        keyExtractor={(dua) => dua.id}
        renderItem={({ item, index }) => (
          <DuaListItem
            dua={item}
            index={index}
            onPress={() => router.push(`/dua/${item.id}${suffix}` as Href)}
            onToggleFavorite={() => toggle.mutate({ id: item.id, on: !item.isFavorite })}
          />
        )}
        contentContainerStyle={{ padding: pad, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshing={duasQuery.isRefetching}
        onRefresh={() => void duasQuery.refetch()}
        ListEmptyComponent={
          favorites ? (
            <EmptyState icon="heart-outline" title="No favourites yet" message="Tap the heart on any dua to keep it here." />
          ) : (
            <EmptyState icon="moon-outline" title="Nothing here yet" message="Duas in this category will appear here." />
          )
        }
      />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title={title} subtitle={subtitle} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });