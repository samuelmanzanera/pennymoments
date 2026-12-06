import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ReactNode } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { FONTS, useTheme } from "@/theme";

/**
 * Port of the web AppShell: safe-top header with an uppercase eyebrow
 * subtitle + Fraunces display title + optional action, then px-5 content.
 * The bottom tab bar is provided by the tabs layout.
 */
export function AppShell({
  children,
  title,
  subtitle,
  action,
  scroll = true,
  bottomPad = 152,
  back,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  scroll?: boolean;
  bottomPad?: number;
  /** Renders a chevron-back button in the header (for stacked screens). */
  back?: () => void;
}) {
  const t = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.background }} edges={["top"]}>
      <Header subtitle={subtitle} title={title} action={action} back={back} />
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1, paddingBottom: bottomPad }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Header({
  subtitle,
  title,
  action,
  back,
}: {
  subtitle?: string;
  title?: string;
  action?: ReactNode;
  back?: () => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.header, { backgroundColor: t.background }]}>
      {back ? (
        <Pressable
          onPress={back}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={t.foreground} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: t.mutedForeground }]}>{subtitle}</Text>
        ) : null}
        {title ? (
          <Text numberOfLines={1} style={[styles.title, { color: t.foreground }]}>
            {title}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  subtitle: {
    fontSize: 11,
    letterSpacing: 1.8,
    textTransform: "uppercase",
    fontWeight: "500",
    marginBottom: 4,
  },
  title: {
    fontFamily: FONTS.displayRegular,
    fontSize: 30,
    lineHeight: 36,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 152,
  },
});
