// ---------------------------------------------------------------------------
// Budget creation wizard — pick a template, adjust the amounts, done.
// Steps: 1) template (or blank) → 2) income + editable amounts → 3) review.
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Progress } from "@/components/ui";
import {
  BUDGET_TEMPLATES,
  BudgetTemplate,
  ROLE_LABELS,
  buildTemplateCategories,
  currentMonth,
  eur,
  monthLabel,
  monthOverview,
  type CategoryRole,
} from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

interface EditableRow {
  name: string;
  amount: number;
  role: CategoryRole;
  fixed: boolean;
}

const ROLES: CategoryRole[] = ["essentiel", "envie", "avenir"];

export default function BudgetWizardScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const createBudgetFromTemplate = useStore((s) => s.createBudgetFromTemplate);

  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [template, setTemplate] = useState<BudgetTemplate | null>(null);
  const [incomeText, setIncomeText] = useState(
    overview.totalRevenue > 0 ? String(Math.round(overview.totalRevenue)) : "",
  );
  const [rows, setRows] = useState<EditableRow[]>([]);

  const income = Number(incomeText.replace(",", ".")) || 0;
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const left = income - total;

  const choose = (t0: BudgetTemplate) => {
    const built = buildTemplateCategories(t0, income > 0 ? income : 2000);
    setTemplate(t0);
    setRows(built.categories.map((c) => ({ ...c })));
    setStep(2);
  };

  const updateAmount = (name: string, text: string) => {
    const value = Number(text.replace(",", "."));
    setRows((prev) =>
      prev.map((r) =>
        r.name === name ? { ...r, amount: Number.isFinite(value) && value >= 0 ? value : 0 } : r,
      ),
    );
  };

  const roleShares = useMemo(() => {
    const map: Record<CategoryRole, number> = { essentiel: 0, envie: 0, avenir: 0 };
    for (const r of rows) map[r.role] += r.amount;
    return map;
  }, [rows]);

  const grouped = useMemo(() => {
    const groups: Record<CategoryRole, EditableRow[]> = { essentiel: [], envie: [], avenir: [] };
    for (const r of rows) groups[r.role].push(r);
    return groups;
  }, [rows]);

  const create = () => {
    createBudgetFromTemplate(rows.map((r) => ({ name: r.name, amount: r.amount })));
    router.replace("/(tabs)/budget");
  };

  const header = (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {[1, 2, 3].map((s) => (
          <View
            key={s}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor: s <= step ? t.primary : t.muted,
            }}
          />
        ))}
      </View>
      <Text style={{ marginTop: 8, fontSize: 12, color: t.mutedForeground }}>
        {step === 1 && "Étape 1 sur 3 · Choisissez un modèle"}
        {step === 2 && `Étape 2 sur 3 · Ajustez ${template?.name ?? "le modèle"}`}
        {step === 3 && "Étape 3 sur 3 · Vérifiez et validez"}
      </Text>
    </View>
  );

  // --- Step 1: template choice ---------------------------------------------
  if (step === 1) {
    return (
      <AppShell subtitle="Nouveau budget" title={monthLabel(month, year)} back={() => router.back()}>
        {header}
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text
            style={{ fontSize: 14, lineHeight: 21, color: t.mutedForeground, marginBottom: 16 }}
          >
            Partez d'un plan éprouvé, calculé sur vos revenus — puis ajustez chaque ligne à votre
            vie.
          </Text>
          <View style={{ gap: 12 }}>
            {BUDGET_TEMPLATES.map((t0) => (
              <Card key={t0.id} onPress={() => choose(t0)}>
                <Text style={{ fontSize: 26 }}>{t0.emoji}</Text>
                <Text
                  style={{
                    fontFamily: FONTS.displayMedium,
                    fontSize: 18,
                    color: t.foreground,
                    marginTop: 6,
                  }}
                >
                  {t0.name}
                </Text>
                <Text
                  style={{ fontSize: 13, lineHeight: 18, color: t.mutedForeground, marginTop: 4 }}
                >
                  {t0.description}
                </Text>
                <Text style={{ marginTop: 10, fontSize: 12, fontWeight: "500", color: t.primary }}>
                  {t0.categories.length} catégories pré-remplies
                </Text>
              </Card>
            ))}
          </View>
          <Button
            label="Partir de zéro, sans modèle"
            variant="ghost"
            icon={<Ionicons name="pencil-outline" size={16} color={t.mutedForeground} />}
            onPress={() => router.back()}
            style={{ marginTop: 16, alignSelf: "stretch" }}
          />
        </ScrollView>
      </AppShell>
    );
  }

  const roleColor: Record<CategoryRole, string> = {
    essentiel: t.primary,
    envie: t.warning,
    avenir: t.success,
  };

  // --- Step 3: review --------------------------------------------------------
  if (step === 3) {
    return (
      <AppShell subtitle="Nouveau budget" title={monthLabel(month, year)} back={() => router.back()}>
        {header}
        <ScrollView showsVerticalScrollIndicator={false}>
          <Card style={{ backgroundColor: t.primary, borderColor: t.primary }}>
            <Text style={{ fontSize: 13, color: t.primaryForeground, opacity: 0.8 }}>
              Total planifié · {template?.name}
            </Text>
            <Text
              style={{
                fontFamily: FONTS.displayMedium,
                fontSize: 32,
                color: t.primaryForeground,
                marginTop: 4,
              }}
            >
              {eur(total)}
            </Text>
            <Text
              style={{ fontSize: 12.5, color: t.primaryForeground, opacity: 0.85, marginTop: 6 }}
            >
              sur {eur(income)} de revenus · {Math.round((total / Math.max(income, 1)) * 100)} %
              répartis
            </Text>
          </Card>

          <View style={{ marginTop: 16, gap: 8 }}>
            {rows
              .slice()
              .sort((a, b) => b.amount - a.amount)
              .map((r) => (
                <Card key={r.name} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Text style={{ fontSize: 15, flex: 1, color: t.foreground }}>{r.name}</Text>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: t.foreground }}>
                    {eur(r.amount)}
                  </Text>
                </Card>
              ))}
          </View>

          {left !== 0 ? (
            <Text
              style={{
                marginTop: 14,
                fontSize: 13,
                lineHeight: 19,
                color: left < 0 ? t.destructive : t.mutedForeground,
              }}
            >
              {left < 0
                ? `⚠ Ce plan dépasse vos revenus de ${eur(-left)}.`
                : `${eur(left)} restent non répartis — vous pourrez les placer plus tard.`}
            </Text>
          ) : null}

          <View style={{ flexDirection: "row", gap: 10, marginTop: 24, marginBottom: 40 }}>
            <Button label="Retour" variant="outline" onPress={() => setStep(2)} />
            <Button label="Créer mon budget" onPress={create} style={{ flex: 1 }} />
          </View>
        </ScrollView>
      </AppShell>
    );
  }

  // --- Step 2: income + editable amounts ------------------------------------
  return (
    <AppShell subtitle="Nouveau budget" title={monthLabel(month, year)} back={() => router.back()}>
      {header}
      <ScrollView showsVerticalScrollIndicator={false}>
        <Card>
          <Text style={{ fontSize: 13, color: t.mutedForeground }}>Revenus du mois</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
            <TextInput
              value={incomeText}
              onChangeText={setIncomeText}
              keyboardType="decimal-pad"
              style={{
                flex: 1,
                height: 44,
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: t.input,
                backgroundColor: t.background,
                paddingHorizontal: 12,
                fontSize: 20,
                fontFamily: FONTS.displayMedium,
                color: t.foreground,
                fontVariant: ["tabular-nums"] as never,
              }}
            />
            <Text style={{ fontSize: 16, color: t.mutedForeground }}>€</Text>
          </View>
          {overview.totalRevenue > 0 ? (
            <Text style={{ fontSize: 11.5, color: t.mutedForeground, marginTop: 6 }}>
              Pré-rempli depuis vos revenus saisis ({eur(overview.totalRevenue)})
            </Text>
          ) : (
            <Text style={{ fontSize: 11.5, color: t.mutedForeground, marginTop: 6 }}>
              Aucun revenu saisi — entrez le total mensuel de votre foyer.
            </Text>
          )}
        </Card>

        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {ROLES.map((role) => (
            <View
              key={role}
              style={{ flex: 1, borderRadius: 14, backgroundColor: t.secondary, padding: 10 }}
            >
              <Text style={{ fontSize: 10, fontWeight: "600", color: t.mutedForeground }}>
                {ROLE_LABELS[role]}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: "600",
                  color: t.foreground,
                  fontVariant: ["tabular-nums"] as never,
                }}
                numberOfLines={1}
              >
                {eur(roleShares[role])}
              </Text>
            </View>
          ))}
        </View>

        <Card style={{ marginTop: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 13, color: t.mutedForeground }}>
              Réparti sur {rows.length} lignes
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "600", color: t.foreground }}>
              {eur(total)}
            </Text>
          </View>
          <View style={{ marginTop: 10 }}>
            <Progress
              value={income > 0 ? (total / income) * 100 : 0}
              height={10}
              trackColor={t.muted}
              fillColor={left < 0 ? t.destructive : t.primary}
            />
          </View>
          <Text
            style={{
              marginTop: 8,
              fontSize: 12.5,
              color: left < 0 ? t.destructive : t.mutedForeground,
            }}
          >
            {left < 0
              ? `Au-dessus de vos revenus de ${eur(-left)} — réduisez une enveloppe.`
              : left === 0
                ? "Tout votre revenu est réparti. Parfait."
                : `${eur(left)} restent à répartir — l'épargne est une bonne candidate.`}
          </Text>
        </Card>

        {ROLES.map((role) => (
          <View key={role} style={{ marginTop: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View
                style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: roleColor[role] }}
              />
              <Text
                style={{
                  fontSize: 12,
                  letterSpacing: 0.8,
                  fontWeight: "600",
                  color: t.mutedForeground,
                }}
              >
                {ROLE_LABELS[role].toUpperCase()}
              </Text>
            </View>
            <View style={{ marginTop: 8, gap: 8 }}>
              {grouped[role].map((r) => (
                <Card key={r.name} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "500", color: t.foreground }}>
                      {r.name}
                    </Text>
                    {r.fixed ? (
                      <Text style={{ fontSize: 11, color: t.mutedForeground }}>fixe habituel</Text>
                    ) : null}
                  </View>
                  <TextInput
                    defaultValue={String(r.amount)}
                    onEndEditing={(e) => updateAmount(r.name, e.nativeEvent.text)}
                    keyboardType="decimal-pad"
                    style={{
                      width: 88,
                      height: 40,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: t.input,
                      backgroundColor: t.background,
                      paddingHorizontal: 10,
                      textAlign: "right",
                      fontSize: 14,
                      fontVariant: ["tabular-nums"] as never,
                      color: t.foreground,
                    }}
                  />
                  <Text style={{ fontSize: 11, color: t.mutedForeground }}>€</Text>
                </Card>
              ))}
            </View>
          </View>
        ))}

        <View style={{ flexDirection: "row", gap: 10, marginTop: 24, marginBottom: 40 }}>
          <Button label="Modèles" variant="outline" onPress={() => setStep(1)} />
          <Button
            label="Aperçu"
            disabled={income <= 0 || rows.length === 0}
            onPress={() => setStep(3)}
            style={{ flex: 1 }}
          />
        </View>
      </ScrollView>
    </AppShell>
  );
}
