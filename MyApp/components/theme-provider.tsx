import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Platform, StyleSheet, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";
import { useFonts } from "expo-font";
import { darkColors, darkFontAssets, darkText } from "@/constants/dark-ui";
import { lightColors } from "@/constants/light-ui";
import type { TextStyle } from "react-native";
export type ThemeMode = "system" | "light" | "dark";
type Palette = Omit<typeof lightColors, "accentSurface" | "inputBorder">;
type Value = {
  mode: ThemeMode;
  isDark: boolean;
  fontsReady: boolean;
  colors: Palette;
  setMode: (m: ThemeMode) => void;
};
const C = createContext<Value | null>(null),
  KEY = "smartcampus-theme-mode";
const subscribeToHydration = () => () => {};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const sys = useColorScheme();
  // Match the light static HTML on the first web render before applying the device theme.
  const themeReady = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [fontsLoaded] = useFonts(darkFontAssets);
  const [mode, setM] = useState<ThemeMode>("system");
  useEffect(() => {
    let ok = true;
    const load = async () => {
      try {
        const x =
          Platform.OS === "web"
            ? localStorage.getItem(KEY)
            : await SecureStore.getItemAsync(KEY);
        if (ok && (x === "system" || x === "light" || x === "dark")) setM(x);
      } catch {}
    };
    void load();
    return () => {
      ok = false;
    };
  }, []);
  const setMode = useCallback((m: ThemeMode) => {
    setM(m);
    try {
      const p =
        Platform.OS === "web"
          ? Promise.resolve().then(() => localStorage.setItem(KEY, m))
          : SecureStore.setItemAsync(KEY, m);
      void p.catch(() => {});
    } catch {}
  }, []);
  const isDark = themeReady && (mode === "dark" || (mode === "system" && sys === "dark")),
    colors = isDark ? darkColors : lightColors;
  const value = useMemo(
    () => ({
      mode,
      isDark,
      colors,
      setMode,
      fontsReady: fontsLoaded,
    }),
    [mode, isDark, colors, setMode, fontsLoaded],
  );
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function useAppTheme() {
  const x = useContext(C);
  if (!x) throw Error("ThemeProvider missing");
  return x;
}
function adaptDarkColor(property: string, value: unknown): unknown {
  if (typeof value !== "string") return value;
  const hex =
    value.toUpperCase() === "WHITE"
      ? "#FFFFFF"
      : value.length === 4 && /^#[0-9a-f]{3}$/i.test(value)
        ? "#" +
          [...value.slice(1)]
            .map((ch) => ch.repeat(2))
            .join("")
            .toUpperCase()
        : value.toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(hex)) return value;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const saturation = Math.max(r, g, b) - Math.min(r, g, b);
  const blue = ["#2563EB", "#1D4ED8", "#1A73E8", "#1E40AF", "#1E3A8A"].includes(
    hex,
  );
  if (property === "backgroundColor") {
    if (blue) return darkColors.primary;
    if (hex === "#F1F5F9" || hex === "#F8FAFC" || hex === "#F9FAFB")
      return darkColors.input;
    if (luminance > 0.87 && saturation < 24) return darkColors.card;
    if (luminance > 0.62) {
      if (saturation < 24) return darkColors.subtle;
      if (g > r && g >= b) return "#173633";
      if (r > g && r > b)
        return r - b > 50 && g > b ? "#392F28" : darkColors.dangerSurface;
      return darkColors.subtle;
    }
  }
  if (
    property === "borderColor" ||
    property === "borderTopColor" ||
    property === "borderBottomColor"
  ) {
    if (blue) return darkColors.primary;
    if (luminance > 0.48) return darkColors.border;
  }
  if (property === "color") {
    if (
      hex === "#64748B" ||
      hex === "#475569" ||
      hex === "#94A3B8" ||
      hex === "#70757A"
    )
      return darkColors.muted;
    if (blue) return darkColors.link;
    if (r > g * 1.4 && r > b * 1.25) return darkColors.danger;
    if (g > r * 1.35 && g > b * 1.1) return darkColors.accent;
    return darkColors.text;
  }
  return value;
}

const lightTextColors: Record<string, string> = {
  '#0F172A': lightColors.text,
  '#111827': lightColors.text,
  '#1E293B': lightColors.text,
  '#334155': lightColors.text,
  '#475569': lightColors.muted,
  '#64748B': lightColors.muted,
  '#94A3B8': lightColors.muted,
  '#1D4ED8': lightColors.link,
  '#2563EB': lightColors.link,
  '#1E40AF': lightColors.link,
  '#15803D': lightColors.accent,
  '#166534': lightColors.accent,
};
const lightBackgroundColors: Record<string, string> = {
  '#FFFFFF': lightColors.card,
  '#FFF': lightColors.card,
  '#F1F5F9': lightColors.background,
  '#F8FAFC': lightColors.input,
  '#EFF6FF': lightColors.subtle,
  '#DBEAFE': lightColors.subtle,
  '#E8EEF7': lightColors.subtle,
  '#1D4ED8': lightColors.primary,
  '#2563EB': lightColors.primary,
};
const lightBorderColors: Record<string, string> = {
  '#CBD5E1': lightColors.border,
  '#E2E8F0': lightColors.border,
  '#93C5FD': lightColors.inputBorder,
  '#2563EB': lightColors.primary,
};

function adaptLightColor(property: string, value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const colors = property === 'color' ? lightTextColors
    : property === 'backgroundColor' ? lightBackgroundColors
      : lightBorderColors;
  return colors[value.toUpperCase()] ?? value;
}

export function useAdaptiveStyles<T extends object>(base: T): T {
  const { isDark, fontsReady } = useAppTheme();
  return useMemo(() => {
    const adaptColor = isDark ? adaptDarkColor : adaptLightColor;
    const adapted: Record<string, unknown> = {};
    for (const [name, style] of Object.entries(base)) {
      const flat = StyleSheet.flatten(style as never) as Record<
        string,
        unknown
      >;
      const next: Record<string, unknown> = { ...flat };
      for (const property of [
        "backgroundColor",
        "borderColor",
        "borderTopColor",
        "borderBottomColor",
        "color",
      ]) {
        if (property in next)
          next[property] = adaptColor(property, next[property]);
      }
      if (
        fontsReady &&
        typeof flat.fontSize === "number" &&
        !flat.fontFamily
      ) {
        Object.assign(
          next,
          darkText(flat.fontWeight as TextStyle["fontWeight"]),
        );
      }
      adapted[name] = next;
    }
    return StyleSheet.create(adapted as never) as T;
  }, [base, isDark, fontsReady]);
}
