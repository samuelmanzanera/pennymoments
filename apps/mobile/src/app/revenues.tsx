import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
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
import {
  REVENUE_CATEGORIES,
  currentMonth,
  dateToISO,
  eur,
  monthLabel,
  monthOverview,
  revenueCategoryLabel,
} from "@pennymoments/shared";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

export default function RevenuesScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const addRevenue = useStore((s) => s.addRevenue);
  const deleteRevenue = useStore((s) => s.deleteRevenue);

  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);

  const [source, setSource] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("salary");
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [webDate, setWebDate] = useState("");
  const [recurring, setRecurring] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const total = overview.totalRevenue;

  const byCategory = new Map<string, number>();
  for (const r of overview.revenues) {
    byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount);
  }

  const submit = () => {
    setError(null);
    const amt = Number(amount.replace(",", "."));
    if (!amt || amt <= 0) {
      setError("Montant invalide");
      return;
    }
    if (!source.trim()) {
      setError("Indiquez la source");
      return;
    }
    const finalDate = Platform.OS === "web" && webDate.trim() ? webDate.trim() : dateToISO(date);
    addRevenue({ source, category, amount: amt, date: finalDate, recurring });
    setSource("");
    setAmount("");
  };

  return (
    <AppShell
      subtitle={monthLabel(month, year)}
      title="Revenus"
      bottomPad={32}
      back={() => router.back()}
    >
      {/* Hero */}
      <View style={{ borderRadius: 24, backgroundColor: t.primary, padding: 24 }}>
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
          Revenu mensuel
        </Text>
        <Text
          style={{
            fontFamily: FONTS.displayMedium,
            fontSize: 44,
            color: t.primaryForeground,
            marginTop: 8,
          }}
        >
          {eur(total)}
        </Text>
        <Text style={{ fontSize: 11, color: t.primaryForeground, opacity: 0.8, marginTop: 4 }}>
          {overview.revenues.length} entrée(s)
        </Text>
      </View>

      {/* Add form */}
      <Card style={{ marginTop: 24, gap: 14 }}>
        <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
          Ajouter un revenu
        </Text>
        <View>
          <FieldLabel>Source</FieldLabel>
          <Input
            value={source}
            onChangeText={setSource}
            placeholder="Ex : Salaire mars"
            style={{ marginTop: 6 }}
          />
        </View>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <FieldLabel>Montant</FieldLabel>
            <Input
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0"
              style={{ marginTop: 6, fontVariant: ["tabular-nums"] as never }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <FieldLabel>Date</FieldLabel>
            {Platform.OS === "web" ? (
              <Input
                value={webDate}
                onChangeText={setWebDate}
                placeholder={dateToISO(new Date())}
                style={{ marginTop: 6 }}
              />
            ) : (
              <Pressable
                onPress={() => setShowPicker(true)}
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
                <Text style={{ fontSize: 15, color: t.foreground }}>{dateLabel(date)}</Text>
              </Pressable>
            )}
          </View>
        </View>
        <View>
          <FieldLabel>Catégorie</FieldLabel>
          <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {REVENUE_CATEGORIES.map((c) => (
              <Chip
                key={c.id}
                small
                label={c.label}
                selected={category === c.id}
                onPress={() => setCategory(c.id)}
              />
            ))}
          </View>
        </View>
        <SwitchRow label="Revenu récurrent" value={recurring} onChange={setRecurring} />
        {error ? <Text style={{ fontSize: 12.5, color: t.destructive }}>{error}</Text> : null}
        <Button label="Ajouter" onPress={submit} style={{ alignSelf: "stretch" }} />
      </Card>

      {/* Par catégorie */}
      {byCategory.size > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 20,
              color: t.foreground,
              marginBottom: 12,
            }}
          >
            Par catégorie
          </Text>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {[...byCategory.entries()].map(([cat, amt], i) => (
              <View key={cat}>
                {i > 0 && <Divider />}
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
                    {revenueCategoryLabel(cat)}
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

      {/* Historique */}
      {overview.revenues.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 20,
              color: t.foreground,
              marginBottom: 12,
            }}
          >
            Historique
          </Text>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {overview.revenues.map((r, i) => (
              <View key={r.id}>
                {i > 0 && <Divider />}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 14, fontWeight: "500", color: t.foreground }}
                    >
                      {r.source}
                    </Text>
                    <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 2 }}>
                      {revenueCategoryLabel(r.category)} · {dayShort(r.date)}
                      {r.recurring ? " · récurrent" : ""}
                    </Text>
                  </View>
                  <Text
                    style={{ fontSize: 14, fontVariant: ["tabular-nums"], color: t.foreground }}
                  >
                    {eur(r.amount)}
                  </Text>
                  <IconButton onPress={() => deleteRevenue(r.id)} size={32}>
                    <Ionicons name="trash-outline" size={16} color={t.mutedForeground} />
                  </IconButton>
                </View>
              </View>
            ))}
          </Card>
        </View>
      )}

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
    </AppShell>
  );
}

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

function dateLabel(d: Date): string {
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}
