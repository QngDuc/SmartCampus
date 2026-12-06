import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Image } from "expo-image";
import { s } from "@/constants/campus";
import { useAppTheme } from "@/components/theme-provider";
import { darkColors, darkText } from "@/constants/dark-ui";

// Chỉ tách phần khung màn hình và nút vì chúng được dùng nhiều lần.
type ScreenProps = { children: ReactNode; back?: boolean; form?: boolean };
export function Screen({ children, back = false, form = false }: ScreenProps) {
  const { colors, isDark } = useAppTheme();
  const pageStyle = { flex: 1, backgroundColor: colors.background } as const;
  return (
    <SafeAreaView style={pageStyle} edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView
        style={pageStyle}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        enabled={form}
      >
        <ScrollView
          contentContainerStyle={[s.content, isDark && { paddingHorizontal: 20, paddingTop: 10, gap: 14 }]}
          keyboardShouldPersistTaps="handled"
        >
          {back && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
              onPress={() =>
                router.canGoBack()
                  ? router.back()
                  : router.replace("/(tabs)/home")
              }
              style={isDark ? { alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: darkColors.border, backgroundColor: darkColors.card, alignItems: 'center', justifyContent: 'center' } : { paddingVertical: 8 }}
            >
              {isDark ? <Image source={require('@/assets/dark-ui/back.svg')} style={{ width: 14.833, height: 11.5 }} />
                : <Text style={[s.link, { color: colors.primary }]}>‹ Quay lại</Text>}
            </Pressable>
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function DarkScreenHeading({ title, category }: { title: string; category: string }) {
  const { darkFontsReady } = useAppTheme();
  return <View style={{ gap: 3 }}>
    <Text style={[{ color: darkColors.accent, fontSize: 11, lineHeight: 15, fontWeight: '700' }, darkFontsReady && darkText('700')]}>{category}</Text>
    <Text accessibilityRole="header" style={[{ color: darkColors.text, fontSize: 28, lineHeight: 36, fontWeight: '700' }, darkFontsReady && darkText('700')]}>{title}</Text>
  </View>;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
};
export function Button({
  title,
  onPress,
  secondary = false,
  disabled = false,
}: ButtonProps) {
  const { colors, isDark, darkFontsReady } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: secondary ? colors.subtle : colors.primary },
        isDark && { minHeight: 48, borderRadius: 14, paddingVertical: 12 },
        isDark && (secondary || disabled) && { backgroundColor: disabled ? darkColors.subtle : darkColors.card, borderWidth: 1, borderColor: darkColors.border },
        !isDark && disabled && s.disabled,
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.buttonText, secondary && { color: colors.primary }, isDark && { color: secondary || disabled ? darkColors.link : darkColors.text, fontSize: 14 }, darkFontsReady && darkText('600')]}>{title}</Text>
    </Pressable>
  );
}
