// ---------------------------------------------------------------------------
// First-launch onboarding — three calm slides, then straight to login.
// Shown once per install (AsyncStorage flag).
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Dimensions,
  Pressable,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { Button } from "@/components/ui";
import { FONTS, useTheme } from "@/theme";

export const ONBOARDING_KEY = "pennymoments-onboarded-v1";

const SLIDES = [
  {
    icon: "people",
    title: "Un budget en famille",
    body: "Un budget commun, clair et serein. Chacun voit où va l'argent — sans feuille de calcul, sans reproches.",
  },
  {
    icon: "mic",
    title: "Dépensez à la voix",
    body: "« 12,50 euros à la boulangerie hier. » L'IA locale, sur votre téléphone, range tout à sa place.",
  },
  {
    icon: "leaf",
    title: "Dépenser en pleine conscience",
    body: "Des bilans hebdomadaires pensés pour la sérénité — l'idée n'est pas de tout automatiser, mais de garder le contrôle, en douceur.",
  },
] as const;

export default function OnboardingScreen() {
  const t = useTheme();
  const router = useRouter();
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const [index, setIndex] = useState(0);
  const width = Dimensions.get("window").width;
  const last = index === SLIDES.length - 1;

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, "1");
    router.replace("/login");
  };

  const next = () => {
    if (!last) {
      scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
    } else {
      finish();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <Pressable
        onPress={finish}
        accessibilityRole="button"
        accessibilityLabel="Passer l'introduction"
        hitSlop={12}
        style={{ position: "absolute", top: 68, right: 24, zIndex: 10 }}
      >
        <Text style={{ color: t.mutedForeground, fontSize: 15 }}>Passer</Text>
      </Pressable>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s) => (
          <View
            key={s.icon}
            style={{
              width,
              alignItems: "center",
              justifyContent: "center",
              padding: 44,
            }}
          >
            <View
              style={{
                width: 104,
                height: 104,
                borderRadius: 32,
                backgroundColor: t.primarySoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name={s.icon} size={46} color={t.primary} />
            </View>
            <Text
              style={{
                fontFamily: FONTS.displayMedium,
                fontSize: 30,
                color: t.foreground,
                textAlign: "center",
                marginTop: 36,
              }}
            >
              {s.title}
            </Text>
            <Text
              style={{
                fontSize: 16,
                lineHeight: 25,
                color: t.mutedForeground,
                textAlign: "center",
                marginTop: 14,
              }}
            >
              {s.body}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: 28, paddingBottom: 52, gap: 26 }}>
        <View style={{ flexDirection: "row", gap: 8, justifyContent: "center" }}>
          {SLIDES.map((s, i) => (
            <View
              key={s.icon}
              style={{
                width: i === index ? 22 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i === index ? t.primary : t.input,
              }}
            />
          ))}
        </View>
        <Button
          label={last ? "Commencer" : "Continuer"}
          onPress={next}
          style={{ alignSelf: "stretch" }}
        />
      </View>
    </View>
  );
}
