import { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { DarkScreenHeading, Screen, Button } from '@/components/campus-ui';
import { colors, s as baseStyles } from '@/constants/campus';
import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { darkColors } from '@/constants/dark-ui';
import { events, upcomingEvents } from '@/data/mockData';

import { showAlert } from '@/utils/feedback';

export default function EventDetailScreen() {
  const s = useAdaptiveStyles(baseStyles);
  const { isDark } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const upcoming = upcomingEvents.find(item => String(item.id) === id);
  const regular = events.find(item => String(item.id) === id);
  const event = upcoming
    ? {
        id: upcoming.id,
        title: upcoming.title,
        date: upcoming.date,
        time: upcoming.time,
        location: upcoming.location,
        description: `Sự kiện "${upcoming.title}" được tổ chức tại ${upcoming.location}. Kính mời toàn thể các bạn sinh viên tham gia nhiệt tình để có cơ hội giao lưu, học hỏi và tích lũy điểm rèn luyện!`,
      }
    : regular;
  const [registered, setRegistered] = useState(upcoming?.isRegistered ?? false);
  if (!event) return <Screen back><Text style={s.heading}>Không tìm thấy sự kiện.</Text></Screen>;
  function register() {
    if (registered) return;
    setRegistered(true);
    showAlert('Thành công', 'Đăng ký sự kiện thành công!');
  }
  return <Screen back>
    {isDark ? <>
      <DarkScreenHeading category="ĐỜI SỐNG SINH VIÊN" title="Chi tiết sự kiện" />
      <View style={[s.card, { overflow: 'hidden', backgroundColor: darkColors.subtle, minHeight: 145, padding: 15 }]}>
        <Image source={require('@/assets/dark-ui/event-contours.svg')} style={{ position: 'absolute', left: '54%', top: -1, width: 334.185, height: 149.673 }} />
        <Text style={[s.badge, { color: darkColors.accent }]}>{event.date}</Text>
        <Text style={[s.title, { fontSize: 23 }]}>{event.title}</Text>
        <Text style={[s.muted, { color: darkColors.link }]}>{event.time} · {event.location}</Text>
      </View>
      <View style={s.card}><Text style={s.heading}>Về sự kiện</Text><Text style={s.text}>{event.description}</Text></View>
    </> : <>
    <View style={s.placeholder}><Ionicons name="ticket-outline" size={64} color={colors.primary} /><Text style={s.badge}>CÙNG NHAU TRẢI NGHIỆM</Text></View>
    <Text style={s.title}>{event.title}</Text>
    <View style={s.card}>
      <Text style={s.text}>Ngày: {event.date}</Text><Text style={s.text}>Giờ: {event.time}</Text><Text style={s.text}>Địa điểm: {event.location}</Text>
    </View>
    <Text style={s.heading}>Giới thiệu sự kiện</Text><Text style={s.text}>{event.description}</Text>
    </>}
    {/* State đổi nhãn nút và chặn đăng ký lặp trong màn hình hiện tại. */}
    <Button title={registered ? 'Đã đăng ký' : 'Đăng ký tham gia'} onPress={register} disabled={registered} />
  </Screen>;
}

