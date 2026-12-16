import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/ui/app-button";
import { GradientHero } from "@/components/ui/gradient-hero";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/features/auth/auth-context";
import { useColors } from "@/hooks/use-colors";
import { ApiError } from "@/lib/api";

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});

  async function handleSubmit() {
    const errors: { identifier?: string; password?: string } = {};
    if (identifier.trim().length < 3) errors.identifier = "Enter your email or phone number";
    if (password.length === 0) errors.password = "Enter your password";
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await signIn(identifier.trim(), password);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      <GradientHero style={{ paddingTop: insets.top + 36, paddingBottom: 60, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <View style={styles.header}>
          <Animated.View entering={FadeInDown.duration(600)} style={styles.logo}>
            <Text style={styles.logoText}>N</Text>
          </Animated.View>
          <Animated.Text entering={FadeInDown.duration(600).delay(150)} style={styles.title}>
            Nomani Institute
          </Animated.Text>
          <Animated.Text entering={FadeInDown.duration(600).delay(250)} style={styles.subtitle}>
            Sign in to continue learning
          </Animated.Text>
        </View>
      </GradientHero>

      <KeyboardAvoidingView style={styles.sheetWrap} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Animated.View
          entering={FadeInUp.duration(600).delay(200)}
          style={[styles.sheet, { backgroundColor: colors.background }]}>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <TextField
              label="Email or phone number"
              value={identifier}
              onChangeText={setIdentifier}
              error={fieldErrors.identifier}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
              autoComplete="username"
              returnKeyType="next"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              error={fieldErrors.password}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              trailing={
                <Pressable onPress={() => setShowPassword((value) => !value)} hitSlop={8}>
                  <Text style={{ color: colors.primary, fontWeight: "600" }}>{showPassword ? "Hide" : "Show"}</Text>
                </Pressable>
              }
            />

            {formError ? (
              <Animated.View entering={FadeInDown.duration(250)} style={[styles.errorBox, { borderColor: colors.destructive }]}>
                <Text style={{ color: colors.destructive }}>{formError}</Text>
              </Animated.View>
            ) : null}

            <AppButton title="Sign in" onPress={handleSubmit} loading={submitting} />
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { alignItems: "center", gap: 8 },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  logoText: { fontSize: 38, fontWeight: "700", color: "#ffffff" },
  title: { fontSize: 28, fontWeight: "700", color: "#ffffff", marginTop: 10 },
  subtitle: { fontSize: 15, color: "rgba(255,255,255,0.8)" },
  sheetWrap: { flex: 1, marginTop: -28 },
  sheet: { flex: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  form: { padding: 24, gap: 16 },
  errorBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
});
