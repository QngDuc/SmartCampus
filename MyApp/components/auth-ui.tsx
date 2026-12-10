import { useState, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppTheme } from '@/components/theme-provider';
import { brandYellow, darkColors, darkText } from '@/constants/dark-ui';
import { lightColors } from '@/constants/light-ui';

export function AuthBrand({ compact = false }: { compact?: boolean }) {
  const { isDark, fontsReady } = useAppTheme();
  const styles = isDark ? darkStyles : lightStyles;
  return (
    <View style={[styles.brand, compact && styles.compact]}>
      <Image source={isDark ? require('@/assets/dark-ui/auth-contours.svg') : require('@/assets/light-ui/auth-contours.svg')} style={styles.contours} />
      <View style={styles.mark}>
        <Image source={isDark ? require('@/assets/dark-ui/auth-mark.svg') : require('@/assets/light-ui/auth-mark.svg')} style={{ width: 24, height: 23 }} />
      </View>
      <View style={styles.brandCopy}>
        <Text style={[styles.brandName, fontsReady && darkText('700')]}>Smart Campus</Text>
        <Text style={[styles.school, fontsReady && darkText('500')]}>Trường Đại học Tây Nguyên</Text>
      </View>
    </View>
  );
}

export function AuthIntro({ title, children }: { title: string; children: ReactNode }) {
  const { isDark, fontsReady } = useAppTheme();
  const styles = isDark ? darkStyles : lightStyles;
  return (
    <View style={styles.intro}>
      <Text accessibilityRole="header" style={[styles.title, fontsReady && darkText('700')]}>{title}</Text>
      <Text style={[styles.description, fontsReady && darkText()]}>{children}</Text>
    </View>
  );
}

export function AuthPanel({ children }: { children: ReactNode }) {
  const { isDark } = useAppTheme();
  return <View style={(isDark ? darkStyles : lightStyles).panel}>{children}</View>;
}

export function AuthField({ label, secret, ...input }: TextInputProps & { label: string; secret?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const { isDark, fontsReady } = useAppTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const c = isDark ? darkColors : lightColors;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, fontsReady && darkText('600')]}>{label}</Text>
      <View style={styles.inputFrame}>
        <TextInput
          {...input}
          accessibilityLabel={label}
          autoCapitalize={secret ? 'none' : input.autoCapitalize}
          autoCorrect={secret ? false : input.autoCorrect}
          secureTextEntry={secret && !revealed}
          placeholderTextColor={c.muted}
          style={[styles.input, fontsReady && darkText()]}
        />
        {secret && (
          <Pressable accessibilityRole="button" accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} style={styles.reveal} onPress={() => setRevealed((value) => !value)}>
            {revealed ? <Ionicons name="eye-off-outline" color={c.link} size={19} />
              : <Image source={isDark ? require('@/assets/dark-ui/auth-eye.svg') : require('@/assets/light-ui/auth-eye.svg')} style={{ width: 20, height: 20 }} />}
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function AuthLink({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  const { isDark, fontsReady } = useAppTheme();
  const styles = isDark ? darkStyles : lightStyles;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.linkButton}>
      <Text style={[styles.link, fontsReady && darkText('600')]}>{children}</Text>
    </Pressable>
  );
}

export function AuthError({ message, connection }: { message: string; connection?: boolean }) {
  const { isDark, fontsReady } = useAppTheme();
  const styles = isDark ? darkStyles : lightStyles;
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <Text style={[styles.errorText, fontsReady && darkText('600')]}>{connection ? 'Không thể kết nối máy chủ' : message}</Text>
      {connection && <Text style={[styles.errorDetail, fontsReady && darkText()]}>Kiểm tra kết nối mạng rồi thử lại.</Text>}
    </View>
  );
}

function makeStyles(isDark: boolean) {
  const c = isDark ? darkColors : lightColors;
  return StyleSheet.create({
    brand: { minHeight: 90, flexDirection: 'row', alignItems: 'center', backgroundColor: c.primary, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 14, gap: 12, overflow: 'hidden' },
    compact: { minHeight: 80 },
    contours: { position: 'absolute', right: -10, top: -27, width: 240, height: 160, tintColor: '#ACD8FA' },
    mark: { width: 38, height: 38, borderRadius: 11, backgroundColor: brandYellow, alignItems: 'center', justifyContent: 'center' },
    brandCopy: { flex: 1, gap: 2 },
    brandName: { color: '#FFFFFF', fontSize: 25, lineHeight: 33, fontWeight: '700' },
    school: { color: '#F2F7FC', fontSize: 12, lineHeight: 16, fontWeight: '500' },
    panel: { borderWidth: 1, borderColor: c.border, backgroundColor: c.card, borderRadius: 22, padding: 18, gap: 12 },
    intro: { gap: 4 },
    title: { color: c.text, fontSize: 30, lineHeight: 40, fontWeight: '700' },
    description: { color: c.muted, fontSize: 13, lineHeight: 18 },
    field: { gap: 6 },
    label: { color: c.text, fontSize: 13, lineHeight: 18, fontWeight: '600' },
    inputFrame: { minHeight: 48, borderRadius: 13, paddingHorizontal: 12, borderWidth: 1, borderColor: isDark ? darkColors.border : lightColors.inputBorder, backgroundColor: c.input, flexDirection: 'row', alignItems: 'center' },
    input: { flex: 1, minHeight: 46, paddingVertical: 8, color: c.text, fontSize: 14 },
    reveal: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    linkButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    link: { color: c.link, fontSize: 14, fontWeight: '600', textAlign: 'center' },
    error: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 3, backgroundColor: c.dangerSurface },
    errorText: { color: c.danger, fontSize: 13, lineHeight: 18, fontWeight: '600' },
    errorDetail: { color: c.text, fontSize: 12, lineHeight: 16 },
  });
}

const darkStyles = makeStyles(true);
const lightStyles = makeStyles(false);
