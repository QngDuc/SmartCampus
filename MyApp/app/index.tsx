import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Button } from '@/components/campus-ui';
import { AuthBrand, AuthError, AuthField, AuthIntro, AuthLink } from '@/components/auth-ui';

import { showAlert } from '@/utils/feedback';
import { useAuth } from '@/components/auth-provider';
import { ApiError, loginUser } from '@/utils/auth';
import { describeSync } from '@/utils/academic';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState<{ message: string; connection: boolean } | null>(null);

  async function login() {
    if (!identifier.trim() || !password.trim()) {
      showAlert('Thông báo', 'Vui lòng nhập đầy đủ thông tin!');
      return;
    }
    setFailure(null);
    setIsSubmitting(true);
    try {
      const session = await loginUser({ identifier: identifier.trim(), password });
      const summary = await signIn(session);
      router.replace('/(tabs)/home');
      setTimeout(() => showAlert('Đăng nhập thành công', describeSync(summary)), 150);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi.';
      setFailure({ message, connection: !(error instanceof ApiError) && message.startsWith('Không thể kết nối máy chủ') });
    } finally {
      setIsSubmitting(false);
    }
  }

  return <Screen form>
    <AuthBrand />
    <AuthIntro title="Đăng nhập">Dùng tài khoản sinh viên để tiếp tục.</AuthIntro>
    <View style={{ gap: 11 }}>
      <AuthField label="Email hoặc mã số sinh viên" placeholder="Nhập email hoặc MSSV" value={identifier} onChangeText={setIdentifier} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <AuthField label="Mật khẩu" placeholder="Nhập mật khẩu" value={password} onChangeText={setPassword} secret />
      </View>
    {failure && <AuthError {...failure} />}
    <Button title={isSubmitting ? 'Đang đăng nhập…' : failure?.connection ? 'Thử lại' : 'Đăng nhập'} onPress={login} disabled={isSubmitting} />
    <AuthLink onPress={() => router.push('/register')}>Chưa có tài khoản? Đăng ký</AuthLink>
    <AuthLink onPress={() => showAlert('Quên mật khẩu', 'Chức năng khôi phục mật khẩu sẽ được tích hợp sau.')}>Quên mật khẩu?</AuthLink>
  </Screen>;
}
