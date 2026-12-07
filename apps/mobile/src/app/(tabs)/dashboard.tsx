import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card, IconButton, Progress } from "@/components/ui";
import { dayShort, eur, monthOverview, monthLabel, currentMonth } from "@pennymoments/shared";
import { refreshWeeklyReminder } from "@/lib/notifications";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

const ACTIONS = [
  { to: "/revenues", label: "Revenus", icon: "trending-up-outline" },
  { to: "/calendar", label: "Calendrier", icon: "calendar-outline" },
  { to: "/summary", label: "Bilan mois", icon: "pie-chart-outline" },
] as const;

export default function DashboardScreen() {
  const t = useTheme();
  const data = useStore((s) => s.data);
  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);

  // The weekly reminder's content follows the latest bilan — re-schedule on
  // every app open (best-effort, native only, no-op unless enabled).
  useEffect(() => {
    refreshWeeklyReminder(data);
  }, [data]);

  const action = (
    <IconButton onPress={() => router.navigate("/(tabs)/settings")}>
      <Ionicons name="log-out-outline" size={20} color={t.foreground} />
    </IconButton>
  );

  if (!overview.budget) {
    return (
      <AppShell subtitle={monthLabel(month, year)} title="Commençons" action={action}>
        <Card style={{ padding: 24, alignItems: "center" }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              backgroundColor: t.primarySoft,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            <Ionicons name="sparkles" size={24} color={t.primary} />
          </View>
          <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 20, color: t.foreground }}>
            Créez votre premier budget
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: t.mutedForeground,
              marginTop: 8,
              textAlign: "center",
              lineHeight: 19,
            }}
          >
            Quelques catégories suffisent — vous pourrez ajuster à tout moment.
          </Text>
          <Button
            label="Configurer mon budget"
            onPress={() => router.navigate("/(tabs)/budget")}
            style={{ marginTop: 20, alignSelf: "stretch" }}
          />
        </Card>
      </AppShell>
    );
  }

  const total = overview.budget.total_budget;
  const spent = overview.totalSpent;
  const remaining = total - spent;
  const pct = total > 0 ? Math.min(100, (spent / total) * 100) : 0;

  return (
    <AppShell subtitle={monthLabel(month, year)} title="Bonjour 👋" action={action}>
      {/* Hero card */}
      <View
        style={{
          borderRadius: 24,
          backgroundColor: t.primary,
          padding: 24,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            letterSpacing: 1.8,
            textTransform: "uppercase",
            color: t.primaryForeground,
            opacity: 0.7,
            fontWeight: "500",
          }}
        >
          Reste à dépenser
        </Text>
        <Text
          style={{
            fontFamily: FONTS.displayMedium,
            fontSize: 44,
            color: t.primaryForeground,
            marginTop: 8,
          }}
        >
          {eur(Math.max(0, remaining))}
        </Text>
        <View
          style={{
            marginTop: 16,
            height: 6,
            borderRadius: 3,
            backgroundColor: `${t.primaryForeground}26`,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${Math.round(pct)}%`,
              height: 6,
              borderRadius: 3,
              backgroundColor: `${t.primaryForeground}CC`,
            }}
          />
        </View>
        <View style={{ marginTop: 12, flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 11, color: t.primaryForeground, opacity: 0.8 }}>
            {eur(spent)} dépensés
          </Text>
          <Text style={{ fontSize: 11, color: t.primaryForeground, opacity: 0.8 }}>
            sur {eur(total)}
          </Text>
        </View>
      </View>

      {/* Voice CTA — prominent call to action */}
      <Card
        onPress={() => router.push("/voice" as never)}
        style={{
          marginTop: 20,
          padding: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          backgroundColor: t.primarySoft,
          borderColor: t.primary,
        }}
      >
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 23,
            backgroundColor: t.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="mic" size={22} color={t.primaryForeground} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 16, color: t.foreground }}>
            Dépense à la voix
          </Text>
          <Text style={{ fontSize: 12.5, color: t.mutedForeground, marginTop: 2 }}>
            « 12,50 euros à la boulangerie » — l'IA la note
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={t.mutedForeground} />
      </Card>

      {/* Quick actions */}
      <View style={styles.actionsRow}>
        {ACTIONS.map((a) => (
          <Card
            key={a.label}
            onPress={() => router.push(a.to as never)}
            style={{ flex: 1, alignItems: "center", gap: 6, paddingVertical: 14 }}
          >
            <View style={[styles.actionIcon, { backgroundColor: t.primarySoft }]}>
              <Ionicons name={a.icon} size={22} color={t.primary} />
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: "500", color: t.foreground }}>
              {a.label}
            </Text>
          </Card>
        ))}
      </View>

      {/* Categories */}
      <View style={{ marginTop: 24 }}>
        <Text
          style={{
            fontFamily: FONTS.displayMedium,
            fontSize: 20,
            color: t.foreground,
            marginBottom: 12,
          }}
        >
          Catégories
        </Text>
        <View style={{ gap: 10 }}>
          {overview.categories.length === 0 && (
            <Text style={{ fontSize: 13, color: t.mutedForeground }}>
              Aucune catégorie.{" "}
              <Text
                onPress={() => router.navigate("/(tabs)/budget")}
                style={{ color: t.primary, textDecorationLine: "underline" }}
              >
                En ajouter
              </Text>
              .
            </Text>
          )}
          {overview.categories.map((c) => {
            const s = overview.spentByCat[c.id] ?? 0;
            const p = c.planned_amount;
            const ratio = p > 0 ? Math.min(100, (s / p) * 100) : 0;
            const over = s > p && p > 0;
            return (
              <Card key={c.id} style={{ padding: 16 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontWeight: "500", fontSize: 14, color: t.foreground }}>
                    {c.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontVariant: ["tabular-nums"],
                      color: over ? t.destructive : t.mutedForeground,
                    }}
                  >
                    {eur(s)} / {eur(p)}
                  </Text>
                </View>
                <Progress value={ratio} height={8} fillColor={over ? t.destructive : undefined} />
              </Card>
            );
          })}
        </View>
      </View>

      {/* Recent */}
      {overview.expenses.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 20,
              color: t.foreground,
              marginBottom: 12,
            }}
          >
            Dernières dépenses
          </Text>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {overview.expenses.slice(0, 6).map((e, i) => (
              <View key={e.id}>
                {i > 0 && <View style={{ height: 1, backgroundColor: t.border }} />}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <View style={{ flexShrink: 1, paddingRight: 8 }}>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 14, fontWeight: "500", color: t.foreground }}
                    >
                      {e.merchant || "Dépense"}
                    </Text>
                    <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                      {dayShort(e.date)}
                    </Text>
                  </View>
                  <Text
                    style={{ fontSize: 14, fontVariant: ["tabular-nums"], color: t.foreground }}
                  >
                    {eur(e.amount)}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        </View>
      )}

      {/* Mindfulness tip */}
      <View
        style={{
          marginTop: 24,
          borderRadius: 16,
          backgroundColor: t.accentSoft,
          borderWidth: 1,
          borderColor: t.accent,
          padding: 16,
          flexDirection: "row",
          gap: 12,
          alignItems: "flex-start",
        }}
      >
        <Ionicons
          name="trending-up"
          size={20}
          color={t.accentForeground}
          style={{ marginTop: 2 }}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "500", color: t.accentForeground }}>
            Restez conscient·e
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: t.accentForeground,
              opacity: 0.8,
              marginTop: 2,
              lineHeight: 17,
            }}
          >
            L'idée n'est pas de tout automatiser, mais de garder le contrôle, en douceur.
          </Text>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  actionsRow: {
    marginTop: 20,
    flexDirection: "row",
    gap: 12,
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
