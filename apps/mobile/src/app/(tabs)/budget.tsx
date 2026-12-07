import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card, DisplayText, IconButton, Input, Progress } from "@/components/ui";
import { BudgetCategory, currentMonth, eur, monthLabel, monthOverview } from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function BudgetScreen() {
  const t = useTheme();
  const data = useStore((s) => s.data);
  const createBudget = useStore((s) => s.createBudget);
  const addCategory = useStore((s) => s.addCategory);
  const deleteCategory = useStore((s) => s.deleteCategory);
  const updateCategoryAmount = useStore((s) => s.updateCategoryAmount);
  const router = useRouter();

  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);

  const [newName, setNewName] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  if (!overview.budget) {
    return (
      <AppShell subtitle="Budget" title={monthLabel(month, year)}>
        <Card style={{ padding: 24, alignItems: "center" }}>
          <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 20, color: t.foreground }}>
            Aucun budget pour ce mois
          </Text>
          <Text
            style={{ fontSize: 13, color: t.mutedForeground, marginTop: 8, textAlign: "center" }}
          >
            Démarrez avec un modèle pré-rempli (50/30/20, famille…), ou créez le vôtre.
          </Text>
          <View style={{ marginTop: 20, gap: 8, alignSelf: "stretch" }}>
            <Button label="Créer avec un modèle" onPress={() => router.push("/budget-wizard")} />
            <Button label="Partir de zéro" variant="outline" onPress={() => createBudget(false)} />
          </View>
        </Card>
      </AppShell>
    );
  }

  const total = overview.categories.reduce((s, c) => s + c.planned_amount, 0);
  const allocatedBudget = overview.totalRevenue;
  const remainingBudget = allocatedBudget - total;

  const commitAmount = (category: BudgetCategory, text: string) => {
    const v = Number(text.replace(",", "."));
    if (!text.trim() || v === category.planned_amount) return;
    if (!Number.isFinite(v) || v < 0) {
      setRowError("Montant invalide");
      setResetKey((k) => k + 1);
      return;
    }
    if (v > category.planned_amount && total - category.planned_amount + v > allocatedBudget) {
      setRowError("Le montant dépasse le budget restant");
      setResetKey((k) => k + 1);
      return;
    }
    setRowError(null);
    updateCategoryAmount(category.id, v);
  };

  const submitNewCategory = () => {
    setFormError(null);
    const amt = Number(newAmount.replace(",", "."));
    if (!newName.trim() || !Number.isFinite(amt) || amt <= 0) {
      setFormError("Nom et montant requis");
      return;
    }
    if (amt > remainingBudget) {
      setFormError("Le montant dépasse le budget restant");
      return;
    }
    addCategory(newName, amt);
    setNewName("");
    setNewAmount("");
  };

  return (
    <AppShell subtitle="Budget" title={monthLabel(month, year)}>
      {/* Total planifié */}
      <View
        style={{
          borderRadius: 16,
          backgroundColor: t.secondary,
          padding: 16,
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
        }}
      >
        <Text style={{ fontSize: 14, color: t.secondaryForeground }}>Total planifié</Text>
        <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 24, color: t.foreground }}>
          {eur(total)}
        </Text>
      </View>

      {/* Budget disponible */}
      <Card style={{ marginTop: 12 }}>
        <View
          style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}
        >
          <Text style={{ fontSize: 13, color: t.mutedForeground }}>
            Budget disponible (revenus du mois)
          </Text>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "500",
              fontVariant: ["tabular-nums"],
              color: t.foreground,
            }}
          >
            {eur(allocatedBudget)}
          </Text>
        </View>
        <View
          style={{
            marginTop: 10,
            flexDirection: "row",
            alignItems: "baseline",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 13, color: t.mutedForeground }}>
            {remainingBudget < 0 ? "Dépassement" : "Reste à répartir"}
          </Text>
          <DisplayText
            style={{
              fontSize: 20,
              fontVariant: ["tabular-nums"] as never,
              color: remainingBudget < 0 ? t.destructive : t.foreground,
            }}
          >
            {eur(Math.abs(remainingBudget))}
          </DisplayText>
        </View>
        <View style={{ marginTop: 12 }}>
          {/* Static equivalent of the web's disabled Slider */}
          <Progress
            value={allocatedBudget > 0 ? Math.min(100, (total / allocatedBudget) * 100) : 0}
            height={10}
            trackColor={t.muted}
            fillColor={t.primary}
          />
        </View>
      </Card>

      {/* Catégories */}
      <View style={{ marginTop: 20, gap: 10 }}>
        {overview.categories.map((c) => (
          <Card key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text
              style={{ flex: 1, fontWeight: "500", fontSize: 14, color: t.foreground }}
              numberOfLines={1}
            >
              {c.name}
            </Text>
            <TextInput
              key={`${c.id}-${resetKey}`}
              defaultValue={String(c.planned_amount)}
              onEndEditing={(e) => commitAmount(c, e.nativeEvent.text)}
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
            <IconButton onPress={() => deleteCategory(c.id)}>
              <Ionicons name="trash-outline" size={17} color={t.mutedForeground} />
            </IconButton>
          </Card>
        ))}
      </View>

      {/* Ajouter une catégorie */}
      {rowError ? (
        <Text style={{ marginTop: 10, fontSize: 12.5, color: t.destructive }}>{rowError}</Text>
      ) : null}
      <Card style={{ marginTop: 20, borderStyle: "dashed", backgroundColor: t.surface }}>
        <Text
          style={{
            fontSize: 11,
            letterSpacing: 0.8,
            textTransform: "uppercase",
            fontWeight: "600",
            color: t.mutedForeground,
          }}
        >
          Ajouter une catégorie
        </Text>
        <View style={{ marginTop: 8, flexDirection: "row", gap: 8 }}>
          <Input
            placeholder="Ex : Loisirs"
            value={newName}
            onChangeText={setNewName}
            style={{ flex: 1 }}
          />
          <Input
            keyboardType="decimal-pad"
            placeholder="€"
            value={newAmount}
            onChangeText={setNewAmount}
            style={{ width: 96, textAlign: "right" }}
          />
        </View>
        {formError ? (
          <Text style={{ marginTop: 8, fontSize: 12.5, color: t.destructive }}>{formError}</Text>
        ) : null}
        <Button
          label="Ajouter"
          disabled={remainingBudget <= 0 || !newName.trim()}
          onPress={submitNewCategory}
          style={{ marginTop: 12, alignSelf: "stretch" }}
        />
      </Card>
    </AppShell>
  );
}
