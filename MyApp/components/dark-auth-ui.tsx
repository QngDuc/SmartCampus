import { useState, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAppTheme } from '@/components/theme-provider';
import { darkColors as c, darkText } from '@/constants/dark-ui';

export function DarkAuthBrand({ compact = false }: { compact?: boolean }) {
  const { darkFontsReady } = useAppTheme();
  const gradient = `linear-gradient(90deg, ${c.brandStart}, ${c.brandEnd})`;
  const gradientStyle = Platform.OS === 'web' ? { backgroundImage: gradient } : { experimental_backgroundImage: gradient };

  return (
    <View style={[styles.brand, compact && styles.compact, gradientStyle]}>
      <Image source={require('@/assets/dark-ui/auth-contours.svg')} style={styles.contours} />
      <View style={styles.mark}>
        <Image source={require('@/assets/dark-ui/auth-mark.svg')} style={{ width: 24, height: 23 }} />
      </View>
      <Text style={[styles.brandName, darkFontsReady && darkText('700')]}>Smart Campus</Text>
      <Text style={[styles.school, darkFontsReady && darkText('500')]}>Trường Đại học Tây Nguyên</Text>
    </View>
  );
}

export function DarkAuthIntro({ title, children }: { title: string; children: ReactNode }) {
  const { darkFontsReady } = useAppTheme();
  return (
    <View style={styles.intro}>
      <Text accessibilityRole="header" style={[styles.title, darkFontsReady && darkText('700')]}>{title}</Text>
      <Text style={[styles.description, darkFontsReady && darkText()]}>{children}</Text>
    </View>
  );
}

export function DarkAuthField({ label, secret, ...input }: TextInputProps & { label: string; secret?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const { darkFontsReady } = useAppTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, darkFontsReady && darkText('600')]}>{label}</Text>
      <View style={styles.inputFrame}>
        <TextInput {...input} accessibilityLabel={label} secureTextEntry={secret && !revealed} placeholderTextColor={c.muted} style={[styles.input, darkFontsReady && darkText()]} />
        {secret && (
          <Pressable accessibilityRole="button" accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} style={styles.reveal} onPress={() => setRevealed((value) => !value)}>
            {revealed ? <Ionicons name="eye-off-outline" color={c.link} size={19} />
              : <Image source={require('@/assets/dark-ui/auth-eye.svg')} style={{ width: 20, height: 20 }} />}
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function DarkAuthLink({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  const { darkFontsReady } = useAppTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.linkButton}>
      <Text style={[styles.link, darkFontsReady && darkText('600')]}>{children}</Text>
    </Pressable>
  );
}

export function DarkAuthError({ message, connection }: { message: string; connection?: boolean }) {
  const { darkFontsReady } = useAppTheme();
  return (
    <View accessibilityRole="alert" style={styles.error}>
      <Text style={[styles.errorText, darkFontsReady && darkText('600')]}>{connection ? 'Không thể kết nối máy chủ' : message}</Text>
      {connection && <Text style={[styles.errorDetail, darkFontsReady && darkText()]}>Kiểm tra kết nối mạng rồi thử lại.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { minHeight: 135, backgroundColor: c.brandStart, borderRadius: 20, paddingHorizontal: 17, paddingVertical: 19, gap: 5, overflow: 'hidden' },
  compact: { minHeight: 121, paddingVertical: 12 },
  contours: { position: 'absolute', right: -25, top: 12, width: 241, height: 143 },
  mark: { width: 38, height: 38, borderRadius: 11, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  brandName: { color: c.text, fontSize: 25, lineHeight: 33, fontWeight: '700' },
  school: { color: c.link, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  intro: { gap: 4 },
  title: { color: c.text, fontSize: 30, lineHeight: 40, fontWeight: '700' },
  description: { color: c.muted, fontSize: 13, lineHeight: 18 },
  field: { gap: 6 },
  label: { color: c.text, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  inputFrame: { minHeight: 48, borderRadius: 13, paddingHorizontal: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.input, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minHeight: 46, paddingVertical: 8, color: c.text, fontSize: 14 },
  reveal: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  linkButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  link: { color: c.link, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  error: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 3, backgroundColor: c.dangerSurface },
  errorText: { color: c.danger, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  errorDetail: { color: c.text, fontSize: 12, lineHeight: 16 },
});
