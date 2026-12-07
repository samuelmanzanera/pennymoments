import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Modal, Platform, Pressable, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Chip, FieldLabel, Input, SwitchRow } from "@/components/ui";
import { currentMonth, dateToISO, monthOverview } from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

const MONTHS_SHORT = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

function dateLabel(d: Date): string {
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export default function AddExpenseScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const addExpense = useStore((s) => s.addExpense);
  const addCategory = useStore((s) => s.addCategory);
  const createBudget = useStore((s) => s.createBudget);

  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);
  const categories = overview.categories;
  const remainingBudget = overview.totalRevenue - (overview.budget?.total_budget ?? 0);

  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [webDate, setWebDate] = useState("");
  const [notes, setNotes] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryAmount, setNewCategoryAmount] = useState("");
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const parsedAmount = Number(amount.replace(",", "."));
  const finalDate = Platform.OS === "web" && webDate.trim() ? webDate.trim() : dateToISO(date);

  const save = () => {
    setError(null);
    if (!parsedAmount || parsedAmount <= 0) {
      setError("Montant invalide");
      return;
    }
    addExpense({
      amount: parsedAmount,
      merchant,
      categoryId,
      date: finalDate,
      notes,
      recurring,
    });
    router.back();
  };

  const createNewCategory = () => {
    setCategoryError(null);
    if (!newCategoryName.trim()) {
      setCategoryError("Nom de catégorie invalide");
      return;
    }
    const planned = Number(newCategoryAmount.replace(",", ".")) || 0;
    if (overview.budget && planned > remainingBudget) {
      setCategoryError("Le montant dépasse le budget restant");
      return;
    }
    if (!overview.budget) createBudget(false);
    const newId = addCategory(newCategoryName.trim(), planned);
    setCategoryId(newId);
    setCategoryModalOpen(false);
    setNewCategoryName("");
    setNewCategoryAmount("");
  };

  return (
    <>
      <AppShell
        subtitle="Nouvelle dépense"
        title="Ajouter"
        bottomPad={32}
        action={
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            style={({ pressed }) => [
              {
                width: 38,
                height: 38,
                borderRadius: 19,
                borderWidth: 1,
                borderColor: t.border,
                backgroundColor: t.card,
                alignItems: "center",
                justifyContent: "center",
                marginTop: 6,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Ionicons name="close" size={20} color={t.foreground} />
          </Pressable>
        }
      >
        <View style={{ gap: 20 }}>
          {/* Scanner un ticket — the fast lane for grocery runs */}
          <Card
            onPress={() => router.push("/scan-receipt")}
            style={{ borderColor: t.primary, backgroundColor: t.primarySoft }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 13,
                  backgroundColor: t.card,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="receipt-outline" size={20} color={t.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600", color: t.foreground }}>
                  Scanner un ticket de caisse
                </Text>
                <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                  Photo → articles rangés par catégorie, en un tap
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.mutedForeground} />
            </View>
          </Card>

          {/* Big amount */}
          <Card style={{ padding: 24, alignItems: "center" }}>
            <FieldLabel>Montant</FieldLabel>
            <View
              style={{
                marginTop: 8,
                flexDirection: "row",
                alignItems: "baseline",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <TextInput
                autoFocus
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                placeholderTextColor={t.mutedForeground}
                style={{
                  fontFamily: FONTS.displayMedium,
                  fontSize: 52,
                  color: t.foreground,
                  textAlign: "center",
                  minWidth: 140,
                }}
              />
              <Text
                style={{ fontFamily: FONTS.displayMedium, fontSize: 30, color: t.mutedForeground }}
              >
                €
              </Text>
            </View>
          </Card>

          {/* Categories */}
          <View>
            <FieldLabel>Catégorie</FieldLabel>
            <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {categories.length === 0 && (
                <Card style={{ width: "100%" }}>
                  <Text style={{ fontSize: 13, color: t.mutedForeground, lineHeight: 19 }}>
                    Vous n'avez pas encore de catégories. Créez votre budget en une minute.
                  </Text>
                  <Button
                    label="Aller au Budget"
                    variant="outline"
                    onPress={() => router.navigate("/(tabs)/budget")}
                    style={{ marginTop: 12, alignSelf: "stretch" }}
                  />
                </Card>
              )}
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  selected={categoryId === c.id}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
              <Pressable
                onPress={() => setCategoryModalOpen(true)}
                style={({ pressed }) => ({
                  height: 40,
                  paddingHorizontal: 16,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: t.border,
                  backgroundColor: t.card,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: t.primary }}>Ajouter</Text>
                <Ionicons name="add" size={14} color={t.primary} />
              </Pressable>
            </View>
          </View>

          {/* Merchant + date */}
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <FieldLabel>Commerçant</FieldLabel>
              <Input
                value={merchant}
                onChangeText={setMerchant}
                placeholder="Ex : Carrefour"
                style={{ marginTop: 8 }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldLabel>Date</FieldLabel>
              {Platform.OS === "web" ? (
                <Input
                  value={webDate}
                  onChangeText={setWebDate}
                  placeholder={dateToISO(new Date())}
                  style={{ marginTop: 8 }}
                />
              ) : (
                <Pressable
                  onPress={() => setShowPicker(true)}
                  style={({ pressed }) => ({
                    marginTop: 8,
                    height: 44,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: t.input,
                    backgroundColor: t.background,
                    paddingHorizontal: 14,
                    justifyContent: "center",
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Text style={{ fontSize: 15, color: t.foreground }}>{dateLabel(date)}</Text>
                </Pressable>
              )}
            </View>
          </View>

          <SwitchRow label="Dépense récurrente" value={recurring} onChange={setRecurring} />

          {/* Notes */}
          <View>
            <FieldLabel>Note (optionnel)</FieldLabel>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={2}
              placeholder="Un détail à se rappeler…"
              placeholderTextColor={t.mutedForeground}
              style={{
                marginTop: 8,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: t.input,
                backgroundColor: t.background,
                paddingHorizontal: 14,
                paddingVertical: 10,
                fontSize: 15,
                minHeight: 72,
                textAlignVertical: "top",
                color: t.foreground,
                fontFamily: FONTS.sans,
              }}
            />
          </View>

          {error ? <Text style={{ fontSize: 12.5, color: t.destructive }}>{error}</Text> : null}

          <Button label="Enregistrer" onPress={save} height={48} style={{ alignSelf: "stretch" }} />
        </View>
      </AppShell>

      {/* Date picker (native only) */}
      {showPicker && Platform.OS !== "web" && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(_event, selected) => {
            setShowPicker(Platform.OS === "android");
            if (selected) setDate(selected);
          }}
        />
      )}

      {/* New category dialog */}
      <Modal
        visible={categoryModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalOpen(false)}
      >
        <View style={[styles.dialogOverlay, { backgroundColor: "rgba(0,0,0,0.45)" }]}>
          <View style={[styles.dialog, { backgroundColor: t.card, borderColor: t.border }]}>
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
              Ajouter une nouvelle catégorie
            </Text>
            <View style={{ marginTop: 16, gap: 12 }}>
              <View>
                <FieldLabel>Nom de la catégorie</FieldLabel>
                <Input
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                  placeholder="Ex : Loisirs"
                  style={{ marginTop: 6 }}
                />
              </View>
              {overview.budget ? (
                <View>
                  <FieldLabel>Montant prévu (€)</FieldLabel>
                  <Input
                    value={newCategoryAmount}
                    onChangeText={setNewCategoryAmount}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    style={{ marginTop: 6 }}
                  />
                </View>
              ) : null}
              {categoryError ? (
                <Text style={{ fontSize: 12.5, color: t.destructive }}>{categoryError}</Text>
              ) : null}
            </View>
            <View
              style={{ marginTop: 20, flexDirection: "row", justifyContent: "flex-end", gap: 10 }}
            >
              <Button
                label="Annuler"
                variant="outline"
                onPress={() => setCategoryModalOpen(false)}
              />
              <Button label="Sauvegarder" onPress={createNewCategory} />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = {
  dialogOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  dialog: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
} as const;
