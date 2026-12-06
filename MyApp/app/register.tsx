import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Button } from '@/components/campus-ui';
import { AuthBrand, AuthError, AuthField, AuthIntro, AuthLink } from '@/components/auth-ui';

import { showAlert } from '@/utils/feedback';
import { useAuth } from '@/components/auth-provider';
import { registerUser } from '@/utils/auth';
import { describeSync } from '@/utils/academic';

export default function RegisterScreen() {
  const { signIn } = useAuth();
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function register() {
    // Kiểm tra các ô input có bị bỏ trống không.
    if (!studentId.trim() || !name.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      showAlert('Thông báo', 'Vui lòng nhập đầy đủ thông tin!');
      return;
    }
    if (!/^\d{8}$/.test(studentId.trim())) {
      showAlert('Thông báo', 'Mã sinh viên phải gồm đúng 8 chữ số.');
      return;
    }
    if (password !== confirmPassword) {
      showAlert('Thông báo', 'Mật khẩu xác nhận không khớp!');
      return;
    }
    if (password.length < 8) {
      showAlert('Thông báo', 'Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }

    setFailure(null);
    setIsSubmitting(true);
    try {
      const session = await registerUser({
        studentId: studentId.trim(),
        name: name.trim(),
        email: email.trim(),
        password,
      });
      const summary = await signIn(session);
      router.replace('/(tabs)/home');
      setTimeout(() => showAlert('Tạo tài khoản thành công', describeSync(summary)), 150);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Đã xảy ra lỗi.';
      setFailure(message);
    } finally {
      setIsSubmitting(false);
    }
  }
  return <Screen form>
    <AuthBrand compact />
    <AuthIntro title="Đăng ký">Tạo tài khoản bằng thông tin sinh viên.</AuthIntro>
    <View style={{ gap: 9 }}>
      <AuthField label="Họ và tên" placeholder="Nhập họ và tên" value={name} onChangeText={setName} autoCapitalize="words" />
      <AuthField label="Mã số sinh viên" placeholder="Nhập mã số sinh viên" value={studentId} onChangeText={setStudentId} keyboardType="number-pad" maxLength={8} />
      <AuthField label="Email sinh viên" placeholder="Nhập email sinh viên" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <AuthField label="Mật khẩu" placeholder="Ít nhất 8 ký tự" value={password} onChangeText={setPassword} secret />
      <AuthField label="Xác nhận mật khẩu" placeholder="Nhập lại mật khẩu" value={confirmPassword} onChangeText={setConfirmPassword} secret />
      </View>
    {failure && <AuthError message={failure} />}
    <Button title={isSubmitting ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'} onPress={register} disabled={isSubmitting} />
    <AuthLink onPress={() => router.replace('/')}>Đã có tài khoản? Đăng nhập</AuthLink>
  </Screen>;
}
