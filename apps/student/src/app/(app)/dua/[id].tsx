import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GradientHero } from "@/components/ui/gradient-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-views";
import { ReadingFonts } from "@/constants/fonts";
import { AdhkarCounter } from "@/features/duas/adhkar-counter";
import type { StudentDua } from "@/features/duas/types";
import { useAllDuas, useToggleFavorite } from "@/features/duas/use-duas";
import { useColors } from "@/hooks/use-colors";
import { useResponsive } from "@/hooks/use-responsive";
import { ApiError } from "@/lib/api";

type IconName = keyof typeof Ionicons.glyphMap;

function HeaderButton({ icon, label, onPress, color = "#ffffff" }: { icon: IconName; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} style={styles.headerButton}>
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  );
}

function Section({ title, titleUrdu, children }: { title: string; titleUrdu?: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <Animated.View
      entering={FadeInDown.duration(400)}
      style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
      <View style={styles.sectionHead}>
        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "800" }}>{title}</Text>
        {titleUrdu ? <Text style={{ color: colors.primary, fontFamily: ReadingFonts.urdu, fontSize: 14, lineHeight: 34 }}>{titleUrdu}</Text> : null}
      </View>
      {children}
    </Animated.View>
  );
}

export default function DuaDetailScreen() {
  const { id, category, favorites } = useLocalSearchParams<{ id: string; category?: string; favorites?: string }>();
  const router = useRouter();
  const colors = useColors();
  const { pad } = useResponsive();
  const insets = useSafeAreaInsets();
  const query = useAllDuas();
  const toggle = useToggleFavorite();
  const [textScale, setTextScale] = useState(1);

  const all = query.data ?? [];
  const dua = all.find((item) => item.id === id);
  const scope = favorites ? all.filter((item) => item.isFavorite) : category ? all.filter((item) => item.category.id === category) : all;
  const index = scope.findIndex((item) => item.id === id);
  const previous = index > 0 ? scope[index - 1] : undefined;
  const next = index >= 0 && index < scope.length - 1 ? scope[index + 1] : undefined;
  const suffix = favorites ? "?favorites=1" : category ? `?category=${category}` : "";

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/duas" as Href);
  }
  const goTo = (target: StudentDua) => router.replace(`/dua/${target.id}${suffix}` as Href);
  const resize = (step: number) => setTextScale((value) => Math.min(1.5, Math.max(0.85, Math.round((value + step) * 100) / 100)));

  async function share() {
    if (!dua) return;
    const parts = [dua.title, "", dua.arabic];
    if (dua.translationEnglish) parts.push("", dua.translationEnglish);
    if (dua.reference) parts.push("", `Reference: ${dua.reference}`);
    parts.push("", "Shared from Nomani Institute");
    await Share.share({ message: parts.join("\n") });
  }

  if (!dua) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <GradientHero style={{ paddingTop: insets.top + 12, paddingBottom: 20, paddingHorizontal: pad }}>
          <StatusBar style="light" />
          <HeaderButton icon="arrow-back" label="Go back" onPress={goBack} />
        </GradientHero>
        {query.isPending ? (
          <View style={{ padding: pad, gap: 14 }}>
            <Skeleton style={{ height: 200, width: "100%", borderRadius: 20 }} />
            <Skeleton style={{ height: 90, width: "100%", borderRadius: 20 }} />
          </View>
        ) : query.isError ? (
          <ErrorState
            message={query.error instanceof ApiError ? query.error.message : "Could not load this dua. Please try again."}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <EmptyState icon="moon-outline" title="Dua not available" message="This dua may have been removed." actionLabel="Go back" onAction={goBack} />
        )}
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <GradientHero style={{ paddingTop: insets.top + 12, paddingBottom: 20, paddingHorizontal: pad }}>
        <StatusBar style="light" />
        <View style={styles.headerRow}>
          <HeaderButton icon="arrow-back" label="Go back" onPress={goBack} />
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {dua.title}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {dua.category.name}
            </Text>
          </View>
          <HeaderButton icon="share-outline" label="Share this dua" onPress={() => void share()} />
          <HeaderButton
            icon={dua.isFavorite ? "heart" : "heart-outline"}
            label={dua.isFavorite ? "Remove from favourites" : "Add to favourites"}
            color={dua.isFavorite ? "#fca5a5" : "#ffffff"}
            onPress={() => toggle.mutate({ id: dua.id, on: !dua.isFavorite })}
          />
        </View>
      </GradientHero>

      <ScrollView contentContainerStyle={{ padding: pad, gap: 16, paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
        <Animated.View
          entering={FadeInDown.duration(450)}
          style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.sizeRow}>
            <Text style={{ flex: 1, color: colors.textSecondary, fontSize: 13 }}>Text size</Text>
            <Pressable onPress={() => resize(-0.1)} hitSlop={8} accessibilityLabel="Smaller text" style={[styles.sizeButton, { borderColor: colors.border }]}>
              <Text style={{ color: colors.text, fontWeight: "700", fontSize: 13 }}>A-</Text>
            </Pressable>
            <Pressable onPress={() => resize(0.1)} hitSlop={8} accessibilityLabel="Larger text" style={[styles.sizeButton, { borderColor: colors.border }]}>
              <Text style={{ color: colors.text, fontWeight: "700", fontSize: 17 }}>A+</Text>
            </Pressable>
          </View>
          <Text
            selectable
            style={{
              color: colors.text,
              fontFamily: ReadingFonts.arabic,
              fontSize: 30 * textScale,
              lineHeight: 64 * textScale,
              textAlign: "right",
              writingDirection: "rtl",
            }}>
            {dua.arabic}
          </Text>
        </Animated.View>

        {dua.repeatCount > 1 ? <AdhkarCounter key={dua.id} target={dua.repeatCount} /> : null}

        {dua.transliteration ? (
          <Section title="Transliteration">
            <Text style={{ color: colors.text, fontSize: 16 * textScale, lineHeight: 26 * textScale, fontStyle: "italic" }}>{dua.transliteration}</Text>
          </Section>
        ) : null}

        {dua.translationUrdu ? (
          <Section title="Meaning in Urdu" titleUrdu="ترجمہ">
            <Text
              selectable
              style={{
                color: colors.text,
                fontFamily: ReadingFonts.urdu,
                fontSize: 19 * textScale,
                lineHeight: 46 * textScale,
                textAlign: "right",
                writingDirection: "rtl",
              }}>
              {dua.translationUrdu}
            </Text>
          </Section>
        ) : null}

        {dua.translationEnglish ? (
          <Section title="Meaning in English">
            <Text selectable style={{ color: colors.text, fontSize: 16 * textScale, lineHeight: 25 * textScale }}>
              {dua.translationEnglish}
            </Text>
          </Section>
        ) : null}

        {dua.virtue ? (
          <Section title="Virtue">
            <Text style={{ color: colors.text, fontSize: 15 * textScale, lineHeight: 24 * textScale }}>{dua.virtue}</Text>
          </Section>
        ) : null}

        {dua.reference ? (
          <Section title="Reference">
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{dua.reference}</Text>
          </Section>
        ) : null}

        {index >= 0 && scope.length > 1 ? (
          <View style={styles.navRow}>
            <Pressable
              disabled={!previous}
              onPress={() => previous && goTo(previous)}
              accessibilityRole="button"
              style={[styles.navButton, { borderColor: colors.border, backgroundColor: colors.backgroundElement, opacity: previous ? 1 : 0.4 }]}>
              <Ionicons name="chevron-back" size={20} color={colors.text} />
              <Text style={{ color: colors.text, fontWeight: "700" }}>Previous</Text>
            </Pressable>
            <Pressable
              disabled={!next}
              onPress={() => next && goTo(next)}
              accessibilityRole="button"
              style={[styles.navButton, { borderColor: colors.border, backgroundColor: colors.backgroundElement, opacity: next ? 1 : 0.4 }]}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>Next</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.text} />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.18)" },
  headerTitle: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  headerSub: { color: "rgba(255,255,255,0.8)", fontSize: 13 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 10 },
  sizeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sizeButton: { minWidth: 40, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navRow: { flexDirection: "row", gap: 12 },
  navButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderRadius: 14, minHeight: 50 },
});