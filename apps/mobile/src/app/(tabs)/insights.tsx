import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card } from "@/components/ui";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function InsightsScreen() {
  const t = useTheme();
  const data = useStore((s) => s.data);
  const generateInsight = useStore((s) => s.generateInsight);
  const [pending, setPending] = useState(false);

  const latest = data.insights[0] ?? null;
  const recs = latest?.recommendations ?? [];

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

      {/* Pistes douces */}
      {recs.length > 0 && (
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
          <View style={{ gap: 10 }}>
            {recs.map((r, i) => (
              <Card key={i}>
                <Text style={{ fontSize: 14, lineHeight: 21, color: t.foreground }}>{r}</Text>
              </Card>
            ))}
          </View>
        </View>
      )}

      {/* Generate */}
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
          Aucune décision n'est prise à votre place — vous restez aux commandes.
        </Text>
      </View>
    </AppShell>
  );
}
