import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { Button, ScreenHeading, Screen } from '@/components/campus-ui';
import { s as baseStyles } from '@/constants/campus';
import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { Image } from 'expo-image';
import { formatNoticeDate, useSchoolNotices } from '@/hooks/use-school-notices';

export default function EventsScreen() {
  const s = useAdaptiveStyles(baseStyles);
  const { colors, isDark } = useAppTheme();
  const { notices, loading, error, retry } = useSchoolNotices();
  const featured = notices[0];
  const remaining = featured ? notices.slice(1) : notices;

  return <Screen back={!isDark}>
    <ScreenHeading category="ĐỜI SỐNG SINH VIÊN" title="Sự kiện" />
    {featured && <>
      <View style={[s.card, { minHeight: 145, backgroundColor: colors.subtle, overflow: 'hidden' }]}>
        <Image source={isDark ? require('@/assets/dark-ui/event-contours.svg') : require('@/assets/light-ui/event-contours.svg')} style={{ position: 'absolute', left: '54%', top: -1, width: 334.185, height: 149.673 }} />
        <Text style={[s.badge, { color: colors.accent }]}>{formatNoticeDate(featured.publishedAt) || 'THÔNG BÁO SINH VIÊN'}</Text>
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
