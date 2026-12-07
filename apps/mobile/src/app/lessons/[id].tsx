// ---------------------------------------------------------------------------
// Lesson detail — sections, takeaway, mini-quiz, completion.
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card } from "@/components/ui";
import { LESSONS } from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function LessonDetailScreen() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const completeLesson = useStore((s) => s.completeLesson);
  const data = useStore((s) => s.data);

  const lesson = LESSONS.find((l) => l.id === id);
  const alreadyDone = data.education_progress?.completed.includes(id ?? "") ?? false;
  const [chosen, setChosen] = useState<number | null>(null);

  if (!lesson) {
    return (
      <AppShell subtitle="Leçon" title="Introuvable" back={() => router.back()}>
        <Card>
          <Text style={{ fontSize: 14, color: t.mutedForeground }}>
            Cette leçon n'existe pas (ou plus).
          </Text>
          <Button
            label="Retour aux leçons"
            variant="outline"
            onPress={() => router.back()}
            style={{ marginTop: 12 }}
          />
        </Card>
      </AppShell>
    );
  }

  const quiz = lesson.quiz;
  const correct = chosen === (quiz?.answer ?? -1);

  const finish = () => {
    completeLesson(lesson.id);
    router.back();
  };

  return (
    <AppShell subtitle="Éducation financière" title={lesson.title} back={() => router.back()}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ fontSize: 24 }}>{lesson.icon}</Text>
          <Text style={{ fontSize: 13, color: t.mutedForeground }}>
            {lesson.tagline} · {lesson.minutes} min
          </Text>
        </View>

        {alreadyDone ? (
          <View
            style={{
              marginTop: 12,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: t.successSoft,
              borderRadius: 12,
              padding: 10,
            }}
          >
            <Ionicons name="checkmark-circle" size={16} color={t.success} />
            <Text style={{ fontSize: 12.5, color: t.success, fontWeight: "500" }}>
              Leçon terminée — bravo.
            </Text>
          </View>
        ) : null}

        {/* Sections */}
        <View style={{ marginTop: 16, gap: 14 }}>
          {lesson.sections.map((s, i) => (
            <Card key={i}>
              <Text
                style={{
                  fontFamily: FONTS.displayMedium,
                  fontSize: 16,
                  color: t.primary,
                }}
              >
                {s.heading}
              </Text>
              <Text style={{ fontSize: 14, lineHeight: 21, color: t.foreground, marginTop: 6 }}>
                {s.body}
              </Text>
            </Card>
          ))}
        </View>

        {/* Takeaway */}
        <View
          style={{
            marginTop: 16,
            borderRadius: 16,
            backgroundColor: t.accentSoft,
            borderWidth: 1,
            borderColor: t.accent,
            padding: 16,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              letterSpacing: 0.8,
              fontWeight: "600",
              color: t.accentForeground,
            }}
          >
            À RETENIR
          </Text>
          <Text style={{ fontSize: 14, lineHeight: 21, color: t.accentForeground, marginTop: 4 }}>
            {lesson.takeaway}
          </Text>
        </View>

        {/* Quiz */}
        {quiz ? (
          <Card style={{ marginTop: 16 }}>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 0.8,
                fontWeight: "600",
                color: t.mutedForeground,
              }}
            >
              MINI-QUIZ
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "600", color: t.foreground, marginTop: 6 }}>
              {quiz.question}
            </Text>
            <View style={{ marginTop: 10, gap: 8 }}>
              {quiz.choices.map((choice, i) => {
                const selected = chosen === i;
                const revealed = chosen !== null;
                const isAnswer = i === quiz.answer;
                return (
                  <Pressable
                    key={i}
                    disabled={revealed}
                    onPress={() => setChosen(i)}
                    style={({ pressed }) => ({
                      borderRadius: 12,
                      borderWidth: 1.5,
                      padding: 12,
                      borderColor: revealed
                        ? isAnswer
                          ? t.success
                          : selected
                            ? t.destructive
                            : t.border
                        : selected
                          ? t.primary
                          : t.input,
                      backgroundColor: revealed && isAnswer ? t.successSoft : t.background,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ fontSize: 13.5, color: t.foreground }}>{choice}</Text>
                  </Pressable>
                );
              })}
            </View>
            {chosen !== null ? (
              <Text
                style={{
                  marginTop: 10,
                  fontSize: 13,
                  color: correct ? t.success : t.destructive,
                  fontWeight: "500",
                }}
              >
                {correct
                  ? "Exact — bien joué."
                  : "Pas tout à fait : la bonne réponse est mise en évidence."}
              </Text>
            ) : null}
          </Card>
        ) : null}

        <Button
          label={alreadyDone ? "Revenir aux leçons" : "Marquer comme terminée"}
          variant={alreadyDone ? "outline" : "primary"}
          onPress={() => (alreadyDone ? router.back() : finish())}
          style={{ marginTop: 20, alignSelf: "stretch", marginBottom: 40 }}
        />
      </ScrollView>
    </AppShell>
  );
}
