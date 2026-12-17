import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text } from "react-native";

import { useGradients } from "@/hooks/use-colors";
import { useResponsive } from "@/hooks/use-responsive";
import { assetUrl } from "@/lib/config";
import type { StudentCategory } from "./types";

export function CategoryTile({ category }: { category: StudentCategory }) {
  const gradients = useGradients();
  const { rail, size } = useResponsive();
  const image = assetUrl(category.imageUrl);
  const width = rail(0.4, 128, 190);

  return (
    <LinearGradient colors={gradients.hero} style={[styles.tile, { width, height: Math.round(width * 0.7) }]}>
      {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} /> : null}
      <LinearGradient colors={["transparent", "rgba(0,0,0,0.72)"]} style={StyleSheet.absoluteFill} />
      <Text style={[styles.name, { fontSize: size(15) }]} numberOfLines={2}>
        {category.name}
      </Text>
      <Text style={[styles.count, { fontSize: size(12) }]}>
        {category.courseCount} course{category.courseCount === 1 ? "" : "s"}
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: 16, overflow: "hidden", justifyContent: "flex-end", padding: 12 },
  name: { color: "#ffffff", fontWeight: "700" },
  count: { color: "rgba(255,255,255,0.8)" },
});