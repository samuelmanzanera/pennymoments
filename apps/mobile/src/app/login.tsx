// ---------------------------------------------------------------------------
// Login / signup — one email field, a magic link, a passkey. Full-screen
// Apple-style layout (no header chrome). Magic links sign up AND sign in.
// ---------------------------------------------------------------------------

import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { makeRedirectUri } from "expo-auth-session";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Button, Input, Muted } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { enterGuestMode } from "@/lib/guest";
import { errorMessage } from "@/lib/voice/engine";
import { isPasskeySupported, signInWithPasskey } from "@/lib/passkey";
import { FONTS, useTheme } from "@/theme";

// The redirect the email link sends the user back to. Must be allow-listed in
// the Supabase dashboard (Authentication → URL Configuration) as
// `pennymoments://**`.
const redirectTo = makeRedirectUri({ native: "pennymoments://auth" });

/** Parses query params from the deep-linked URL. The implicit auth flow puts
 * tokens in the URL fragment (`#access_token=…`), others in the query. */
function paramsFromUrl(url: string): Record<string, string> {
  const raw = url.includes("#") ? url.split("#")[1] : (url.split("?")[1] ?? "");
  return Object.fromEntries(new URLSearchParams(raw));
}

/** Completes a magic-link sign-in from the deep-linked URL (implicit flow). */
async function createSessionFromUrl(url: string) {
  const { access_token, refresh_token } = paramsFromUrl(url);
  if (!access_token) return;
  const { error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) throw error;
}

export default function LoginScreen() {
  const t = useTheme();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passkeyReady = useMemo(() => isPasskeySupported(), []);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  // Handle linking into the app from the email client.
  const url = Linking.useLinkingURL();
  useEffect(() => {
    if (!url || sent) return;
    createSessionFromUrl(url).catch((e: unknown) =>
      setError(errorMessage(e) ?? "Connexion impossible"),
    );
  }, [url, sent]);

  const sendMagicLink = async () => {
    setError(null);
    if (!emailValid) {
      setError("Entrez une adresse email valide.");
      return;
    }
    setSending(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: redirectTo },
      });
      if (otpError) throw otpError;
      setSent(true);
    } catch (e: unknown) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const handlePasskeySignIn = async () => {
    setError(null);
    try {
      const result = await signInWithPasskey();
      if (result?.error) throw result.error;
    } catch (e: unknown) {
      Alert.alert(
        "Connexion par passkey impossible",
        errorMessage(e) ??
          "Vérifiez qu'une clé d'accès a été enregistrée pour ce compte, puis réessayez.",
      );
    }
  };

  const tryWithoutAccount = async () => {
    await enterGuestMode();
    router.replace("/(tabs)/dashboard");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: t.background }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand */}
        <View style={{ alignItems: "center", marginBottom: 44 }}>
          <View
            style={{
              width: 68,
              height: 68,
              borderRadius: 22,
              backgroundColor: t.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="leaf" size={32} color={t.primaryForeground} />
          </View>
          <Text
            style={{
              fontFamily: FONTS.displayMedium,
              fontSize: 32,
              color: t.foreground,
              marginTop: 22,
            }}
          >
            PennyMoments
          </Text>
          <Muted style={{ textAlign: "center", marginTop: 8, lineHeight: 22 }}>
            Le budget de la famille,{"\n"}pensé pour la sérénité.
          </Muted>
        </View>

        {sent ? (
          <View style={{ alignItems: "center", gap: 14 }}>
            <View
              style={{
                width: 76,
                height: 76,
                borderRadius: 26,
                backgroundColor: t.accentSoft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="mail-open-outline" size={34} color={t.accentForeground} />
            </View>
            <Text
              style={{
                fontFamily: FONTS.displayMedium,
                fontSize: 24,
                color: t.foreground,
                textAlign: "center",
                marginTop: 6,
              }}
            >
              Vérifiez votre boîte mail
            </Text>
            <Muted style={{ textAlign: "center", lineHeight: 23 }}>
              Un lien de connexion a été envoyé à{" "}
              <Text style={{ color: t.foreground, fontWeight: "600" }}>{email.trim()}</Text>.
              Touchez-le pour ouvrir l'application.
            </Muted>
            <Button
              label="Renvoyer le lien"
              variant="outline"
              onPress={sendMagicLink}
              style={{ alignSelf: "stretch", marginTop: 10 }}
            />
            <Pressable
              onPress={() => {
                setSent(false);
                setEmail("");
              }}
              hitSlop={8}
            >
              <Text style={{ color: t.primary, fontSize: 15, fontWeight: "600" }}>
                Utiliser une autre adresse
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="votre@email.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              onSubmitEditing={sendMagicLink}
              returnKeyType="send"
              style={{ height: 52, fontSize: 16 }}
            />
            <Button
              label={sending ? "Envoi…" : "Continuer"}
              onPress={sendMagicLink}
              disabled={sending || !emailValid}
              style={{ alignSelf: "stretch" }}
            />

            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
              <Text style={{ fontSize: 12.5, color: t.mutedForeground }}>ou</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
            </View>

            <Pressable
              onPress={handlePasskeySignIn}
              accessibilityRole="button"
              accessibilityLabel="Se connecter avec une clé d'accès"
              style={({ pressed }) => ({
                height: 52,
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: t.primary,
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "row",
                gap: 8,
                transform: [{ scale: pressed ? 0.98 : 1 }],
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Ionicons name="finger-print" size={20} color={t.primary} />
              <Text style={{ fontSize: 16, fontWeight: "600", color: t.primary }}>
                {passkeyReady ? "Utiliser une clé d'accès" : "Clé d'accès (passkey)"}
              </Text>
            </Pressable>

            {error ? (
              <Text
                style={{ fontSize: 13, color: t.destructive, textAlign: "center", marginTop: 4 }}
              >
                {error}
              </Text>
            ) : null}

            <Button
              label="Essayer sans compte (données locales)"
              variant="ghost"
              height={44}
              onPress={tryWithoutAccount}
              style={{ alignSelf: "stretch", marginTop: 8 }}
            />
          </View>
        )}

        <Muted style={{ textAlign: "center", marginTop: 40, fontSize: 12.5, lineHeight: 18 }}>
          Aucun mot de passe à retenir.{"\n"}Un lien sécurisé, à chaque connexion.
        </Muted>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
