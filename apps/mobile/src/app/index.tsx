import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isGuest } from "@/lib/guest";
import { ONBOARDING_KEY } from "./onboarding";

/** Entry point: routes to the app, login, or onboarding depending on state.
 * A session OR the local (guest) mode flag grants access to the tabs. */
export default function Index() {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data }, guest, seen] = await Promise.all([
        supabase.auth.getSession(),
        isGuest(),
        AsyncStorage.getItem(ONBOARDING_KEY),
      ]);
      setHref(data.session || guest ? "/(tabs)/dashboard" : seen ? "/login" : "/onboarding");
    })();
  }, []);

  if (!href) return null;
  return <Redirect href={href as never} />;
}
