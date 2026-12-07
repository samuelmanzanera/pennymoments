// ---------------------------------------------------------------------------
// Weekly gentle reminder — a single local notification (Sunday evening):
// the week's summary if it exists, otherwise a calm nudge. Fully local via
// expo-notifications; no push server, no remote anything.
//
// The reminder is re-scheduled on every app open so its content always
// reflects the latest bilan. No-op on web.
// ---------------------------------------------------------------------------

import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from "expo-notifications";
import type { AppData } from "@pennymoments/shared";
import { eur, monthOverview, currentMonth } from "@pennymoments/shared";

const REMINDER_ENABLED_KEY = "pennymoments-reminder-v1";
const REMINDER_ID_KEY = "pennymoments-reminder-id-v1";
const SUNDAY_WEEKDAY = 1; // expo CalendarTrigger weekday: 1 = Sunday
const HOUR = 20;
const MINUTE = 30;

export async function isReminderEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(REMINDER_ENABLED_KEY)) === "1";
}

async function setEnabledFlag(enabled: boolean): Promise<void> {
  if (enabled) await AsyncStorage.setItem(REMINDER_ENABLED_KEY, "1");
  else await AsyncStorage.removeItem(REMINDER_ENABLED_KEY);
}

/** Latest weekly summary, or a first-run nudge. */
function reminderBody(data: AppData): { title: string; body: string } {
  const insight = data.insights[0];
  if (insight) {
    return {
      title: "Votre bilan de la semaine",
      body: insight.summary,
    };
  }
  const { month, year } = currentMonth();
  const o = monthOverview(data, month, year);
  return {
    title: "Votre bilan de la semaine",
    body:
      o.totalSpent > 0
        ? `Vous avez dépensé ${eur(o.totalSpent)} ce mois-ci. 2 minutes le dimanche soir, et le cap est gardé.`
        : "Le dimanche soir, 2 minutes pour faire le point en douceur. Votre leçon de la semaine vous attend aussi.",
  };
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("weekly", {
    name: "Bilan hebdomadaire",
    importance: AndroidImportance.DEFAULT,
    lightColor: "#2E5A4B",
  });
}

/** Cancels any scheduled reminder and schedules a fresh one. */
async function scheduleReminder(data: AppData): Promise<void> {
  await ensureAndroidChannel();
  const previous = await AsyncStorage.getItem(REMINDER_ID_KEY);
  if (previous) {
    await Notifications.cancelScheduledNotificationAsync(previous).catch(() => undefined);
    await AsyncStorage.removeItem(REMINDER_ID_KEY);
  }
  const content = reminderBody(data);
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: content.title,
      body: content.body,
      sound: false,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.CALENDAR,
      repeats: true,
      weekday: SUNDAY_WEEKDAY,
      hour: HOUR,
      minute: MINUTE,
    },
  });
  await AsyncStorage.setItem(REMINDER_ID_KEY, id);
}

/**
 * Enables the weekly reminder: asks permission if needed, then schedules the
 * next Sunday-evening notification. Returns false when permission is denied.
 */
export async function enableWeeklyReminder(data: AppData): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const settings = await Notifications.getPermissionsAsync();
  let granted = settings.granted || settings.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  if (!granted) {
    const request = await Notifications.requestPermissionsAsync();
    granted = request.granted || request.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  }
  if (!granted) return false;

  await scheduleReminder(data);
  await setEnabledFlag(true);
  return true;
}

export async function disableWeeklyReminder(): Promise<void> {
  if (Platform.OS === "web") return;
  const id = await AsyncStorage.getItem(REMINDER_ID_KEY);
  if (id) {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    await AsyncStorage.removeItem(REMINDER_ID_KEY);
  }
  await setEnabledFlag(false);
}

/** Called on every app open when the reminder is enabled: refreshes content. */
export async function refreshWeeklyReminder(data: AppData): Promise<void> {
  if (Platform.OS === "web") return;
  if (!(await isReminderEnabled())) return;
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return;
  try {
    await scheduleReminder(data);
  } catch {
    // Scheduling is best-effort; the in-app bilan remains the source of truth.
  }
}
