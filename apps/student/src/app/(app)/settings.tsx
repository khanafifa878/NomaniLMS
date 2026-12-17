import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import { AppButton } from "@/components/ui/app-button";
import { BackHeader } from "@/components/ui/back-header";
import { usePlace } from "@/features/prayer/place-context";
import { useSettings } from "@/features/settings/settings-context";
import type { AsrMethod, PrayerMethod } from "@/features/settings/settings-context";
import { useColors } from "@/hooks/use-colors";
import { useResponsive } from "@/hooks/use-responsive";
import { formatHijriUrdu, toHijri } from "@/lib/hijri";

const METHODS: { key: PrayerMethod; label: string; note: string }[] = [
  { key: "Karachi", label: "University of Islamic Sciences, Karachi", note: "Common in India, Pakistan and Bangladesh" },
  { key: "MuslimWorldLeague", label: "Muslim World League", note: "Europe, the Far East and parts of America" },
  { key: "Egyptian", label: "Egyptian General Authority of Survey", note: "Africa, Syria and Lebanon" },
  { key: "UmmAlQura", label: "Umm al-Qura, Makkah", note: "Arabian Peninsula" },
  { key: "MoonsightingCommittee", label: "Moonsighting Committee", note: "Used worldwide" },
  { key: "NorthAmerica", label: "ISNA, North America", note: "United States and Canada" },
];

const ASR: { key: AsrMethod; label: string; note: string }[] = [
  { key: "Hanafi", label: "Hanafi", note: "Asr starts when a shadow is twice the object's length" },
  { key: "Shafi", label: "Shafi'i, Maliki, Hanbali", note: "Asr starts earlier, at one times the length" },
];

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 2, paddingHorizontal: 4 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>{title}</Text>
        {hint ? <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18 }}>{hint}</Text> : null}
      </View>
      <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>{children}</View>
    </View>
  );
}

function ChoiceRow({ label, note, selected, onPress, last }: { label: string; note?: string; selected: boolean; onPress: () => void; last?: boolean }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600" }}>{label}</Text>
        {note ? <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 17 }}>{note}</Text> : null}
      </View>
      <Ionicons
        name={selected ? "radio-button-on" : "radio-button-off"}
        size={22}
        color={selected ? colors.primary : colors.textSecondary}
      />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const { pad } = useResponsive();
  const { settings, update } = useSettings();
  const { place, locating, locateMe } = usePlace();
  const adjust = settings.hijriAdjust;
  const preview = formatHijriUrdu(toHijri(new Date(), adjust));
  const adjustLabel =
    adjust === 0 ? "Same as calculated" : `${adjust > 0 ? "+" : ""}${adjust} day${Math.abs(adjust) === 1 ? "" : "s"}`;

  async function useMyLocation() {
    const ok = await locateMe();
    if (!ok) {
      Alert.alert("Could not get your location", "Turn on location on your phone and allow it for this app, then try again.");
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title="Settings" subtitle="Prayer times and dates" />
      <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 48, gap: 24 }} showsVerticalScrollIndicator={false}>
        <Section title="Location" hint="Prayer times are calculated for this place.">
          <View style={[styles.row, { gap: 14 }]}>
            <Ionicons name="location" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: "700" }}>{place.label}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {place.source === "device" ? "From your phone's location" : "Default location"}
              </Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
            <AppButton title="Use my current location" variant="outline" onPress={() => void useMyLocation()} loading={locating} />
          </View>
        </Section>

        <Section title="Calculation method" hint="Choose the method your local masjid follows.">
          {METHODS.map((method, index) => (
            <ChoiceRow
              key={method.key}
              label={method.label}
              note={method.note}
              selected={settings.prayerMethod === method.key}
              onPress={() => update({ prayerMethod: method.key })}
              last={index === METHODS.length - 1}
            />
          ))}
        </Section>

        <Section title="Asr time">
          {ASR.map((option, index) => (
            <ChoiceRow
              key={option.key}
              label={option.label}
              note={option.note}
              selected={settings.asrMethod === option.key}
              onPress={() => update({ asrMethod: option.key })}
              last={index === ASR.length - 1}
            />
          ))}
        </Section>

        <Section title="Hijri date" hint="The date is calculated. If the moon was sighted a day earlier or later where you live, adjust it here.">
          <View style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Today</Text>
              <Text style={{ color: colors.text, fontSize: 18, lineHeight: 32, fontWeight: "700" }}>{preview}</Text>
            </View>
          </View>
          <View style={[styles.row, { gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
            <Text style={{ flex: 1, color: colors.text, fontSize: 15, fontWeight: "600" }}>Adjustment</Text>
            <Pressable
              disabled={adjust <= -2}
              onPress={() => update({ hijriAdjust: adjust - 1 })}
              accessibilityLabel="One day earlier"
              style={[styles.stepButton, { borderColor: colors.border, opacity: adjust <= -2 ? 0.4 : 1 }]}>
              <Ionicons name="remove" size={20} color={colors.text} />
            </Pressable>
            <Text style={{ minWidth: 112, textAlign: "center", color: colors.text, fontSize: 14, fontWeight: "600" }}>{adjustLabel}</Text>
            <Pressable
              disabled={adjust >= 2}
              onPress={() => update({ hijriAdjust: adjust + 1 })}
              accessibilityLabel="One day later"
              style={[styles.stepButton, { borderColor: colors.border, opacity: adjust >= 2 ? 0.4 : 1 }]}>
              <Ionicons name="add" size={20} color={colors.text} />
            </Pressable>
          </View>
          <View style={[styles.row, { gap: 12 }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600" }}>Start the day at Maghrib</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 17 }}>
                The Hijri date moves to the next day when Maghrib begins.
              </Text>
            </View>
            <Switch
              value={settings.hijriChangesAtMaghrib}
              onValueChange={(value) => update({ hijriChangesAtMaghrib: value })}
              trackColor={{ true: colors.primary, false: colors.backgroundSelected }}
              thumbColor="#ffffff"
            />
          </View>
        </Section>

        <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 18, textAlign: "center" }}>
          Prayer times are calculated and can differ by a few minutes from your local masjid.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  card: { borderWidth: 1, borderRadius: 18, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  stepButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});