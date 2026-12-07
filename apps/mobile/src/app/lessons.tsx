// ---------------------------------------------------------------------------
// Éducation financière — one lesson per week, at your pace.
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui";
import { LESSONS, currentLessonIndex } from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function LessonsScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const completed = data.education_progress?.completed ?? [];
  const currentIndex = currentLessonIndex(completed);

  const current = LESSONS[currentIndex];
  const remaining = LESSONS.filter((l) => !completed.includes(l.id)).length;

  return (
    <AppShell subtitle="Éducation financière" title="Les leçons" back={() => router.back()}>
      {/* Progress */}
      <Card style={{ backgroundColor: t.primary, borderColor: t.primary }}>
        <Text style={{ fontSize: 12, color: t.primaryForeground, opacity: 0.8 }}>
          {completed.length}/{LESSONS.length} leçons · {remaining} à découvrir
        </Text>
        <Text
          style={{
            fontFamily: FONTS.displayMedium,
            fontSize: 20,
            color: t.primaryForeground,
            marginTop: 4,
          }}
        >
          5 minutes par semaine, un réflexe de plus
        </Text>
      </Card>

      {/* Current lesson */}
      <Text
        style={{
          marginTop: 20,
          fontSize: 12,
          letterSpacing: 0.8,
          fontWeight: "600",
          color: t.primary,
          textTransform: "uppercase",
        }}
      >
        À lire cette semaine
      </Text>
      <Card onPress={() => router.push(`/lessons/${current.id}`)} style={{ marginTop: 8 }}>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Text style={{ fontSize: 28 }}>{current.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 17, color: t.foreground }}>
              {current.title}
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 18, color: t.mutedForeground, marginTop: 3 }}>
              {current.tagline}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
              <Ionicons name="time-outline" size={13} color={t.mutedForeground} />
              <Text style={{ fontSize: 11.5, color: t.mutedForeground }}>
                {current.minutes} min de lecture
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.mutedForeground} />
        </View>
      </Card>

      {/* All lessons */}
      <Text
        style={{
          marginTop: 22,
          fontSize: 12,
          letterSpacing: 0.8,
          fontWeight: "600",
          color: t.mutedForeground,
          textTransform: "uppercase",
        }}
      >
        Tout le programme
      </Text>
      <View style={{ marginTop: 8, gap: 8 }}>
        {LESSONS.map((l) => {
          const done = completed.includes(l.id);
          const isCurrent = l.id === current.id;
          return (
            <Pressable key={l.id} onPress={() => router.push(`/lessons/${l.id}`)}>
              <Card
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  opacity: done ? 0.75 : 1,
                  borderColor: isCurrent ? t.primary : t.border,
                }}
              >
                <Text style={{ fontSize: 20 }}>{l.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "500",
                      color: t.foreground,
                      textDecorationLine: done ? "line-through" : "none",
                    }}
                    numberOfLines={1}
                  >
                    {l.title}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: t.mutedForeground }} numberOfLines={1}>
                    {l.minutes} min
                  </Text>
                </View>
                {done ? (
                  <Ionicons name="checkmark-circle" size={20} color={t.success} />
                ) : (
                  <Ionicons name="chevron-forward" size={16} color={t.mutedForeground} />
                )}
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Text style={{ marginTop: 20, fontSize: 12, lineHeight: 17, color: t.mutedForeground }}>
        Chaque semaine, une nouvelle leçon s'ajoute — sans obligation. Les bases d'un budget serein,
        en français clair.
      </Text>
    </AppShell>
  );
}
