import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";
import { Alert, Linking } from "react-native";

import { useAuth } from "@/features/auth/auth-context";
import type { AuthUser } from "@/features/auth/auth-context";
import { ApiError, api } from "@/lib/api";

// A square 512 pixel JPEG keeps the upload small, even on a slow connection.
async function prepare(uri: string): Promise<string> {
  const rendered = await ImageManipulator.manipulate(uri).resize({ width: 512 }).renderAsync();
  const saved = await rendered.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
  return saved.uri;
}

function showError(error: unknown) {
  Alert.alert("Could not update your photo", error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
}

export function useProfilePhoto() {
  const { replaceUser } = useAuth();
  const [busy, setBusy] = useState(false);

  const choose = useCallback(
    async (source: "camera" | "library") => {
      try {
        if (source === "camera") {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            Alert.alert("Camera access needed", "Allow camera access in your phone's settings to take a profile photo.", [
              { text: "Not now", style: "cancel" },
              { text: "Open settings", onPress: () => void Linking.openSettings() },
            ]);
            return;
          }
        }

        const options: ImagePicker.ImagePickerOptions = {
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.9,
        };
        const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
        if (result.canceled || result.assets.length === 0) return;

        setBusy(true);
        const uri = await prepare(result.assets[0].uri);
        const form = new FormData();
        form.append("file", new File(uri));
        const response = await api<{ user: AuthUser }>("/auth/me/avatar", { method: "POST", body: form });
        replaceUser(response.user);
      } catch (error) {
        showError(error);
      } finally {
        setBusy(false);
      }
    },
    [replaceUser],
  );

  const remove = useCallback(async () => {
    setBusy(true);
    try {
      const response = await api<{ user: AuthUser }>("/auth/me/avatar", { method: "DELETE" });
      replaceUser(response.user);
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }, [replaceUser]);

  const confirmRemove = useCallback(() => {
    Alert.alert("Remove your photo?", "Your initials will be shown instead.", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => void remove() },
    ]);
  }, [remove]);

  return { busy, choose, confirmRemove };
}