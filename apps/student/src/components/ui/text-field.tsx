import type { ReactNode } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

import { useColors } from "@/hooks/use-colors";

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  trailing?: ReactNode;
}

export function TextField({ label, error, trailing, style, ...inputProps }: TextFieldProps) {
  const colors = useColors();

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.box,
          { borderColor: error ? colors.destructive : colors.border, backgroundColor: colors.backgroundElement },
        ]}>
        <TextInput
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { color: colors.text }, style]}
          {...inputProps}
        />
        {trailing}
      </View>
      {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600" },
  box: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  input: { flex: 1, minHeight: 50, fontSize: 16 },
  error: { fontSize: 13 },
});
