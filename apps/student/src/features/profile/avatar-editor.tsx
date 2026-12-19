import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { ActionSheet } from "@/components/ui/action-sheet";
import type { SheetAction } from "@/components/ui/action-sheet";
import { useAuth } from "@/features/auth/auth-context";
import { useColors, useGradients } from "@/hooks/use-colors";
import { assetUrl } from "@/lib/config";
import { useProfilePhoto } from "./use-profile-photo";

// The student's photo with a camera badge. Tapping it opens the choices.
export function AvatarEditor({ size = 96 }: { size?: number }) {
  const colors = useColors();
  const gradients = useGradients();
  const { user } = useAuth();
  const photo = useProfilePhoto();
  const [open, setOpen] = useState(false);

  const image = assetUrl(user?.avatarUrl);
  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();

  const actions: SheetAction[] = [
    { label: "Take a photo", icon: "camera-outline", onPress: () => void photo.choose("camera") },
    { label: "Choose from gallery", icon: "images-outline", onPress: () => void photo.choose("library") },
  ];
  if (user?.avatarUrl) {
    actions.push({ label: "Remove photo", icon: "trash-outline", destructive: true, onPress: photo.confirmRemove });
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={photo.busy}
        accessibilityRole="button"
        accessibilityLabel="Change profile photo"
        style={{ width: size, height: size }}>
        <LinearGradient colors={gradients.button} style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
          {image ? (
            <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
          ) : (
            <Text style={[styles.initials, { color: colors.primaryForeground, fontSize: size * 0.34 }]}>{initials}</Text>
          )}
          {photo.busy ? (
            <View style={styles.overlay}>
              <ActivityIndicator color="#ffffff" />
            </View>
          ) : null}
        </LinearGradient>
        <View style={[styles.badge, { backgroundColor: colors.primary, borderColor: colors.background }]}>
          <Ionicons name="camera" size={16} color={colors.primaryForeground} />
        </View>
      </Pressable>

      <ActionSheet visible={open} title="Profile photo" actions={actions} onClose={() => setOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
  initials: { fontWeight: "800" },
  overlay: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.45)" },
  badge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
});