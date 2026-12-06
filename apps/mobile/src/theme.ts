import { useColorScheme } from "react-native";

/**
 * Design system ported 1:1 from the web app (styles.css, "Mindful Budget"):
 * warm sand canvas, deep forest primary, soft accents. oklch → hex.
 */

export interface Palette {
  background: string;
  foreground: string;
  surface: string;
  surfaceElevated: string;
  card: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  success: string;
  warning: string;
  border: string;
  input: string;
  /** Pre-blended soft tints (web uses bg-primary/10 etc.) */
  primarySoft: string;
  accentSoft: string;
  successSoft: string;
  destructiveSoft: string;
}

export const light: Palette = {
  background: "#FAF8F3", // oklch(0.98 0.012 85)
  foreground: "#37332D", // oklch(0.24 0.02 80)
  surface: "#FCFAF7", // oklch(0.995 0.008 85)
  surfaceElevated: "#FFFFFF",
  card: "#FFFFFF",
  primary: "#2E5A4B", // oklch(0.36 0.05 165) — deep forest
  primaryForeground: "#FAF8F3",
  secondary: "#EFEAE0", // oklch(0.94 0.018 85)
  secondaryForeground: "#4A443C",
  muted: "#F1EDE5", // oklch(0.95 0.012 85)
  mutedForeground: "#7B746B", // oklch(0.5 0.02 80)
  accent: "#F2E4D2", // oklch(0.92 0.04 60)
  accentForeground: "#4A3F33",
  destructive: "#C24A38", // oklch(0.58 0.18 25)
  success: "#3F9E63", // oklch(0.62 0.12 160)
  warning: "#E0A64C", // oklch(0.78 0.15 70)
  border: "#E6E1D6", // oklch(0.9 0.015 85)
  input: "#ECE7DC", // oklch(0.92 0.015 85)
  primarySoft: "#E9EFEA", // primary/10 on sand
  accentSoft: "#F7EFE4", // accent/40 on sand
  successSoft: "#EAF4EC", // success/10
  destructiveSoft: "#F9E9E5", // destructive/10
};

export const dark: Palette = {
  background: "#1A231F", // oklch(0.18 0.02 165)
  foreground: "#F1EEE8", // oklch(0.96 0.01 85)
  surface: "#1F2A25", // oklch(0.22 0.02 165)
  surfaceElevated: "#242F29",
  card: "#25322B", // oklch(0.24 0.025 165)
  primary: "#72B595", // oklch(0.78 0.08 165)
  primaryForeground: "#1A231F",
  secondary: "#303F38", // oklch(0.28 0.02 165)
  secondaryForeground: "#F1EEE8",
  muted: "#303F38",
  mutedForeground: "#A8A29A", // oklch(0.72 0.015 85)
  accent: "#3B352E", // oklch(0.32 0.04 60)
  accentForeground: "#F1EEE8",
  destructive: "#D25A45", // oklch(0.65 0.18 25)
  success: "#5FB77F", // oklch(0.7 0.12 160)
  warning: "#E7B05C",
  border: "#3B4A43", // oklch(0.32 0.02 165)
  input: "#35443D",
  primarySoft: "#24352D",
  accentSoft: "#2E2B26",
  successSoft: "#22332A",
  destructiveSoft: "#3A2723",
};

export function useTheme(): Palette {
  const scheme = useColorScheme();
  return scheme === "dark" ? dark : light;
}

/** Fraunces serif for display/headings, Inter for body — same as the web. */
export const FONTS = {
  display: "Fraunces_600SemiBold",
  displayRegular: "Fraunces_400Regular",
  displayMedium: "Fraunces_500Medium",
  sans: "Inter_400Regular",
  sansMedium: "Inter_500Medium",
  sansSemiBold: "Inter_600SemiBold",
  sansBold: "Inter_700Bold",
} as const;
