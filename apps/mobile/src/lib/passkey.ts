// ---------------------------------------------------------------------------
// Passkey (WebAuthn) bridge between supabase-js and the platform.
//
// - Web builds: supabase-js runs the ceremony itself via navigator.credentials.
// - Native (iOS/Android): supabase-js exposes the two-step API
//   (`auth.passkey.start*` / `verify*`) and `react-native-passkey` performs
//   the platform ceremony (Face ID / fingerprint).
//
// Native setup requirements (pennymoments.com):
//   1. Supabase dashboard: Authentication → Passkeys, RP ID = pennymoments.com
//   2. app.json: Associated Domains entitlement (webcredentials:pennymoments.com)
//   3. Host the AASA file at https://pennymoments.com/.well-known/apple-app-site-association
// ---------------------------------------------------------------------------

import { Platform } from "react-native";
import { Passkey, type PasskeyCreateRequest, type PasskeyGetRequest } from "react-native-passkey";
import { supabase } from "@/lib/supabase";

export function isPasskeySupported(): boolean {
  if (Platform.OS === "web") {
    return typeof navigator !== "undefined" && "credentials" in navigator;
  }
  try {
    return Passkey.isSupported();
  } catch {
    return false;
  }
}

/** Runs the full sign-in ceremony (discoverable credential — no email needed). */
export async function signInWithPasskey(): Promise<
  { error: { message: string } | null } | undefined
> {
  if (Platform.OS === "web") {
    return supabase.auth.signInWithPasskey();
  }
  const { data: options, error: challengeError } =
    await supabase.auth.passkey.startAuthentication();
  if (challengeError) throw challengeError;

  // Both packages speak standard WebAuthn JSON (base64url fields); their TS
  // types differ slightly, hence the bridge casts.
  const assertion = await Passkey.get(options.options as unknown as PasskeyGetRequest);

  await supabase.auth.passkey.verifyAuthentication({
    challengeId: options.challenge_id,
    credential: assertion as never,
  });
  return undefined;
}

/** Registers a new passkey for the currently signed-in user. */
export async function registerPasskey(): Promise<
  { error: { message: string } | null } | undefined
> {
  if (Platform.OS === "web") {
    return supabase.auth.registerPasskey();
  }
  const { data: options, error: challengeError } = await supabase.auth.passkey.startRegistration();
  if (challengeError) throw challengeError;

  const credential = await Passkey.create(options.options as unknown as PasskeyCreateRequest);

  await supabase.auth.passkey.verifyRegistration({
    challengeId: options.challenge_id,
    credential: credential as never,
  });
  return undefined;
}
