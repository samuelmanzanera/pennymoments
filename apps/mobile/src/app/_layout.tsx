import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, Text, View } from "react-native";
import {
  Fraunces_400Regular,
  Fraunces_500Medium,
  Fraunces_600SemiBold,
} from "@expo-google-fonts/fraunces";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { supabase } from "@/lib/supabase";
import { ONBOARDING_KEY } from "./onboarding";
import { FONTS, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const t = useTheme();

  const [fontsLoaded] = useFonts({
    Fraunces_400Regular,
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // undefined = still restoring (stored session + onboarding flag).
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [onboarded, setOnboarded] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    AsyncStorage.getItem(ONBOARDING_KEY)
      .then((v) => setOnboarded(v != null))
      .catch(() => setOnboarded(true));
    return () => subscription.unsubscribe();
  }, []);

  const ready = fontsLoaded && session !== undefined && onboarded !== undefined;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  // Branded boot screen, shown while fonts / session / flags restore.
  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: t.background,
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
        }}
      >
        <View
          style={{
            width: 68,
            height: 68,
            borderRadius: 22,
            backgroundColor: t.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="leaf" size={32} color={t.primaryForeground} />
        </View>
        <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 24, color: t.foreground }}>
          PennyMoments
        </Text>
        <ActivityIndicator color={t.mutedForeground} />
      </View>
    );
  }

  // Signed out: onboarding + login only (index routes to the right entry).
  if (!session) {
    return (
      <>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: t.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="login" />
        </Stack>
      </>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: t.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add" options={{ presentation: "modal" }} />
        <Stack.Screen name="revenues" options={{ presentation: "card" }} />
        <Stack.Screen name="summary" options={{ presentation: "card" }} />
        <Stack.Screen name="calendar" options={{ presentation: "card" }} />
      </Stack>
    </>
  );
}
