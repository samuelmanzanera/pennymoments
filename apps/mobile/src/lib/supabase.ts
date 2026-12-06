// ---------------------------------------------------------------------------
// Supabase client for the mobile app.
//
// - Sessions persist in AsyncStorage and auto-refresh.
// - `detectSessionInUrl: false` — deep links are handled manually on the login
//   screen (magic link redirect URL is parsed there).
// - Passkey support is experimental in supabase-js and must be opted in.
//   NOTE: native (iOS/Android) passkey ceremonies additionally require a web
//   domain configured as WebAuthn relying party (dashboard) plus the
//   Associated Domains entitlement and a native WebAuthn library. Until then,
//   `signInWithPasskey()` works on web builds and throws on native — the
//   login screen handles that gracefully.
// ---------------------------------------------------------------------------

import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the .env file.",
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    experimental: { passkey: true },
  },
});
