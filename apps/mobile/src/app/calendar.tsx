import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { AppShell } from "@/components/AppShell";
import {
  Button,
  Card,
  Chip,
  Divider,
  FieldLabel,
  IconButton,
  Input,
  SwitchRow,
} from "@/components/ui";
import { currentMonth, daysInMonth, eur, monthLabel, monthName } from "@pennymoments/shared";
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

function dayShort(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[(m ?? 1) - 1]}`;
}

export default function CalendarScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const addExpense = useStore((s) => s.addExpense);

  const { year } = currentMonth();
  const [currentYear, setYear] = useState(year);

  // Which month's "Ajouter" sheet is open (null = closed)
  const [addMonth, setAddMonth] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [pickerDay, setPickerDay] = useState(1);
  const [pickerDate, setPickerDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const expensesOfYear = data.expenses.filter(
    (e) => e.date >= `${currentYear}-01-01` && e.date <= `${currentYear}-12-31`,
  );
  const categoriesById = new Map(data.categories.map((c) => [c.id, c.name]));

  const monthExpensesList = (index: number) =>
    expensesOfYear.filter((e) => new Date(`${e.date}T00:00:00`).getMonth() === index);

  const submit = () => {
    setError(null);
    if (addMonth === null) return;
    const parsed = Number(amount.replace(",", "."));
    if (!parsed || parsed <= 0) {
      setError("Montant invalide");
      return;
    }
    const finalDate =
      Platform.OS === "web" && date.trim()
        ? date.trim()
        : `${currentYear}-${String(addMonth).padStart(2, "0")}-${String(Math.min(pickerDay, daysInMonth(currentYear, addMonth))).padStart(2, "0")}`;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(finalDate) ||
      finalDate.slice(0, 7) !== `${currentYear}-${String(addMonth).padStart(2, "0")}`
    ) {
      setError("La date doit être dans le mois sélectionné");
      return;
    }
    addExpense({
      amount: parsed,
      merchant: merchant.trim() || description.trim(),
      categoryId: categoryId || null,
      date: finalDate,
      notes: description,
      recurring,
    });
    setAddMonth(null);
    setAmount("");
    setMerchant("");
    setDescription("");
    setCategoryId("");
    setRecurring(false);
  };

  const openAdd = (monthIndex: number) => {
    const today = new Date();
    setAddMonth(monthIndex);
    setPickerDay(
      today.getFullYear() === currentYear && today.getMonth() === monthIndex ? today.getDate() : 1,
    );
    setAmount("");
    setMerchant("");
    setDescription("");
    setCategoryId("");
    setRecurring(false);
    setError(null);
    setDate("");
  };

  return (
    <AppShell
      subtitle="Calendrier annuel"
      title={String(currentYear)}
      bottomPad={32}
      back={() => router.back()}
    >
      {/* Year switcher */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <IconButton onPress={() => setYear(currentYear - 1)}>
          <Ionicons name="chevron-back" size={18} color={t.foreground} />
        </IconButton>
        <Text style={{ fontSize: 13, color: t.mutedForeground }}>Dépenses de l'année</Text>
        <IconButton onPress={() => setYear(currentYear + 1)}>
          <Ionicons name="chevron-forward" size={18} color={t.foreground} />
        </IconButton>
      </View>

      <Text
        style={{
          fontFamily: FONTS.displayMedium,
          fontSize: 20,
          color: t.foreground,
          marginBottom: 14,
        }}
      >
        Dépenses par mois
      </Text>

      <View style={{ gap: 18 }}>
        {Array.from({ length: 12 }, (_, index) => {
          const monthExp = monthExpensesList(index);
          const total = monthExp.reduce((sum, e) => sum + e.amount, 0);
          return (
            <View key={index}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}
                >
                  {monthName(index + 1)}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontVariant: ["tabular-nums"],
                      color: t.mutedForeground,
                    }}
                  >
                    {eur(total)}
                  </Text>
                  <Button
                    label="Ajouter"
                    variant="outline"
                    height={34}
                    icon={<Ionicons name="add" size={15} color={t.foreground} />}
                    onPress={() => openAdd(index)}
                  />
                </View>
              </View>
              {monthExp.length === 0 ? (
                <Text
                  style={{
                    borderRadius: 16,
                    borderWidth: 1,
                    borderStyle: "dashed",
                    borderColor: t.border,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    fontSize: 13,
                    color: t.mutedForeground,
                  }}
                >
                  Aucune dépense ce mois-ci.
                </Text>
              ) : (
                <Card style={{ padding: 0, overflow: "hidden" }}>
                  {monthExp.map((expense, i) => (
                    <View key={expense.id}>
                      {i > 0 && <Divider />}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          paddingHorizontal: 16,
                          paddingVertical: 12,
                        }}
                      >
                        <View style={{ flexShrink: 1 }}>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 14, fontWeight: "500", color: t.foreground }}
                          >
                            {expense.notes || expense.merchant || "Dépense"}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}
                          >
                            {categoriesById.get(expense.category_id ?? "") ?? "Sans catégorie"}
                            {" · "}
                            {dayShort(expense.date)}
                            {" · "}
                            {expense.is_planned ? "Prévu" : "Réalisé"}
                          </Text>
                        </View>
                        <Text
                          style={{
                            flexShrink: 0,
                            fontSize: 14,
                            fontVariant: ["tabular-nums"],
                            color: t.foreground,
                          }}
                        >
                          {eur(expense.amount)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </Card>
              )}
            </View>
          );
        })}
      </View>

      {/* Add-expense sheet */}
      <Modal
        visible={addMonth !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setAddMonth(null)}
      >
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" }}>
          <Pressable style={{ flex: 1 }} onPress={() => setAddMonth(null)} />
          <View
            style={{
              backgroundColor: t.background,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 20,
              paddingTop: 20,
              paddingBottom: 32,
              maxHeight: "88%",
            }}
          >
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
              Ajouter une dépense — {addMonth !== null ? monthLabel(addMonth, currentYear) : ""}
            </Text>
            <ScrollView
              style={{ marginTop: 16 }}
              contentContainerStyle={{ gap: 14 }}
              showsVerticalScrollIndicator={false}
            >
              <View>
                <FieldLabel>Montant</FieldLabel>
                <Input
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  style={{ marginTop: 6 }}
                />
              </View>
              <View>
                <FieldLabel>Description</FieldLabel>
                <Input
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Ex. Courses hebdomadaires"
                  style={{ marginTop: 6 }}
                />
              </View>
              <View>
                <FieldLabel>Commerçant</FieldLabel>
                <Input
                  value={merchant}
                  onChangeText={setMerchant}
                  placeholder="Ex. Carrefour"
                  style={{ marginTop: 6 }}
                />
              </View>
              {data.categories.length > 0 && (
                <View>
                  <FieldLabel>Catégorie</FieldLabel>
                  <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {data.categories.map((c) => (
                      <Chip
                        key={c.id}
                        small
                        label={c.name}
                        selected={categoryId === c.id}
                        onPress={() => setCategoryId(c.id)}
                      />
                    ))}
                  </View>
                </View>
              )}
              <SwitchRow label="Dépense récurrente" value={recurring} onChange={setRecurring} />
              <View>
                <FieldLabel>Date</FieldLabel>
                {Platform.OS === "web" ? (
                  <Input
                    value={date}
                    onChangeText={setDate}
                    placeholder={`AAAA-MM-JJ (dans ${monthName(addMonth ?? 1)})`}
                    style={{ marginTop: 6 }}
                  />
                ) : (
                  <Pressable
                    onPress={() => {
                      setPickerDate(new Date(currentYear, (addMonth ?? 1) - 1, pickerDay));
                      setShowDatePicker(true);
                    }}
                    style={({ pressed }) => ({
                      marginTop: 6,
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
                    <Text style={{ fontSize: 15, color: t.foreground }}>
                      {pickerDay} {MONTHS_SHORT[(addMonth ?? 1) - 1]} {currentYear}
                    </Text>
                  </Pressable>
                )}
              </View>
              {error ? <Text style={{ fontSize: 12.5, color: t.destructive }}>{error}</Text> : null}
              <Button label="Enregistrer" onPress={submit} style={{ alignSelf: "stretch" }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {showDatePicker && Platform.OS !== "web" && (
        <DateTimePicker
          value={pickerDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(_event, selected) => {
            setShowDatePicker(Platform.OS === "android");
            if (selected) {
              setPickerDate(selected);
              setPickerDay(selected.getDate());
            }
          }}
        />
      )}
    </AppShell>
  );
}
