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
import { lightColors } from "@/constants/light-ui";
import Ionicons from "@expo/vector-icons/Ionicons";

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
          contentContainerStyle={[s.content, { paddingHorizontal: 20, paddingTop: 10, gap: 14 }]}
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
              style={{ alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}
            >
              <Image
                source={isDark ? require('@/assets/dark-ui/back.svg') : require('@/assets/light-ui/back.svg')}
                style={{ width: 14.833, height: 11.5 }}
              />
            </Pressable>
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ScreenHeading({ title, category, settings = false }: { title: string; category: string; settings?: boolean }) {
  const { colors, fontsReady } = useAppTheme();
  return <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={[{ color: colors.accent, fontSize: 11, lineHeight: 15, fontWeight: '700' }, fontsReady && darkText('700')]}>{category}</Text>
      <Text accessibilityRole="header" style={[{ color: colors.text, fontSize: 28, lineHeight: 36, fontWeight: '700' }, fontsReady && darkText('700')]}>{title}</Text>
    </View>
    {settings && <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cài đặt"
      onPress={() => router.push('/settings')}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}
    >
      <Ionicons name="settings-outline" size={19} color={colors.link} />
    </Pressable>}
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
  const { colors, isDark, fontsReady } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: secondary || disabled ? colors.subtle : colors.primary, minHeight: 48, borderRadius: 14, paddingVertical: 12 },
        isDark && (secondary || disabled) && { backgroundColor: disabled ? darkColors.subtle : darkColors.card, borderWidth: 1, borderColor: darkColors.border },
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.buttonText, { color: secondary || disabled ? colors.link : isDark ? darkColors.text : lightColors.card }, fontsReady && darkText('600')]}>{title}</Text>
    </Pressable>
  );
}
