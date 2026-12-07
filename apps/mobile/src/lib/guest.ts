// ---------------------------------------------------------------------------
// Local (guest) mode — the app is local-first, so it can be used without any
// account: data stays on the device, auth is entirely bypassed.
//
// The flag lives in AsyncStorage (NOT in the zustand store) so it never gets
// cleared by "Repartir de zéro" and survives data resets.
// ---------------------------------------------------------------------------

import AsyncStorage from "@react-native-async-storage/async-storage";

export const GUEST_KEY = "pennymoments-guest-v1";

export async function isGuest(): Promise<boolean> {
  return (await AsyncStorage.getItem(GUEST_KEY)) === "1";
}

export async function enterGuestMode(): Promise<void> {
  await AsyncStorage.setItem(GUEST_KEY, "1");
}

export async function exitGuestMode(): Promise<void> {
  await AsyncStorage.removeItem(GUEST_KEY);
}
