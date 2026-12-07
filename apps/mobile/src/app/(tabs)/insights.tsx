import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card, IconButton } from "@/components/ui";
import {
  LESSONS,
  currentLessonIndex,
  currentMonth,
  generateSuggestions,
  isDismissed,
  monthOverview,
  type CoachSuggestion,
} from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";
import { coachEngine } from "@/lib/coach/engine";
import type { CoachEnhanceContext } from "@/lib/coach/prompt";

export default function InsightsScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const generateInsight = useStore((s) => s.generateInsight);
  const dismissSuggestion = useStore((s) => s.dismissSuggestion);
  const [pending, setPending] = useState(false);

  const latest = data.insights[0] ?? null;

  // The coach re-evaluates on every data change — suggestions are derived,
  // the feedback loop (dismissals) is what persists.
  const baseSuggestions = useMemo(
    () => generateSuggestions(data).filter((s) => !isDismissed(data.coach_feedback, s.id)),
    [data],
  );

  // Agentic layer: on-device LLM rewrites tone only (ids + amounts validated).
  // `polished` holds the enhanced list for the current baseSuggestions; null
  // means "not enhanced yet". State is reset during render when the base
  // changes (official "adjust state when props change" pattern — no effect
  // setState), and the async pass below never blocks the UI.
  const [prevBase, setPrevBase] = useState(baseSuggestions);
  const [polished, setPolished] = useState<CoachSuggestion[] | null>(null);
  if (prevBase !== baseSuggestions) {
    setPrevBase(baseSuggestions);
    setPolished(null);
  }
  const suggestions = polished ?? baseSuggestions;
  const polishedChanged =
    polished !== null && polished.some((s, i) => s.body !== baseSuggestions[i]?.body);

  useEffect(() => {
    if (!coachEngine.isNative || polished !== null || baseSuggestions.length === 0) return;
    let cancelled = false;
    const { month, year } = currentMonth();
    const overview = monthOverview(data, month, year);
    const enhanceContext: CoachEnhanceContext = {
      profileName: data.profile.name,
      monthIncome: overview.totalRevenue,
      monthSpent: overview.totalSpent,
      monthExpenseCount: overview.expenses.length,
      completedLessons: data.education_progress?.completed.length ?? 0,
    };
    coachEngine
      .enhance(baseSuggestions, enhanceContext)
      .then((result) => {
        if (!cancelled) setPolished(result);
      })
      .catch(() => {
        if (!cancelled) setPolished(baseSuggestions);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polished, baseSuggestions]);

  const completed = data.education_progress?.completed ?? [];
  const lesson = LESSONS[currentLessonIndex(completed)];

  const run = () => {
    if (pending) return;
    setPending(true);
    // Small delay keeps the same feel as the web's server round-trip.
    setTimeout(() => {
      generateInsight();
      setPending(false);
    }, 700);
  };

  return (
    <AppShell subtitle="Bilan IA" title="Cette semaine">
      {/* Résumé hero */}
      <View style={{ borderRadius: 24, backgroundColor: t.primary, padding: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Ionicons name="sparkles" size={15} color={t.primaryForeground} />
          <Text
            style={{
              fontSize: 11,
              letterSpacing: 1.8,
              textTransform: "uppercase",
              color: t.primaryForeground,
              opacity: 0.8,
              fontWeight: "500",
            }}
          >
            Résumé
          </Text>
        </View>
        <Text style={{ fontSize: 15, lineHeight: 24, color: t.primaryForeground }}>
          {latest
            ? latest.summary
            : "Aucun bilan pour l'instant. Lancez votre premier résumé hebdomadaire ci-dessous."}
        </Text>
      </View>

      {/* Coach suggestions — observe → suggest → feedback */}
      <View style={{ marginTop: 24 }}>
        <Text
          style={{
            fontFamily: FONTS.displayMedium,
            fontSize: 20,
            color: t.foreground,
            marginBottom: 12,
          }}
        >
          Pistes douces
        </Text>
        {suggestions.length === 0 ? (
          <Card>
            <Text style={{ fontSize: 14, lineHeight: 21, color: t.mutedForeground }}>
              Rien à signaler cette semaine — tout va bien. Revenez après avoir noté quelques
              dépenses.
            </Text>
          </Card>
        ) : (
          <View style={{ gap: 10 }}>
            {suggestions.map((s) => (
              <Card key={s.id}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14.5, fontWeight: "600", color: t.foreground }}>
                      {s.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13.5,
                        lineHeight: 20,
                        color: t.mutedForeground,
                        marginTop: 4,
                      }}
                    >
                      {s.body}
                    </Text>
                    {s.action ? (
                      <Button
                        label={s.action.label}
                        variant="outline"
                        height={38}
                        onPress={() => router.push(s.action!.href as never)}
                        style={{ marginTop: 12, alignSelf: "flex-start" }}
                      />
                    ) : null}
                  </View>
                  <IconButton onPress={() => dismissSuggestion(s.id)} size={28}>
                    <Ionicons name="close" size={16} color={t.mutedForeground} />
                  </IconButton>
                </View>
              </Card>
            ))}
          </View>
        )}
        <Text
          style={{ fontSize: 12, color: t.mutedForeground, textAlign: "center", marginTop: 12 }}
        >
          Basé sur vos dépenses réelles, recalculé à chaque ouverture. Ignorer une piste la met en
          pause deux semaines.{polishedChanged ? " Formulé localement sur votre téléphone." : ""}
        </Text>
      </View>

      {/* Leçon de la semaine */}
      <Card onPress={() => router.push("/lessons")} style={{ marginTop: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontSize: 26 }}>{lesson.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 0.8,
                fontWeight: "600",
                color: t.primary,
                textTransform: "uppercase",
              }}
            >
              Leçon de la semaine
            </Text>
            <Text
              style={{
                fontFamily: FONTS.displayMedium,
                fontSize: 16,
                color: t.foreground,
                marginTop: 2,
              }}
            >
              {lesson.title}
            </Text>
            <Text
              style={{ fontSize: 12.5, color: t.mutedForeground, marginTop: 2 }}
              numberOfLines={1}
            >
              {lesson.tagline} · {lesson.minutes} min
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.mutedForeground} />
        </View>
      </Card>

      {/* Discuter avec le coach */}
      <Card onPress={() => router.push("/coach")} style={{ marginTop: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              backgroundColor: t.primarySoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="chatbubbles-outline" size={20} color={t.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 16, color: t.foreground }}>
              Discuter avec votre coach
            </Text>
            <Text
              style={{ fontSize: 12.5, color: t.mutedForeground, marginTop: 2 }}
              numberOfLines={1}
            >
              Posez vos questions — il connaît vos chiffres, sur votre téléphone.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={t.mutedForeground} />
        </View>
      </Card>

      {/* Generate weekly summary */}
      <View style={{ marginTop: 24 }}>
        <Button
          label={pending ? "Génération en cours…" : "Générer un nouveau bilan"}
          variant="outline"
          height={48}
          onPress={run}
          disabled={pending}
          icon={<Ionicons name="refresh" size={17} color={t.foreground} />}
          style={{ alignSelf: "stretch" }}
        />
        <Text
          style={{ fontSize: 12, color: t.mutedForeground, textAlign: "center", marginTop: 12 }}
        >
          Votre coach analyse vos 7 derniers jours en quelques secondes.
        </Text>
      </View>

      {/* Disclaimer */}
      <View
        style={{
          marginTop: 32,
          borderRadius: 16,
          backgroundColor: t.accentSoft,
          borderWidth: 1,
          borderColor: t.accent,
          padding: 16,
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: "500", color: t.accentForeground }}>
          L'IA est une compagne, pas un pilote
        </Text>
        <Text
          style={{
            fontSize: 12,
            color: t.accentForeground,
            opacity: 0.8,
            marginTop: 4,
            lineHeight: 17,
          }}
        >
          Aucune décision n'est prise à votre place — vous restez aux commandes. Tout se calcule sur
          votre téléphone.
        </Text>
      </View>
    </AppShell>
  );
}
