import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { AudioModule, setAudioModeAsync, useAudioStream } from "expo-audio";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { AppShell } from "@/components/AppShell";
import { Button, Card, Chip, FieldLabel, Input, Muted, Progress, SwitchRow } from "@/components/ui";
import { currentMonth, monthOverview } from "@pennymoments/shared";
import {
  DEFAULT_LLM_MODEL_ID,
  DEFAULT_WHISPER_MODEL_ID,
  engine,
  errorMessage,
  type CategoryContext,
  type VoiceExpenseDraft,
} from "@/lib/voice/engine";
import { isoFromLocalDate, todayISO } from "@/lib/voice/parse";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

type Phase = "setup" | "recording" | "transcribing" | "interpreting" | "review";

function CloseButton({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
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

function dateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export default function VoiceEntryScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);
  const addExpense = useStore((s) => s.addExpense);
  const addCategory = useStore((s) => s.addCategory);
  const createBudget = useStore((s) => s.createBudget);

  const { month, year } = currentMonth();
  const overview = monthOverview(data, month, year);
  const categories = overview.categories;

  // Context for the local LLM: each category with the user's recent merchants
  // (expenses are stored newest-first), so the model reuses the user's own
  // categorization habits instead of guessing.
  const buildCategoryContext = useCallback((): CategoryContext[] => {
    return categories.map((c) => ({
      name: c.name,
      recentMerchants: [
        ...new Set(
          data.expenses
            .filter((e) => e.category_id === c.id && e.merchant)
            .slice(0, 6)
            .map((e) => e.merchant as string),
        ),
      ],
    }));
  }, [categories, data.expenses]);

  const isWeb = Platform.OS === "web";

  // Local AI models — fixed defaults, preloaded automatically (nothing to pick).
  const [whisperReady, setWhisperReady] = useState(false);
  const [llmReady, setLlmReady] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [downloadLabel, setDownloadLabel] = useState("");

  // Flow
  const [phase, setPhase] = useState<Phase>("setup");
  const [error, setError] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);

  // Review form
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [useNewCategory, setUseNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [dateISO, setDateISO] = useState(todayISO());
  const [showPicker, setShowPicker] = useState(false);
  const [notes, setNotes] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [typedSentence, setTypedSentence] = useState("");

  // int16 PCM keeps the recorded WAV compatible with whisper.cpp (float32
  // WAVs are rejected: "unsupported WAV format: only PCM is supported") and
  // halves the file size.
  const stream = useAudioStream({ sampleRate: 16000, channels: 1, encoding: "int16" }).stream;
  const recordingUri = useRef<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      engine.releaseAll().catch(() => undefined);
    };
  }, []);

  const prepareModels = useCallback(async () => {
    setError(null);
    try {
      setDownloadLabel("Modèle de transcription…");
      setDownloadPct(0);
      await engine.ensureWhisperModel(DEFAULT_WHISPER_MODEL_ID, (p) => {
        if (mounted.current) setDownloadPct(p);
      });
      setWhisperReady(true);

      setDownloadLabel("Modèle d'analyse…");
      setDownloadPct(0);
      await engine.ensureLlmModel(DEFAULT_LLM_MODEL_ID, (p) => {
        if (mounted.current) setDownloadPct(p);
      });
      setLlmReady(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      if (mounted.current) {
        setDownloadPct(null);
        setDownloadLabel("");
      }
    }
  }, []);

  // Models are preloaded automatically on first open — no download button,
  // no model selection. A partial previous download is resumed cleanly.
  const preparingRef = useRef(false);
  useEffect(() => {
    if (isWeb || preparingRef.current) return;
    preparingRef.current = true;
    let cancelled = false;
    (async () => {
      const [w, l] = await Promise.all([
        engine.isWhisperDownloaded(DEFAULT_WHISPER_MODEL_ID).catch(() => false),
        engine.isLlmDownloaded(DEFAULT_LLM_MODEL_ID).catch(() => false),
      ]);
      if (cancelled) return;
      setWhisperReady(w);
      setLlmReady(l);
      if (!w || !l) await prepareModels();
      preparingRef.current = false;
    })();
    return () => {
      cancelled = true;
    };
  }, [isWeb, prepareModels]);

  // --- Recording ------------------------------------------------------------

  const startRecording = async () => {
    setError(null);
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setError("Accès au micro refusé. Activez-le dans les réglages.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      const { uri } = await stream.startFileRecordingAsync();
      recordingUri.current = uri;
      setRecordSeconds(0);
      setPhase("recording");
      Haptics.selectionAsync().catch(() => undefined);
    } catch (e) {
      setError(errorMessage(e));
      stream.stop();
    }
  };

  const stopRecording = async () => {
    Haptics.selectionAsync().catch(() => undefined);
    try {
      await stream.stopFileRecordingAsync();
    } catch {
      // Already finalized by stop() below.
    }
    stream.stop();
    const uri = recordingUri.current;
    recordingUri.current = null;
    if (!uri) {
      setPhase("setup");
      setError("Enregistrement vide, réessayez.");
      return;
    }
    await processAudio(uri);
  };

  const processAudio = async (uri: string) => {
    try {
      setPhase("transcribing");
      const text = await engine.transcribe(uri, DEFAULT_WHISPER_MODEL_ID);

      if (!text.trim()) {
        setError("Rien à transcrire. Réessayez plus près du micro.");
        setPhase("setup");
        return;
      }

      setPhase("interpreting");
      const today = todayISO();
      const interpretation = await engine.interpret(
        text,
        buildCategoryContext(),
        today,
        DEFAULT_LLM_MODEL_ID,
      );
      if (!mounted.current) return;
      applyDraft(interpretation.draft);
      setPhase("review");
    } catch (e) {
      if (!mounted.current) return;
      setError(errorMessage(e));
      setPhase("setup");
    }
  };

  // --- Draft → review form ----------------------------------------------------

  const applyDraft = (draft: VoiceExpenseDraft) => {
    setAmount(draft.amount != null ? String(draft.amount).replace(".", ",") : "");
    setMerchant(draft.merchant ?? "");
    setNotes(draft.note ?? "");
    setRecurring(draft.recurring);
    if (draft.date) setDateISO(draft.date);

    if (draft.categoryName && categories.some((c) => c.name === draft.categoryName)) {
      setCategoryId(categories.find((c) => c.name === draft.categoryName)?.id ?? null);
      setUseNewCategory(false);
      setNewCategoryName("");
    } else if (draft.newCategoryName) {
      setCategoryId(null);
      setUseNewCategory(true);
      setNewCategoryName(draft.newCategoryName);
    } else {
      setCategoryId(null);
      setUseNewCategory(false);
      setNewCategoryName("");
    }
  };

  const resetToIdle = () => {
    setPhase("setup");
    setError(null);
    setAmount("");
    setMerchant("");
    setCategoryId(null);
    setUseNewCategory(false);
    setNewCategoryName("");
    setNotes("");
    setRecurring(false);
    setDateISO(todayISO());
  };

  // --- Web typed fallback ------------------------------------------------------

  const analyzeTyped = async () => {
    setError(null);
    setPhase("interpreting");
    try {
      const today = todayISO();
      const interpretation = await engine.interpret(
        typedSentence,
        buildCategoryContext(),
        today,
        DEFAULT_LLM_MODEL_ID,
      );
      applyDraft(interpretation.draft);
      setPhase("review");
    } catch (e) {
      if (!mounted.current) return;
      setError(errorMessage(e));
      setPhase("setup");
    }
  };

  // --- Save --------------------------------------------------------------------

  const parsedAmount = Number(amount.replace(",", "."));
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateISO) ? dateISO : todayISO();

  const save = () => {
    setError(null);
    if (!parsedAmount || parsedAmount <= 0) {
      setError("Montant invalide");
      return;
    }
    let finalCategoryId = categoryId;
    if (useNewCategory) {
      const name = newCategoryName.trim();
      if (!name) {
        setError("Nom de catégorie invalide");
        return;
      }
      if (!overview.budget) createBudget(false);
      finalCategoryId = addCategory(name, 0);
    }
    addExpense({
      amount: parsedAmount,
      merchant,
      categoryId: finalCategoryId,
      date: parsedDate,
      notes,
      recurring,
      source: "voice",
    });
    engine.releaseAll().catch(() => undefined);
    router.back();
  };

  // --- Recording timer -----------------------------------------------------------

  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // --- Derived -------------------------------------------------------------------

  const statusLabel =
    phase === "recording"
      ? `Enregistrement… ${recordSeconds}s`
      : phase === "transcribing"
        ? "Transcription en cours…"
        : phase === "interpreting"
          ? "Analyse par l'IA locale…"
          : null;

  const busy = phase === "transcribing" || phase === "interpreting";
  const modelsReady = isWeb || (whisperReady && llmReady);

  // --- Web stub -------------------------------------------------------------------

  if (isWeb) {
    return (
      <AppShell
        subtitle="Nouvelle dépense"
        title="À la voix"
        action={<CloseButton onPress={() => router.back()} />}
      >
        <View style={{ gap: 16 }}>
          <Card style={{ padding: 20 }}>
            <Text style={{ fontFamily: FONTS.displayMedium, fontSize: 17, color: t.foreground }}>
              Saisie vocale sur mobile
            </Text>
            <Muted style={{ marginTop: 6, lineHeight: 19 }}>
              La dictée et l'analyse IA 100 % locale sont disponibles dans l'application iOS /
              Android. Ici, écrivez votre phrase et l'analyseur local extraira les champs.
            </Muted>
            <TextInput
              value={typedSentence}
              onChangeText={setTypedSentence}
              multiline
              placeholder="Ex : 12,50 euros à la boulangerie hier"
              placeholderTextColor={t.mutedForeground}
              style={{
                marginTop: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: t.input,
                backgroundColor: t.background,
                paddingHorizontal: 14,
                paddingVertical: 10,
                minHeight: 64,
                color: t.foreground,
                textAlignVertical: "top",
              }}
            />
            <Button
              label="Analyser"
              onPress={analyzeTyped}
              disabled={!typedSentence.trim()}
              style={{ marginTop: 12, alignSelf: "stretch" }}
            />
          </Card>
          {error ? <Text style={{ fontSize: 12.5, color: t.destructive }}>{error}</Text> : null}
          {phase === "review" ? renderReview() : null}
        </View>
      </AppShell>
    );
  }

  // --- Review form (shared native / web) --------------------------------------------

  function renderReview() {
    return (
      <View style={{ gap: 20 }}>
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
            {categories.map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                selected={!useNewCategory && categoryId === c.id}
                onPress={() => {
                  setCategoryId(c.id);
                  setUseNewCategory(false);
                }}
              />
            ))}
            {useNewCategory && newCategoryName.trim() ? (
              <Chip
                label={`Nouvelle : ${newCategoryName.trim()}`}
                selected
                onPress={() => setUseNewCategory(false)}
              />
            ) : null}
            <Pressable
              onPress={() => {
                setUseNewCategory(true);
                setCategoryId(null);
              }}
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
              <Text style={{ fontSize: 14, fontWeight: "700", color: t.primary }}>Nouvelle</Text>
              <Ionicons name="add" size={14} color={t.primary} />
            </Pressable>
          </View>
          {useNewCategory ? (
            <Input
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder="Nom de la nouvelle catégorie"
              style={{ marginTop: 8 }}
            />
          ) : null}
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
                value={dateISO}
                onChangeText={setDateISO}
                placeholder={todayISO()}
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
                <Text style={{ fontSize: 15, color: t.foreground }}>{dateLabel(dateISO)}</Text>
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

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button label="Réessayer" variant="outline" onPress={resetToIdle} style={{ flex: 1 }} />
          <Button label="Enregistrer" onPress={save} style={{ flex: 1 }} />
        </View>
      </View>
    );
  }

  // --- Native main render ------------------------------------------------------------

  return (
    <AppShell
      subtitle="Nouvelle dépense"
      title="À la voix"
      bottomPad={32}
      action={<CloseButton onPress={() => router.back()} />}
    >
      <View style={{ gap: 20 }}>
        {phase === "review" ? (
          renderReview()
        ) : (
          <>
            {/* Local AI — preloaded automatically, nothing to pick */}
            {!modelsReady ? (
              <Card style={{ padding: 16 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <FieldLabel>IA locale</FieldLabel>
                  {downloadPct != null ? (
                    <Text
                      style={{
                        fontSize: 12,
                        fontVariant: ["tabular-nums"],
                        color: t.mutedForeground,
                      }}
                    >
                      {Math.round(downloadPct)} %
                    </Text>
                  ) : null}
                </View>
                {downloadPct != null ? (
                  <View style={{ marginTop: 10 }}>
                    <Muted style={{ marginBottom: 6 }}>{downloadLabel}</Muted>
                    <Progress value={downloadPct} />
                  </View>
                ) : error ? (
                  <View style={{ marginTop: 10 }}>
                    <Muted style={{ lineHeight: 18 }}>{error}</Muted>
                    <Button
                      label="Réessayer"
                      variant="outline"
                      onPress={prepareModels}
                      style={{ marginTop: 12, alignSelf: "stretch" }}
                    />
                  </View>
                ) : (
                  <Muted style={{ marginTop: 10, lineHeight: 18 }}>Préparation…</Muted>
                )}
                <Muted style={{ marginTop: 10, lineHeight: 18 }}>
                  Téléchargés une seule fois, stockés sur l'appareil. Aucune donnée ne quitte le
                  téléphone.
                </Muted>
              </Card>
            ) : null}

            {/* Mic */}
            <Card style={{ padding: 24, alignItems: "center" }}>
              <Pressable
                disabled={!modelsReady || busy}
                onPress={() => (phase === "recording" ? stopRecording() : startRecording())}
                style={({ pressed }) => ({
                  width: 104,
                  height: 104,
                  borderRadius: 52,
                  backgroundColor: phase === "recording" ? t.destructive : t.primary,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: !modelsReady || busy ? 0.4 : pressed ? 0.85 : 1,
                })}
                accessibilityRole="button"
                accessibilityLabel={
                  phase === "recording" ? "Arrêter l'enregistrement" : "Commencer l'enregistrement"
                }
              >
                <Ionicons
                  name={phase === "recording" ? "stop" : "mic"}
                  size={44}
                  color={t.primaryForeground}
                />
              </Pressable>
              <Text
                style={{
                  marginTop: 14,
                  fontFamily: FONTS.displayMedium,
                  fontSize: 16,
                  color: t.foreground,
                  textAlign: "center",
                }}
              >
                {statusLabel ??
                  (!modelsReady
                    ? "Préparation de l'IA locale…"
                    : "Appuyez et décrivez votre dépense")}
              </Text>
              {!modelsReady || busy ? null : (
                <Muted style={{ marginTop: 6, textAlign: "center" }}>
                  « 12,50 euros à la boulangerie hier »
                </Muted>
              )}
              {busy ? (
                <View style={{ marginTop: 16, alignSelf: "stretch" }}>
                  <Progress value={phase === "transcribing" ? 45 : 75} />
                </View>
              ) : null}
            </Card>

            {modelsReady && error ? (
              <Text style={{ fontSize: 12.5, color: t.destructive }}>{error}</Text>
            ) : null}
          </>
        )}
      </View>

      {/* Date picker (native only) */}
      {showPicker && Platform.OS !== "web" && (
        <DateTimePicker
          value={new Date(`${parsedDate}T00:00:00`)}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(_event, selected) => {
            setShowPicker(Platform.OS === "android");
            if (selected) setDateISO(isoFromLocalDate(selected));
          }}
        />
      )}
    </AppShell>
  );
}
