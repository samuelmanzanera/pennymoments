import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { View, Text } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Card, Progress } from "@/components/ui";
import { currentMonth, eur, monthLabel, monthOverview } from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function SummaryScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);

  // The web counts only non-planned ("réalisé") expenses.
  const realized = overview.expenses.filter((e) => !e.is_planned);
  const totalRevenue = overview.totalRevenue;
  const totalExpenses = realized.reduce((s, e) => s + e.amount, 0);
  const fixed = realized.filter((e) => e.is_fixed).reduce((s, e) => s + e.amount, 0);
  const variable = totalExpenses - fixed;
  const balance = totalRevenue - totalExpenses;
  const budgetTotal = overview.budget?.total_budget ?? 0;
  const budgetRatio = budgetTotal > 0 ? (totalExpenses / budgetTotal) * 100 : 0;

  const spentByCat = new Map<string, number>();
  for (const e of realized) {
    if (e.category_id)
      spentByCat.set(e.category_id, (spentByCat.get(e.category_id) ?? 0) + e.amount);
  }
  const topCats = [...spentByCat.entries()]
    .map(([id, amt]) => ({ cat: overview.categories.find((c) => c.id === id), amt }))
    .filter((x) => x.cat)
    .sort((a, b) => b.amt - a.amt)
    .slice(0, 5);

  const healthy = balance >= 0 && (budgetTotal === 0 || totalExpenses <= budgetTotal);

  return (
    <AppShell
      subtitle={monthLabel(month, year)}
      title="Bilan mensuel"
      bottomPad={32}
      back={() => router.back()}
    >
      {/* Health banner */}
      <View
        style={{
          borderRadius: 24,
          padding: 20,
          flexDirection: "row",
          gap: 12,
          alignItems: "flex-start",
          backgroundColor: healthy ? t.successSoft : t.destructiveSoft,
          borderWidth: 1,
          borderColor: healthy ? `${t.success}33` : `${t.destructive}33`,
        }}
      >
        <Ionicons
          name={healthy ? "checkmark-circle-outline" : "warning-outline"}
          size={24}
          color={healthy ? t.primary : t.destructive}
          style={{ marginTop: 2 }}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "500", fontSize: 14, color: t.foreground }}>
            {healthy ? "Tout va bien" : "Attention à votre équilibre"}
          </Text>
          <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
            {healthy
              ? "Vos dépenses restent sous vos revenus et votre budget."
              : "Vos dépenses dépassent vos revenus ou votre budget prévu."}
          </Text>
        </View>
      </View>

      {/* Key figures */}
      <View style={{ marginTop: 20, flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Stat
          label="Revenus"
          value={eur(totalRevenue)}
          icon={<Ionicons name="trending-up" size={15} color={t.primary} />}
        />
        <Stat
          label="Dépenses"
          value={eur(totalExpenses)}
          icon={<Ionicons name="trending-down" size={15} color={t.destructive} />}
        />
        <Stat
          label="Solde net"
          value={eur(balance)}
          valueColor={balance < 0 ? t.destructive : t.primary}
        />
        <Stat label="Budget prévu" value={eur(budgetTotal)} />
      </View>

      {/* Budget vs réalité */}
      {budgetTotal > 0 && (
        <Card style={{ marginTop: 24 }}>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 18,
              color: t.foreground,
              marginBottom: 12,
            }}
          >
            Budget vs réalité
          </Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
            <Text style={{ fontSize: 12, color: t.mutedForeground }}>
              {eur(totalExpenses)} dépensés
            </Text>
            <Text style={{ fontSize: 12, color: t.mutedForeground }}>sur {eur(budgetTotal)}</Text>
          </View>
          <Progress
            value={Math.min(100, budgetRatio)}
            height={10}
            fillColor={budgetRatio > 100 ? t.destructive : undefined}
          />
          <Text
            style={{
              fontSize: 12,
              marginTop: 8,
              color: budgetRatio > 100 ? t.destructive : t.mutedForeground,
            }}
          >
            {budgetRatio > 100
              ? `Vous avez dépassé de ${eur(totalExpenses - budgetTotal)}.`
              : `Il reste ${eur(budgetTotal - totalExpenses)} à dépenser.`}
          </Text>
        </Card>
      )}

      {/* Fixe vs variable */}
      {totalExpenses > 0 && (
        <Card style={{ marginTop: 24 }}>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 18,
              color: t.foreground,
              marginBottom: 12,
            }}
          >
            Fixe vs variable
          </Text>
          <View
            style={{
              flexDirection: "row",
              height: 12,
              borderRadius: 6,
              overflow: "hidden",
              backgroundColor: t.muted,
            }}
          >
            <View
              style={{ width: `${(fixed / totalExpenses) * 100}%`, backgroundColor: t.primary }}
            />
            <View
              style={{
                width: `${(variable / totalExpenses) * 100}%`,
                backgroundColor: `${t.accentForeground}99`,
              }}
            />
          </View>
          <View style={{ marginTop: 12, flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.primary }} />
              <Text style={{ fontSize: 12, color: t.foreground }}>Fixe : {eur(fixed)}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: `${t.accentForeground}99`,
                }}
              />
              <Text style={{ fontSize: 12, color: t.foreground }}>Variable : {eur(variable)}</Text>
            </View>
          </View>
        </Card>
      )}

      {/* Top dépenses */}
      {topCats.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 20,
              color: t.foreground,
              marginBottom: 12,
            }}
          >
            Top dépenses
          </Text>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {topCats.map(({ cat, amt }, i) => (
              <View key={cat!.id}>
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
                  <Text style={{ fontSize: 14, color: t.foreground }}>
                    <Text
                      style={{ color: t.mutedForeground, fontVariant: ["tabular-nums"] as never }}
                    >
                      {i + 1}.{" "}
                    </Text>
                    {cat!.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: "500",
                      fontVariant: ["tabular-nums"],
                      color: t.foreground,
                    }}
                  >
                    {eur(amt)}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        </View>
      )}
    </AppShell>
  );
}

function Stat({
  label,
  value,
  icon,
  valueColor,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  valueColor?: string;
}) {
  const t = useTheme();
  return (
    <Card style={{ width: "47.5%", padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {icon}
        <Text
          style={{
            fontSize: 11,
            letterSpacing: 0.8,
            textTransform: "uppercase",
            color: t.mutedForeground,
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          fontFamily: FONTS.displayMedium,
          fontSize: 24,
          marginTop: 6,
          fontVariant: ["tabular-nums"] as never,
          color: valueColor ?? t.foreground,
        }}
      >
        {value}
      </Text>
    </Card>
  );
}
