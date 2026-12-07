// ---------------------------------------------------------------------------
// Scan a grocery receipt — photo → on-device OCR → items → category groups →
// one expense per group. Three taps to register a whole supermarket run.
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Chip, Divider, FieldLabel, Input } from "@/components/ui";
import { currentMonth, eur, monthOverview } from "@pennymoments/shared";
import { isOcrAvailable, recognizeReceiptLines } from "@/lib/scan/ocr";
import { parseReceipt, roundCents, type ReceiptDraft, type ReceiptGroup } from "@/lib/scan/parse";
import { errorMessage } from "@/lib/voice/engine";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

type Step = "capture" | "analyzing" | "review";

interface EditableGroup extends ReceiptGroup {
  checked: boolean;
}

export default function ScanReceiptScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const addExpense = useStore((s) => s.addExpense);
  const ensureCategory = useStore((s) => s.ensureCategory);

  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);
  const categoryNames = overview.categories.map((c) => c.name);

  const [step, setStep] = useState<Step>("capture");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [draft, setDraft] = useState<ReceiptDraft | null>(null);
  const [groups, setGroups] = useState<EditableGroup[]>([]);
  const [merchant, setMerchant] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Category picker modal state
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newGroupName, setNewGroupName] = useState("");

  const categoryByName = (name: string) =>
    overview.categories.find((c) => c.name.trim().toLowerCase() === name.trim().toLowerCase());

  const analyze = async (uri: string) => {
    setImageUri(uri);
    setStep("analyzing");
    setError(null);
    try {
      const lines = await recognizeReceiptLines(uri);
      const parsed = parseReceipt(lines, categoryNames);
      if (parsed.items.length === 0) {
        setError(
          "Aucun article reconnu sur ce ticket. Réessayez avec une photo plus nette, à plat, bien éclairée.",
        );
        setStep("capture");
        return;
      }
      setDraft(parsed);
      setGroups(parsed.groups.map((g) => ({ ...g, checked: true })));
      setMerchant(parsed.merchant ?? "");
      setDate(parsed.date ?? "");
      setStep("review");
    } catch (e: unknown) {
      setError(errorMessage(e) ?? "Analyse impossible");
      setStep("capture");
    }
  };

  const takePhoto = async () => {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Autorisez la caméra dans les réglages pour photographier vos tickets.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      exif: false,
    });
    if (!result.canceled && result.assets[0]) await analyze(result.assets[0].uri);
  };

  const pickFromLibrary = async () => {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      exif: false,
    });
    if (!result.canceled && result.assets[0]) await analyze(result.assets[0].uri);
  };

  const totalChecked = roundCents(
    groups.filter((g) => g.checked).reduce((s, g) => s + g.amount, 0),
  );

  const toggleGroup = (index: number) =>
    setGroups((prev) => prev.map((g, i) => (i === index ? { ...g, checked: !g.checked } : g)));

  const applyCategory = (groupName: string | null) => {
    if (editingIndex === null) return;
    setGroups((prev) =>
      prev.map((g, i) =>
        i === editingIndex
          ? { ...g, categoryName: groupName, newCategoryName: groupName ? null : g.newCategoryName }
          : g,
      ),
    );
    setEditingIndex(null);
    setNewGroupName("");
  };

  const createNewGroupCategory = () => {
    const name = newGroupName.trim();
    if (!name) return;
    applyCategory(null);
    // Mark as an upcoming new category by setting categoryName null and
    // newCategoryName to the typed name.
    setGroups((prev) =>
      prev.map((g, i) =>
        i === editingIndex ? { ...g, categoryName: null, newCategoryName: name } : g,
      ),
    );
    setEditingIndex(null);
    setNewGroupName("");
  };

  const save = () => {
    const selected = groups.filter((g) => g.checked);
    if (selected.length === 0) {
      setError("Cochez au moins une ligne à enregistrer.");
      return;
    }
    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
      ? date.trim()
      : new Date().toISOString().slice(0, 10);
    for (const group of selected) {
      let categoryId: string | null = null;
      if (group.categoryName) {
        categoryId = categoryByName(group.categoryName)?.id ?? ensureCategory(group.categoryName);
      } else if (group.newCategoryName) {
        categoryId = ensureCategory(group.newCategoryName);
      }
      addExpense({
        amount: roundCents(group.amount),
        merchant: merchant.trim() || "Ticket de caisse",
        categoryId,
        date: isoDate,
        notes: group.items
          .slice(0, 3)
          .map((i) => i.name)
          .join(", "),
        recurring: false,
        source: "receipt",
      });
    }
    Alert.alert(
      "Dépenses enregistrées",
      `${selected.length} dépense(s) ajoutée(s) depuis le ticket${merchant.trim() ? ` — ${merchant.trim()}` : ""}.`,
      [{ text: "Voir", onPress: () => router.replace("/(tabs)/dashboard") }],
    );
  };

  // --- Capture step ----------------------------------------------------------
  if (step === "capture" || step === "analyzing") {
    return (
      <AppShell subtitle="Ajouter" title="Scanner un ticket" back={() => router.back()}>
        <Card style={{ alignItems: "center", padding: 28 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: t.primarySoft,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
            }}
          >
            <Ionicons
              name={step === "analyzing" ? "sparkles" : "receipt-outline"}
              size={30}
              color={t.primary}
            />
          </View>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 19,
              color: t.foreground,
              textAlign: "center",
            }}
          >
            {step === "analyzing" ? "Lecture du ticket…" : "Photographiez votre ticket de caisse"}
          </Text>
          {step === "analyzing" ? (
            <Text
              style={{ fontSize: 13, color: t.mutedForeground, marginTop: 8, textAlign: "center" }}
            >
              Tout se passe sur votre téléphone — articles, magasins, catégories.
            </Text>
          ) : (
            <>
              <Text
                style={{
                  fontSize: 13.5,
                  lineHeight: 20,
                  color: t.mutedForeground,
                  marginTop: 8,
                  textAlign: "center",
                }}
              >
                À plat, bien éclairée, tout le ticket visible. Les articles seront rangés dans vos
                catégories automatiquement — vous validez, c'est tout.
              </Text>
              {isOcrAvailable() ? (
                <View style={{ marginTop: 18, gap: 10, alignSelf: "stretch" }}>
                  <Button
                    label="Prendre une photo"
                    onPress={takePhoto}
                    icon={<Ionicons name="camera-outline" size={18} color={t.primaryForeground} />}
                  />
                  <Button label="Depuis la pellicule" variant="outline" onPress={pickFromLibrary} />
                </View>
              ) : (
                <Text
                  style={{
                    fontSize: 13,
                    color: t.mutedForeground,
                    marginTop: 16,
                    textAlign: "center",
                  }}
                >
                  Le scanner est disponible sur iPhone — bientôt sur Android.
                </Text>
              )}
            </>
          )}
          {error ? (
            <Text
              style={{ marginTop: 14, fontSize: 12.5, color: t.destructive, textAlign: "center" }}
            >
              {error}
            </Text>
          ) : null}
          {imageUri && step === "analyzing" ? (
            <Image
              source={{ uri: imageUri }}
              style={{
                width: "100%",
                height: 180,
                borderRadius: 14,
                marginTop: 16,
                resizeMode: "contain",
              }}
            />
          ) : null}
        </Card>
      </AppShell>
    );
  }

  // --- Review step -----------------------------------------------------------
  const editingGroup = editingIndex !== null ? groups[editingIndex] : null;

  return (
    <AppShell subtitle="Ajouter" title="Votre ticket" back={() => router.back()}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Ticket summary — both fields editable */}
        <Card>
          <FieldLabel>Magasin</FieldLabel>
          <Input
            value={merchant}
            onChangeText={setMerchant}
            placeholder="Nom du magasin"
            style={{ marginTop: 6 }}
          />
          <FieldLabel style={{ marginTop: 14 }}>Date</FieldLabel>
          <Input
            value={date}
            onChangeText={setDate}
            placeholder="AAAA-MM-JJ"
            keyboardType="numbers-and-punctuation"
            style={{ marginTop: 6 }}
          />
          {draft?.total ? (
            <Text style={{ fontSize: 12, color: t.mutedForeground, marginTop: 10 }}>
              Total imprimé : {eur(draft.total)} · articles reconnus :{" "}
              {eur(roundCents(draft.items.reduce((s, i) => s + i.price, 0)))}
            </Text>
          ) : null}
        </Card>

        {/* Groups */}
        <Text
          style={{
            marginTop: 20,
            fontSize: 11,
            letterSpacing: 0.8,
            fontWeight: "600",
            color: t.mutedForeground,
          }}
        >
          DÉPENSES DÉTECTÉES — DÉCOCHER CE QUE VOUS NE VOULEZ PAS
        </Text>
        <View style={{ marginTop: 10, gap: 10 }}>
          {groups.map((group, index) => {
            const label = group.categoryName ?? group.newCategoryName ?? "Sans catégorie";
            const isNew = !group.categoryName && !!group.newCategoryName;
            return (
              <Card key={`${label}-${index}`} style={{ padding: 14 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Pressable
                    onPress={() => toggleGroup(index)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: group.checked }}
                    style={({ pressed }) => ({
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      borderWidth: 2,
                      borderColor: group.checked ? t.primary : t.input,
                      backgroundColor: group.checked ? t.primary : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    {group.checked ? (
                      <Ionicons name="checkmark" size={16} color={t.primaryForeground} />
                    ) : null}
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: "600", color: t.foreground }}>
                      {label}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: t.mutedForeground }}>
                      {group.items.length} article(s){isNew ? " · nouvelle catégorie" : ""}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "600",
                      fontVariant: ["tabular-nums"] as never,
                      color: t.foreground,
                    }}
                  >
                    {eur(roundCents(group.amount))}
                  </Text>
                  <Pressable onPress={() => setEditingIndex(index)} hitSlop={8}>
                    <Ionicons name="swap-horizontal" size={18} color={t.primary} />
                  </Pressable>
                </View>
                <Divider style={{ marginTop: 10 }} />
                <Text
                  style={{ marginTop: 8, fontSize: 12, color: t.mutedForeground }}
                  numberOfLines={2}
                >
                  {group.items.map((i) => i.name).join(" · ")}
                </Text>
              </Card>
            );
          })}
        </View>

        {draft && draft.unparsedCount > 0 ? (
          <Text style={{ marginTop: 12, fontSize: 12, color: t.mutedForeground }}>
            {draft.unparsedCount} ligne(s) illisible(s) ignorée(s). Vous pouvez ajuster les montants
            à la main après enregistrement.
          </Text>
        ) : null}

        {/* Total + save */}
        <Card style={{ marginTop: 16 }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <Text style={{ fontSize: 13, color: t.mutedForeground }}>À enregistrer</Text>
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 22, color: t.foreground }}>
              {eur(totalChecked)}
            </Text>
          </View>
          <Button
            label={`Enregistrer ${groups.filter((g) => g.checked).length} dépense(s)`}
            onPress={save}
            style={{ marginTop: 14, alignSelf: "stretch" }}
          />
          {error ? (
            <Text style={{ marginTop: 10, fontSize: 12.5, color: t.destructive }}>{error}</Text>
          ) : null}
        </Card>

        <Button
          label="Reprendre une photo"
          variant="ghost"
          onPress={() => {
            setStep("capture");
            setDraft(null);
            setGroups([]);
            setError(null);
          }}
          style={{ marginTop: 12, alignSelf: "center" }}
        />
      </ScrollView>

      {/* Category picker modal */}
      <Modal
        visible={editingIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingIndex(null)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" }}
          onPress={() => setEditingIndex(null)}
        >
          <Pressable
            style={{
              backgroundColor: t.background,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              paddingBottom: 40,
            }}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 18, color: t.foreground }}>
              Quelle catégorie ?
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
              {overview.categories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  selected={editingGroup?.categoryName === c.name}
                  onPress={() => applyCategory(c.name)}
                />
              ))}
            </View>
            <Text
              style={{
                fontSize: 11,
                letterSpacing: 0.8,
                fontWeight: "600",
                color: t.mutedForeground,
                marginTop: 18,
              }}
            >
              OU CRÉER
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <Input
                value={newGroupName}
                onChangeText={setNewGroupName}
                placeholder="Ex : Hygiène"
                style={{ flex: 1 }}
              />
              <Button label="OK" onPress={createNewGroupCategory} disabled={!newGroupName.trim()} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </AppShell>
  );
}
