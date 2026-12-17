import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppButton } from "@/components/ui/app-button";
import { BackHeader } from "@/components/ui/back-header";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/features/auth/auth-context";
import { useColors } from "@/hooks/use-colors";
import { ApiError } from "@/lib/api";

type Errors = { firstName?: string; lastName?: string; phone?: string };

export default function EditProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, updateProfile } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const phoneDigits = phone.replace(/[\s-]/g, "");
  const changed =
    firstName.trim() !== (user?.firstName ?? "") ||
    lastName.trim() !== (user?.lastName ?? "") ||
    phoneDigits !== (user?.phone ?? "");

  function validate(): Errors {
    const found: Errors = {};
    if (firstName.trim() === "") found.firstName = "Enter your first name";
    else if (firstName.trim().length > 60) found.firstName = "Use 60 characters or fewer";
    if (lastName.trim() === "") found.lastName = "Enter your last name";
    else if (lastName.trim().length > 60) found.lastName = "Use 60 characters or fewer";
    if (phoneDigits !== "" && !/^\+?\d{10,15}$/.test(phoneDigits)) found.phone = "Enter a valid phone number";
    if (phoneDigits === "" && !user?.email) found.phone = "Keep a phone number so you can sign in";
    return found;
  }

  async function save() {
    const found = validate();
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), phone: phoneDigits === "" ? null : phoneDigits });
      Alert.alert("Profile updated", "Your details have been saved.", [{ text: "OK", onPress: () => router.back() }]);
    } catch (error) {
      if (error instanceof ApiError && error.details.length > 0) {
        const fromServer: Errors = {};
        for (const detail of error.details) {
          if (detail.path === "firstName" || detail.path === "lastName" || detail.path === "phone") {
            fromServer[detail.path] = detail.message;
          }
        }
        setErrors(fromServer);
        if (Object.keys(fromServer).length === 0) setFormError(error.message);
      } else {
        setFormError(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title="Edit profile" subtitle="Update your name and phone number" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(450)} style={{ gap: 16 }}>
            <TextField label="First name" value={firstName} onChangeText={setFirstName} error={errors.firstName} autoCapitalize="words" textContentType="givenName" />
            <TextField label="Last name" value={lastName} onChangeText={setLastName} error={errors.lastName} autoCapitalize="words" textContentType="familyName" />
            <TextField label="Phone number" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" textContentType="telephoneNumber" placeholder="e.g. 9876543210" />

            <View style={{ gap: 6 }}>
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: "600" }}>Email</Text>
              <View style={[styles.readOnly, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
                <Text style={{ color: colors.textSecondary, fontSize: 16 }}>{user?.email ?? "Not added"}</Text>
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>To change your email, please contact the institute.</Text>
            </View>

            {formError ? (
              <View style={[styles.errorBox, { borderColor: colors.destructive }]}>
                <Text style={{ color: colors.destructive }}>{formError}</Text>
              </View>
            ) : null}

            <AppButton title="Save changes" onPress={save} loading={saving} disabled={!changed} />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  form: { padding: 24, paddingBottom: 48 },
  readOnly: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 50, justifyContent: "center" },
  errorBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
});
