import {
  Pressable,
  StyleSheet,
  StyleProp,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { ReactNode, useState } from "react";
import * as Haptics from "expo-haptics";
import { FONTS, useTheme } from "@/theme";

// ---------------------------------------------------------------------------
// Card — rounded-2xl, border border-border, bg-card
// ---------------------------------------------------------------------------

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const t = useTheme();
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.9 : 1 },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }, style]}>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Button — primary / outline / ghost / destructive (h-11, rounded-xl)
// ---------------------------------------------------------------------------

export type ButtonVariant = "primary" | "outline" | "ghost" | "destructive";

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  icon,
  style,
  height = 50,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  height?: number;
}) {
  const t = useTheme();
  const bg: Record<ButtonVariant, string> = {
    primary: t.primary,
    outline: "transparent",
    ghost: "transparent",
    destructive: t.destructive,
  };
  const textColor: Record<ButtonVariant, string> = {
    primary: t.primaryForeground,
    outline: t.foreground,
    ghost: t.foreground,
    destructive: "#FFFFFF",
  };
  const borderColor: Record<ButtonVariant, string | undefined> = {
    primary: undefined,
    outline: t.input,
    ghost: undefined,
    destructive: undefined,
  };
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        onPress();
      }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg[variant], height },
        borderColor[variant] ? { borderWidth: 1.5, borderColor: borderColor[variant] } : null,
        {
          borderRadius: 14,
          transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
          opacity: disabled ? 0.45 : pressed ? 0.92 : 1,
        },
        style,
      ]}
    >
      {icon}
      <Text style={{ color: textColor[variant], fontSize: 16, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

/** Small square ghost icon button (like the web's header actions / trash). */
export function IconButton({
  onPress,
  children,
  size = 36,
  color,
}: {
  onPress: () => void;
  children: ReactNode;
  size?: number;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.6 : 1,
        },
        color ? null : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

export function FieldLabel({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const t = useTheme();
  return (
    <Text
      style={[
        {
          fontSize: 11,
          letterSpacing: 0.8,
          textTransform: "uppercase",
          color: t.mutedForeground,
          fontWeight: "600",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Input({
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={t.mutedForeground}
      {...props}
      onFocus={(e) => {
        onFocus?.(e);
        setFocused(true);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        setFocused(false);
      }}
      style={[
        {
          height: 48,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: focused ? t.primary : t.input,
          backgroundColor: t.background,
          paddingHorizontal: 14,
          fontSize: 15,
          color: t.foreground,
          fontFamily: FONTS.sans,
        },
        style,
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Progress — h-2 rounded-full bg-muted with primary fill
// ---------------------------------------------------------------------------

export function Progress({
  value,
  height = 8,
  trackColor,
  fillColor,
}: {
  /** 0..100 */
  value: number;
  height?: number;
  trackColor?: string;
  fillColor?: string;
}) {
  const t = useTheme();
  const pct = Math.min(Math.max(value, 0), 100);
  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: trackColor ?? t.muted,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: `${Math.round(pct)}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: fillColor ?? t.primary,
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Chip — pill category selector (bg-primary when selected)
// ---------------------------------------------------------------------------

export function Chip({
  label,
  selected,
  onPress,
  small,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  small?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        small && { height: 36, paddingHorizontal: 12 },
        {
          backgroundColor: selected ? t.primary : t.card,
          borderColor: selected ? t.primary : t.border,
          transform: [{ scale: pressed ? 0.96 : 1 }],
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <Text
        style={{
          fontSize: small ? 12 : 14,
          fontWeight: "500",
          color: selected ? t.primaryForeground : t.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Switch row
// ---------------------------------------------------------------------------

export function SwitchRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: t.input, true: t.primary }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={t.input}
      />
      <Text style={{ fontSize: 14, color: t.foreground }}>{label}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Typography helpers
// ---------------------------------------------------------------------------

export function DisplayText({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const t = useTheme();
  return (
    <Text style={[{ fontFamily: FONTS.displayRegular, color: t.foreground }, style]}>
      {children}
    </Text>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ color: t.mutedForeground, fontSize: 13 }, style]}>{children}</Text>;
}

/** Thin horizontal divider inside grouped cards (divide-y). */
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ height: 1, backgroundColor: t.border }, style]} />;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  button: {
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
