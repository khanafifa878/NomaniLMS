import { Amiri_400Regular, Amiri_700Bold } from "@expo-google-fonts/amiri";
import { NotoNastaliqUrdu_400Regular } from "@expo-google-fonts/noto-nastaliq-urdu";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useColorScheme } from "react-native";

import { AuthProvider, useAuth } from "@/features/auth/auth-context";
import { PlaceProvider } from "@/features/prayer/place-context";
import { SettingsProvider } from "@/features/settings/settings-context";

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { status } = useAuth();
  const queryClient = useQueryClient();
  const [fontsLoaded, fontError] = useFonts({ Amiri_400Regular, Amiri_700Bold, NotoNastaliqUrdu_400Regular });
  const fontsReady = fontsLoaded || fontError !== null;

  // Nothing from one student's session should still be on screen for the next one.
  useEffect(() => {
    if (status === "signedOut") queryClient.clear();
  }, [status, queryClient]);

  useEffect(() => {
    if (status !== "loading" && fontsReady) void SplashScreen.hideAsync();
  }, [status, fontsReady]);

  if (status === "loading" || !fontsReady) return null;

  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade", animationDuration: 350 }}>
      <Stack.Protected guard={status === "signedIn"}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={status === "signedOut"}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }),
  );

  return (
    <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
      <QueryClientProvider client={queryClient}>
        <SettingsProvider>
          <PlaceProvider>
        <AuthProvider>
          <StatusBar style="auto" />
          <RootNavigator />
        </AuthProvider>
      </PlaceProvider>
        </SettingsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
