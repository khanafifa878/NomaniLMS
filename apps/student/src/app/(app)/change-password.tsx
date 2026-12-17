import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { BackHeader } from "@/components/ui/back-header";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/features/auth/auth-context";
import { useColors } from "@/hooks/use-colors";
import { ApiError } from "@/lib/api";

type Errors = { current?: string; next?: string; confirm?: string };

export default function ChangePasswordScreen() {
  const colors = useColors();
  const router = useRouter();
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (
    <Pressable onPress={() => setVisible((value) => !value)} hitSlop={8}>
      <Text style={{ color: colors.primary, fontWeight: "600" }}>{visible ? "Hide" : "Show"}</Text>
    </Pressable>
  );

  function validate(): Errors {
    const found: Errors = {};
    if (current === "") found.current = "Enter your current password";
    if (next.length < 8) found.next = "Use at least 8 characters";
    else if (!/[A-Za-z]/.test(next)) found.next = "Include at least one letter";
    else if (!/\d/.test(next)) found.next = "Include at least one number";
    else if (next === current) found.next = "Choose a password different from the current one";
    if (confirm !== next) found.confirm = "The passwords do not match";
    return found;
  }

  async function save() {
    const found = validate();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await changePassword(current, next);
      Alert.alert("Password changed", "Your password has been updated.", [{ text: "OK", onPress: () => router.back() }]);
    } catch (error) {
      if (error instanceof ApiError && error.details.some((detail) => detail.path === "newPassword")) {
        setErrors({ next: error.details.find((detail) => detail.path === "newPassword")?.message });
      } else {
        setFormError(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title="Change password" subtitle="Keep your account secure" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(450)} style={{ gap: 16 }}>
            <TextField label="Current password" value={current} onChangeText={setCurrent} error={errors.current} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} textContentType="password" trailing={toggle} />
            <TextField label="New password" value={next} onChangeText={setNext} error={errors.next} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} textContentType="newPassword" trailing={toggle} />
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: -8 }}>At least 8 characters, with a letter and a number.</Text>
            <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} error={errors.confirm} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} textContentType="newPassword" onSubmitEditing={save} returnKeyType="done" />

            {formError ? (
              <View style={[styles.errorBox, { borderColor: colors.destructive }]}>
                <Text style={{ color: colors.destructive }}>{formError}</Text>
              </View>
            ) : null}

            <AppButton title="Update password" onPress={save} loading={saving} />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  form: { padding: 24, paddingBottom: 48 },
  errorBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
});
