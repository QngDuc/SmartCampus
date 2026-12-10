import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import {
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image as DesignImage } from 'expo-image';
import { brandYellow, darkColors, darkText } from '@/constants/dark-ui';
import { lightColors } from '@/constants/light-ui';
import { Screen } from '@/components/campus-ui';
import { useAuth } from '@/components/auth-provider';
import { calculateGpa, classifyGpa, parseCourseGrades } from '@/utils/academic';
import { upcomingEvents } from '@/data/mockData';

type QuickAction = {
  label: string;
  route: Href;
};

const darkShortcutIcons = [
  [require('@/assets/dark-ui/shortcut-grades.svg'), 13.3, 14.092],
  [require('@/assets/dark-ui/shortcut-schedule.svg'), 12.508, 15.675],
  [require('@/assets/dark-ui/shortcut-map.svg'), 15.675, 15.675],
  [require('@/assets/dark-ui/shortcut-events.svg'), 14.092, 14.883],
  [require('@/assets/dark-ui/home-bell.svg'), 12.508, 15.675],
  [require('@/assets/dark-ui/shortcut-gpa.svg'), 10.925, 15.675],
] as const;
const lightShortcutIcons = [
  require('@/assets/light-ui/shortcut-grades.svg'),
  require('@/assets/light-ui/shortcut-schedule.svg'),
  require('@/assets/light-ui/shortcut-map.svg'),
  require('@/assets/light-ui/shortcut-events.svg'),
  require('@/assets/light-ui/home-bell.svg'),
  require('@/assets/light-ui/shortcut-gpa.svg'),
];

const QUICK_ACTIONS: QuickAction[] = [
  { label: 'Điểm', route: '/(tabs)/grades' },
  { label: 'TKB', route: '/(tabs)/schedule' },
  { label: 'Bản đồ', route: '/(tabs)/map' },
  { label: 'Sự kiện', route: '/(tabs)/events' },
  { label: 'Thông báo', route: '/notifications' },
  { label: 'GPA', route: '/(tabs)/grades' },
];

export default function HomeScreen() {
  const { isDark, fontsReady, colors } = useAppTheme();
  const design = isDark ? darkHome : lightHome;
  const styles = useAdaptiveStyles(baseStyles);
  const {
    user,
    grades,
    timetable,
    isSyncing,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
  } = useAuth();
  const recentNotifications = notifications.slice(0, 5);
  const gradeSummary = calculateGpa(grades ? parseCourseGrades(grades.tables) : []);
  const weekdays = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const todayName = weekdays[new Date().getDay()];
  const todayLessons = timetable?.schedules.filter(item => item.day === todayName) ?? [];
  const nextLesson = todayLessons[0];
  // Lớp: chỉ hiển thị nếu dữ liệu user có trường này (đổi tên trường cho khớp với model của bạn)
  const className = (user as { className?: string } | null)?.className;

  const events = (<>
      <View style={styles.sectionHeaderBetween}>
        <Text style={styles.sectionTitle}>Sự kiện sắp tới</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xem tất cả sự kiện"
          onPress={() => router.push('/(tabs)/events')}
        >
          <Text style={styles.viewAllLink}>Xem tất cả</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.eventsScrollContainer}
        style={styles.eventsScroll}
      >
        {upcomingEvents.map(event => (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            accessibilityLabel={`Sự kiện ${event.title}`}
            style={({ pressed }) => [styles.eventCard, pressed && styles.pressed]}
            onPress={() =>
              router.push({
                pathname: '/event-detail',
                params: { id: event.id },
              })
            }
          >
            <View style={styles.eventImageWrapper}>
              <Image source={{ uri: event.image }} style={styles.eventImage} resizeMode="cover" />

              {/* Tag danh mục */}
              <View style={styles.eventCategoryBadge}>
                <Text style={styles.eventCategoryText}>{event.category}</Text>
              </View>

              {/* Tag đã đăng ký nếu có */}
              {event.isRegistered && (
                <View style={styles.eventRegisteredBadge}>
                  <Text style={styles.eventRegisteredText}>✓ Đã đăng ký</Text>
                </View>
              )}
            </View>

            <View style={styles.eventContent}>
              <Text style={styles.eventTitle} numberOfLines={2}>
                {event.title}
              </Text>
              <Text style={styles.eventMeta}>
                📅 {event.date} - {event.time}
              </Text>
              <Text style={styles.eventLocation} numberOfLines={1}>
                📍 {event.location}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

  </>);

  return (
    <Screen>
      <View style={design.header}>
        <View style={design.flex}>
          <Text style={[design.eyebrow, fontsReady && darkText('700')]}>TRƯỜNG ĐẠI HỌC TÂY NGUYÊN</Text>
          <Text accessibilityRole="header" style={[design.heading, fontsReady && darkText('700')]}>Smart Campus</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Mở danh sách thông báo" style={design.iconButton} onPress={() => router.push('/notifications')}>
          <DesignImage source={isDark ? require('@/assets/dark-ui/home-bell.svg') : require('@/assets/light-ui/home-bell.svg')} style={{ width: 12.508, height: 15.675 }} />
          {unreadNotificationCount > 0 && <View style={styles.bellBadge} />}
        </Pressable>
      </View>
      {/* 1. THẺ SINH VIÊN */}
      <Pressable accessibilityRole="button" accessibilityLabel="Mở hồ sơ cá nhân" onPress={() => router.navigate('/(tabs)/profile')}>
        <Text style={[design.greeting, fontsReady && darkText('700')]}>Chào {user?.name ?? 'bạn'}!</Text>
        <Text style={[design.meta, fontsReady && darkText()]}>MSSV {user?.studentId ?? '—'}{className ? ` · ${className}` : ''}</Text>
      </Pressable>

      <Pressable accessibilityRole="button" accessibilityLabel="Mở thời khóa biểu hôm nay" onPress={() => router.push('/(tabs)/schedule')}
        style={design.lesson}>
        <DesignImage source={require('@/assets/dark-ui/home-contours.svg')} style={design.contours} />
        <Text style={[design.eyebrow, design.lessonEyebrow, fontsReady && darkText('700')]}>TIẾT HỌC TIẾP THEO</Text>
        <Text style={[design.subject, fontsReady && darkText('700')]}>{nextLesson?.subject ?? (isSyncing && !timetable ? 'Đang đồng bộ thời khóa biểu…' : 'Không có lịch học hôm nay')}</Text>
        {nextLesson && <View style={design.inline}>
          <DesignImage source={require('@/assets/dark-ui/home-pin.svg')} style={{ width: 11.125, height: 13 }} tintColor="#F2F7FC" />
          <Text style={[design.lessonMeta, fontsReady && darkText()]}>{[nextLesson.date, nextLesson.period && `Tiết ${nextLesson.period}`, nextLesson.room && `P. ${nextLesson.room}`].filter(Boolean).join(' · ')}</Text>
        </View>}
        <View style={[design.inline, design.lessonLink]}>
          <Text style={[design.link, fontsReady && darkText('600')]}>Xem lịch học</Text>
          <DesignImage source={require('@/assets/light-ui/home-arrow.svg')} style={{ width: 11.867, height: 9.2 }} tintColor={lightColors.link} />
        </View>
      </Pressable>

      {/* 2. HAI THẺ THỐNG KÊ GPA VÀ TÍN CHỈ */}
      <View style={[styles.statsRow, design.stats]}>
        {/* Thẻ GPA */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xem chi tiết GPA"
          style={({ pressed }) => [styles.statCard, design.stat, design.statDivider, pressed && styles.pressed]}
          onPress={() => router.push('/(tabs)/grades')}
        >
          <View style={styles.statTop}>
            <Text style={[styles.statLabel, design.statLabel]}>GPA tích lũy</Text>
          </View>
          <Text style={[styles.statValue, design.statValue]}>
            {gradeSummary.gpa === null ? '—' : gradeSummary.gpa.toFixed(2)}
          </Text>
          <Text style={styles.statCaption}>
            {gradeSummary.gpa !== null
              ? `Xếp loại ${classifyGpa(gradeSummary.gpa)}`
              : isSyncing
                ? 'Đang đồng bộ điểm…'
                : grades
                  ? 'Chưa đọc được điểm chữ'
                  : 'Chưa có dữ liệu điểm'}
          </Text>
        </Pressable>

        {/* Thẻ Tín chỉ */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xem chi tiết Tín chỉ"
          style={({ pressed }) => [styles.statCard, design.stat, pressed && styles.pressed]}
          onPress={() => router.push('/(tabs)/grades')}
        >
          <View style={styles.statTop}>
            <Text style={[styles.statLabel, design.statLabel]}>Tín chỉ</Text>
          </View>
          <Text style={[styles.statValue, design.statValue]}>
            {gradeSummary.gpa === null ? '—' : gradeSummary.earnedCredits}
          </Text>
          <Text style={styles.statCaption}>Số tín chỉ đã tích lũy</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Thao tác nhanh</Text>

      <View style={styles.quickActionsRow}>
        {QUICK_ACTIONS.map((action, index) => {
          const [darkIcon, width, height] = darkShortcutIcons[index];
          return (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [styles.quickActionItem, design.shortcut, pressed && styles.pressed]}
              onPress={() => router.push(action.route)}
            >
              <View style={design.shortcutIcon}>
                <DesignImage source={isDark ? darkIcon : lightShortcutIcons[index]} style={{ width, height }} />
              </View>
              <Text style={[styles.actionLabel, design.shortcutLabel]}>{action.label === 'GPA' ? 'Tính GPA' : action.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {isDark && events}

      {/* 6. THÔNG BÁO MỚI NHẤT */}
      <View style={styles.sectionHeaderBetween}>
        <Text style={styles.sectionTitle}>Thông báo mới nhất</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở danh sách thông báo"
          onPress={() => router.push('/notifications')}
        >
          {isDark ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : <Text style={styles.viewAllLink}>Xem tất cả</Text>}
        </Pressable>
      </View>

      <View style={styles.notificationsList}>
        {recentNotifications.length === 0 && (
          <View style={styles.notificationCard}>
            <View style={[styles.notificationIconBox, styles.iconBoxRead]}>
              <Ionicons name="notifications-outline" size={20} color={colors.link} />
            </View>
            <View style={styles.notificationContentCol}>
              <Text style={styles.notificationTitle}>
                {isSyncing ? 'Đang cập nhật thông báo...' : 'Chưa có thông báo mới'}
              </Text>
              <Text style={styles.notificationBody}>
                {isSyncing
                  ? 'Đang lấy điểm và thông báo thật từ cổng thông tin trường.'
                  : 'Khi có điểm mới hoặc thông báo từ trường, hệ thống sẽ hiển thị tại đây.'}
              </Text>
            </View>
          </View>
        )}
        {recentNotifications.map(item => {
          const isUnread = !item.isRead;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Thông báo: ${item.title}`}
              style={({ pressed }) => [
                styles.notificationCard,
                isUnread && styles.notificationUnreadCard,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                void markNotificationRead(item.id);
                if (item.type === 'grade') {
                  router.push('/(tabs)/grades');
                } else if (item.url) {
                  void Linking.openURL(item.url);
                } else {
                  router.push('/notifications');
                }
              }}
            >
              <View
                style={[
                  styles.notificationIconBox,
                  isUnread ? styles.iconBoxUnread : styles.iconBoxRead,
                ]}
              >
                {!isDark ? <DesignImage source={require('@/assets/light-ui/home-bell.svg')} style={{ width: 12.508, height: 15.675 }} /> : <>
                {item.type === 'grade' && <Ionicons name="school" size={20} color="#2563EB" />}
                {item.type === 'event' && <Ionicons name="megaphone" size={20} color="#2563EB" />}
                {item.type === 'system' && (
                  <Ionicons name="settings-sharp" size={20} color="#2563EB" />
                )}
                </>}
              </View>

              <View style={styles.notificationContentCol}>
                <View style={styles.notificationTitleRow}>
                  <Text style={styles.notificationTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  {isUnread && <View style={styles.unreadDot} />}
                </View>

                <Text style={styles.notificationBody} numberOfLines={2}>
                  {item.content}
                </Text>

                <Text style={styles.notificationTime}>{item.time}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {!isDark && events}
      <View style={{ height: 24 }} />
    </Screen>
  );
}

/* ===== Bóng đổ và bo góc dùng chung cho mọi card ===== */
const CARD_RADIUS = 22;

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
  },
  android: {
    elevation: 3,
    shadowColor: '#0F172A',
  },
  default: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
  },
});

const baseStyles = StyleSheet.create({
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },

  /* ===== Thống kê ===== */
  statsRow: {
    flexDirection: 'row',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_RADIUS,
    padding: 16,
    ...cardShadow,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  statValue: {
    fontSize: 30,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 14,
  },
  statCaption: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  viewAllLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  quickActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  quickActionItem: {
    width: '32%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 6,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginTop: 8,
  },

  /* ===== Sự kiện ===== */
  eventsScroll: {
    // Cho phép bóng đổ của thẻ hiển thị đầy đủ, không bị cắt ở mép dưới
    overflow: 'visible',
  },
  eventsScrollContainer: {
    paddingRight: 16,
    paddingBottom: 14,
    gap: 14,
  },
  eventCard: {
    width: 260,
    borderRadius: CARD_RADIUS,
    backgroundColor: '#FFFFFF',
    ...cardShadow,
  },
  eventImageWrapper: {
    width: '100%',
    height: 128,
    backgroundColor: '#E2E8F0',
    borderTopLeftRadius: CARD_RADIUS,
    borderTopRightRadius: CARD_RADIUS,
    overflow: 'hidden',
    position: 'relative',
  },
  eventImage: {
    width: '100%',
    height: '100%',
  },
  eventCategoryBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  eventCategoryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  eventRegisteredBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  eventRegisteredText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  eventContent: {
    padding: 14,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 20,
  },
  eventMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },
  eventLocation: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },

  /* ===== Thông báo ===== */
  notificationsList: {
    gap: 12,
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: CARD_RADIUS - 2,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    ...cardShadow,
  },
  notificationUnreadCard: {
    backgroundColor: '#F5F9FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  notificationIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxUnread: {
    backgroundColor: '#DBEAFE',
  },
  iconBoxRead: {
    backgroundColor: '#EFF6FF',
  },
  notificationContentCol: {
    flex: 1,
  },
  notificationTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    lineHeight: 19,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
    marginTop: 5,
  },
  notificationBody: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 18,
  },
  notificationTime: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 6,
  },
  bellBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
});
function makeHomeStyles(c: typeof darkColors | typeof lightColors) {
  return StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    flex: { flex: 1 },
    eyebrow: { color: c.link, fontSize: 11, lineHeight: 15, fontWeight: '700' },
    heading: { color: c.text, fontSize: 28, lineHeight: 36, fontWeight: '700' },
    greeting: { color: c.text, fontSize: 22, lineHeight: 29, fontWeight: '700' },
    meta: { color: c.muted, fontSize: 12, lineHeight: 16 },
    iconButton: { width: 44, height: 44, maxWidth: '100%', borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
    lesson: { minHeight: 149, padding: 17, gap: 6, borderRadius: 24, backgroundColor: c.primary, overflow: 'hidden' },
    lessonEyebrow: { color: brandYellow },
    contours: { position: 'absolute', width: 187.937, height: 137.469, right: -7, top: 3 },
    subject: { color: '#FFFFFF', fontSize: 23, lineHeight: 30, fontWeight: '700' },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    lessonMeta: { flexShrink: 1, color: '#F2F7FC', fontSize: 12, lineHeight: 16 },
    lessonLink: { minHeight: 42, alignSelf: 'flex-start', paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#FFFFFF' },
    link: { color: lightColors.link, fontSize: 12, fontWeight: '600' },
    stats: { backgroundColor: c.card, borderWidth: 1, borderRadius: 20, borderColor: c.border, overflow: 'hidden' },
    stat: { minHeight: 88, padding: 12, borderRadius: 0, backgroundColor: c.card, shadowOpacity: 0, elevation: 0 },
    statDivider: { borderRightWidth: 1, borderRightColor: c.border },
    statLabel: { color: c.link, fontSize: 11 },
    statValue: { marginTop: 4, fontSize: 24, lineHeight: 32 },
    shortcut: { borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    shortcutIcon: { width: 26, height: 28, borderRadius: 8, backgroundColor: c.subtle, alignItems: 'center', justifyContent: 'center' },
    shortcutLabel: { color: c.text, marginTop: 0, fontSize: 11, textAlign: 'left', flexShrink: 1 },
  });
}

const darkHome = makeHomeStyles(darkColors);
const lightHome = makeHomeStyles(lightColors);
