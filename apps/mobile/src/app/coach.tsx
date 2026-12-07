// ---------------------------------------------------------------------------
// Chat with the coach — on-device conversation over the app's real numbers.
// Same model as voice expenses; heuristic context; no network.
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { AppShell } from "@/components/AppShell";
import { Button, Card } from "@/components/ui";
import { engine, DEFAULT_LLM_MODEL_ID } from "@/lib/voice/engine";
import { buildChatSystem, type ChatMessage } from "@/lib/coach/chat";
import { useStore } from "@/store";
import { FONTS, useTheme } from "@/theme";

const QUICK_PROMPTS = [
  "Où va notre argent ce mois-ci ?",
  "Comment réduire les courses sans se priver ?",
  "Aide-moi à démarrer un fonds d'urgence",
  "Que penses-tu de mon budget ?",
];

export default function CoachChatScreen() {
  const t = useTheme();
  const router = useRouter();
  const data = useStore((s) => s.data);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null); // null = checking
  const listRef = useRef<ScrollViewInstance | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    (async () => {
      if (!engine.isNative) {
        setReady(false);
        return;
      }
      try {
        setReady(await engine.isLlmDownloaded(DEFAULT_LLM_MODEL_ID));
      } catch {
        setReady(false);
      }
    })();
  }, []);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking || !ready) return;
    const history = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(history);
    setInput("");
    setThinking(true);
    try {
      const system = buildChatSystem(data, data.insights);
      const answer = await engine.chat(
        [{ role: "system" as const, content: system }, ...history.slice(-9)],
        500,
      );
      if (!cancelledRef.current) {
        setMessages((prev) => [...prev, { role: "assistant", content: answer }]);
      }
    } catch {
      if (!cancelledRef.current) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "Désolée, je n'ai pas réussi à répondre. Réessayez dans un instant.",
          },
        ]);
      }
    } finally {
      if (!cancelledRef.current) setThinking(false);
    }
  };

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  // --- Model missing / web ---------------------------------------------------
  if (ready === false) {
    return (
      <AppShell subtitle="Votre coach" title="Discuter" back={() => router.back()}>
        <Card style={{ alignItems: "center", padding: 24 }}>
          <Ionicons name="chatbubbles-outline" size={32} color={t.mutedForeground} />
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 18,
              color: t.foreground,
              marginTop: 12,
              textAlign: "center",
            }}
          >
            {engine.isNative
              ? "Le modèle IA n'est pas encore téléchargé"
              : "Disponible sur iPhone et Android"}
          </Text>
          <Text
            style={{
              fontSize: 13.5,
              lineHeight: 20,
              color: t.mutedForeground,
              marginTop: 8,
              textAlign: "center",
            }}
          >
            {engine.isNative
              ? "Le coach utilise le même modèle local que la dictée vocale. Téléchargez-le une fois — tout reste sur votre téléphone."
              : "La conversation avec le coach fonctionne dans l'application mobile, entièrement sur l'appareil."}
          </Text>
          {engine.isNative ? (
            <Button
              label="Télécharger le modèle IA"
              onPress={() => router.push("/voice")}
              style={{ marginTop: 16, alignSelf: "stretch" }}
            />
          ) : null}
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      subtitle="Votre coach"
      title="Discuter"
      back={() => router.back()}
      scroll={false}
      bottomPad={20}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        {/* Intro when empty */}
        {messages.length === 0 ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            <Card style={{ backgroundColor: t.accentSoft, borderColor: t.accent }}>
              <Text style={{ fontSize: 13.5, lineHeight: 20, color: t.accentForeground }}>
                Posez vos questions sur votre mois : je connais vos chiffres réels, tout reste sur
                votre téléphone. Je propose, vous décidez.
              </Text>
            </Card>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {QUICK_PROMPTS.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => send(p)}
                  style={{
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: t.border,
                    backgroundColor: t.card,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                  }}
                >
                  <Text style={{ fontSize: 12.5, color: t.foreground }}>{p}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Messages */}
        <ScrollView
          ref={listRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12, gap: 10 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((m, i) => (
            <View
              key={i}
              style={{
                alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                maxWidth: "85%",
                borderRadius: 18,
                backgroundColor: m.role === "user" ? t.primary : t.card,
                borderWidth: m.role === "user" ? 0 : 1,
                borderColor: t.border,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  lineHeight: 21,
                  color: m.role === "user" ? t.primaryForeground : t.foreground,
                }}
              >
                {m.content}
              </Text>
            </View>
          ))}
          {thinking ? (
            <View
              style={{
                alignSelf: "flex-start",
                borderRadius: 18,
                backgroundColor: t.card,
                borderWidth: 1,
                borderColor: t.border,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <Text style={{ fontSize: 14, color: t.mutedForeground }}>Votre coach réfléchit…</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Input */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 8,
            paddingHorizontal: 20,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderTopColor: t.border,
            backgroundColor: t.background,
          }}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Posez une question…"
            placeholderTextColor={t.mutedForeground}
            multiline
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
            style={{
              flex: 1,
              minHeight: 44,
              maxHeight: 110,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: t.input,
              backgroundColor: t.card,
              paddingHorizontal: 14,
              paddingVertical: 10,
              fontSize: 15,
              color: t.foreground,
            }}
          />
          <Pressable
            onPress={() => send(input)}
            disabled={thinking || !input.trim()}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: t.primary,
              alignItems: "center",
              justifyContent: "center",
              opacity: thinking || !input.trim() ? 0.4 : pressed ? 0.85 : 1,
            })}
            accessibilityRole="button"
            accessibilityLabel="Envoyer"
          >
            <Ionicons name="arrow-up" size={20} color={t.primaryForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </AppShell>
  );
}
