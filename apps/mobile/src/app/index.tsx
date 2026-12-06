import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ONBOARDING_KEY } from "./onboarding";

/** Entry point: routes to the app, login, or onboarding depending on state. */
export default function Index() {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const seen = await AsyncStorage.getItem(ONBOARDING_KEY);
      setHref(data.session ? "/(tabs)/dashboard" : seen ? "/login" : "/onboarding");
    })();
  }, []);

  if (!href) return null;
  return <Redirect href={href as never} />;
}
