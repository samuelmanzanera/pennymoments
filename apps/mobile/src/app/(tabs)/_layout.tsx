import { Ionicons } from "@expo/vector-icons";
import { Tabs, router } from "expo-router";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FONTS, useTheme } from "@/theme";

const BAR_HEIGHT = 64;

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: t.primary,
          tabBarInactiveTintColor: t.mutedForeground,
          tabBarStyle: {
            backgroundColor: t.surfaceElevated,
            borderTopColor: t.border,
            height: BAR_HEIGHT + insets.bottom,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "500",
            fontFamily: FONTS.sansMedium,
          },
          // Comfortable tap targets: icon and label stay in the top 48px,
          // the rest is safe-area padding.
          tabBarIconStyle: { marginTop: 2 },
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: "Accueil",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={23}
                color={color as string}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="budget"
          options={{
            title: "Budget",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? "wallet" : "wallet-outline"}
                size={23}
                color={color as string}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="insights"
          options={{
            title: "Bilan",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? "sparkles" : "sparkles-outline"}
                size={23}
                color={color as string}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Paramètres",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? "settings" : "settings-outline"}
                size={23}
                color={color as string}
              />
            ),
          }}
        />
      </Tabs>

      {/* Voice / AI FAB — stacked above the primary add FAB, thumb zone. */}
      <Pressable
        onPress={() => router.push("/voice")}
        accessibilityRole="button"
        accessibilityLabel="Ajouter une dépense à la voix"
        hitSlop={10}
        style={({ pressed }) => [
          styles.fabVoice,
          {
            bottom: BAR_HEIGHT + insets.bottom + 90,
            backgroundColor: t.card,
            borderColor: t.border,
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <Ionicons name="mic" size={24} color={t.primary} />
      </Pressable>

      {/* Floating action button — large, bottom-right (thumb zone),
          clearly separated from the tab links. */}
      <Pressable
        onPress={() => router.push("/add")}
        accessibilityRole="button"
        accessibilityLabel="Ajouter une dépense"
        hitSlop={10}
        style={({ pressed }) => [
          styles.fab,
          {
            bottom: BAR_HEIGHT + insets.bottom + 18,
            backgroundColor: t.primary,
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <Ionicons name="add" size={30} color={t.primaryForeground} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fabVoice: {
    position: "absolute",
    right: 23,
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#1E3A30",
        shadowOpacity: 0.25,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#1E3A30",
        shadowOpacity: 0.35,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 8 },
      default: {},
    }),
  },
});
