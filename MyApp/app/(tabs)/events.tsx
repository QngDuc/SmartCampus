import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { Button, DarkScreenHeading, Screen } from '@/components/campus-ui';
import { s as baseStyles } from '@/constants/campus';
import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { darkColors } from '@/constants/dark-ui';
import { Image } from 'expo-image';
import { formatNoticeDate, useSchoolNotices } from '@/hooks/use-school-notices';

export default function EventsScreen() {
  const s = useAdaptiveStyles(baseStyles);
  const { isDark } = useAppTheme();
  const { notices, loading, error, retry } = useSchoolNotices();
  const featured = isDark && notices.length ? notices[0] : null;
  const remaining = featured ? notices.slice(1) : notices;

  return <Screen>
    {isDark ? <DarkScreenHeading category="ĐỜI SỐNG SINH VIÊN" title="Sự kiện" /> : <>
    <Text style={s.badge}>THÔNG BÁO SINH VIÊN</Text><Text style={s.title}>Thông báo</Text>
    <View style={s.hero}>
      <Text style={[s.heading, s.white]}>Cập nhật mới từ nhà trường</Text>
      <Text style={[s.text, s.white]}>Thông báo được lấy từ website chính thức của Trường Đại học Tây Nguyên.</Text>
    </View></>}
    {featured && <>
      <View style={[s.card, { minHeight: 145, backgroundColor: darkColors.subtle, overflow: 'hidden' }]}>
        <Image source={require('@/assets/dark-ui/event-contours.svg')} style={{ position: 'absolute', left: '54%', top: -1, width: 334.185, height: 149.673 }} />
        <Text style={[s.badge, { color: darkColors.accent }]}>{formatNoticeDate(featured.publishedAt) || 'THÔNG BÁO SINH VIÊN'}</Text>
        <Text style={[s.title, { fontSize: 23 }]}>{featured.title}</Text>
        {!!featured.description && <Text style={s.muted} numberOfLines={2}>{featured.description}</Text>}
      </View>
      <Button title="Xem chi tiết" onPress={() => void Linking.openURL(featured.url)} />
      {!!remaining.length && <Text style={s.heading}>Thông báo khác</Text>}
    </>}

    {loading && <ActivityIndicator accessibilityLabel="Đang tải thông báo" />}
    {error && <View style={s.card}>
      <Text style={s.text}>Chưa tải được thông báo. Kiểm tra API rồi thử lại.</Text>
      <Pressable accessibilityRole="button" onPress={retry}><Text style={s.link}>Tải lại</Text></Pressable>
    </View>}
    {!loading && !error && notices.length === 0 && <Text style={s.muted}>Website trường chưa có thông báo nào.</Text>}

    {remaining.map(notice => {
      const date = formatNoticeDate(notice.publishedAt);
      return <Pressable accessibilityRole="link" key={notice.id} style={s.card} onPress={() => void Linking.openURL(notice.url)}>
        {!!date && <Text style={s.badge}>{date}</Text>}
        <Text style={s.heading}>{notice.title}</Text>
        {!!notice.description && <Text style={s.text}>{notice.description}</Text>}
        <Text style={s.link}>Đọc trên website trường →</Text>
      </Pressable>;
    })}
  </Screen>;
}
