import { useAdaptiveStyles, useAppTheme } from '@/components/theme-provider';
import { useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ScreenHeading, Screen } from '@/components/campus-ui';
import { darkText } from '@/constants/dark-ui';
import { useAuth } from '@/components/auth-provider';
import type { AppNotification } from '@/utils/notifications';

export default function NotificationsScreen() {
  const styles = useAdaptiveStyles(baseStyles);
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    refreshAcademics,
    isSyncing,
  } = useAuth();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AppNotification | null>(null);
  const { isDark, fontsReady, colors } = useAppTheme();

  function handlePressNotification(item: AppNotification) {
    if (item.dedupeKey.startsWith('admin-announcement:')) {
      setSelectedAnnouncement(item);
      return;
    }
    if (!item.isRead) {
      void markNotificationRead(item.id);
    }
  }

  function markAnnouncementRead() {
    if (!selectedAnnouncement || selectedAnnouncement.isRead) return;
    void markNotificationRead(selectedAnnouncement.id);
    setSelectedAnnouncement({ ...selectedAnnouncement, isRead: true });
  }

  function handleOpenTarget(item: AppNotification) {
    if (!item.isRead) {
      void markNotificationRead(item.id);
    }
    if (item.type === 'grade') {
      router.push('/(tabs)/grades');
    } else if (item.url) {
      void Linking.openURL(item.url);
    }
  }

  const notificationItems = Array.isArray(notifications) ? notifications : [];
  const visibleItems = onlyUnread ? notificationItems.filter(item => !item.isRead) : notificationItems;

  return (
    <Screen back>
      <ScreenHeading category="TIN TỪ NHÀ TRƯỜNG" title="Thông báo" />
      <View style={styles.filters}>
        {[false, true].map((unread) => <Pressable key={String(unread)} accessibilityRole="button" accessibilityState={{ selected: onlyUnread === unread }} onPress={() => setOnlyUnread(unread)} style={[styles.filter, { borderColor: colors.border, backgroundColor: colors.card }, onlyUnread === unread && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
          <Text style={[styles.filterLabel, { color: !isDark && onlyUnread === unread ? colors.card : colors.text }, fontsReady && darkText('600')]}>{unread ? 'Chưa đọc' : 'Tất cả'}</Text>
        </Pressable>)}
      </View>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.subTitle}>{unreadNotificationCount} thông báo chưa đọc</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Làm mới thông báo"
            onPress={() => void refreshAcademics()}
            disabled={isSyncing}
            style={styles.markAllBtn}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color={colors.link} />
            ) : (
              <Text style={styles.markAllText}>Làm mới</Text>
            )}
          </Pressable>
          {unreadNotificationCount > 0 && (
            <Pressable accessibilityRole="button" onPress={() => void markAllNotificationsRead()} style={styles.markAllBtn}>
              <Text style={styles.markAllText}>Đánh dấu đã đọc</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.list}>
        {visibleItems.length === 0 && (
          <Text style={styles.subTitle}>
            {isSyncing ? 'Đang tải thông báo...' : 'Không có thông báo trong mục này.'}
          </Text>
        )}
        {visibleItems.map(item => {
          const isUnread = !item.isRead;
          const isAdminAnnouncement = item.dedupeKey.startsWith('admin-announcement:');
          const iconName = item.type === 'grade'
            ? 'school-outline'
            : item.type === 'event'
              ? 'megaphone-outline'
              : 'notifications-outline';

          return (
            <View
              key={item.id}
              style={[
                styles.notificationCard,
                isUnread ? styles.notificationUnread : styles.notificationRead,
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isAdminAnnouncement ? `Xem chi tiết: ${item.title}` : `Thông báo: ${item.title}`}
                onPress={() => handlePressNotification(item)}
                style={styles.notificationMain}
              >
                <View style={[styles.iconBox, isUnread ? styles.iconBoxUnread : styles.iconBoxRead]}>
                  <Ionicons name={iconName} size={17} color={colors.link} />
                </View>

                <View style={styles.contentCol}>
                <View style={styles.titleRow}>
                  <Text style={styles.itemTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  {isUnread && <View style={styles.unreadDot} />}
                </View>

                <Text style={styles.itemContent} numberOfLines={4}>
                  {item.content}
                </Text>
              </View>
              </Pressable>
              <View style={styles.footerRow}>
                <Text style={styles.itemTime}>{item.time}</Text>
                {isAdminAnnouncement ? (
                  <Pressable accessibilityRole="button" onPress={() => setSelectedAnnouncement(item)} hitSlop={6}>
                    <Text style={styles.actionLink}>Xem chi tiết →</Text>
                  </Pressable>
                ) : (item.type === 'grade' || Boolean(item.url)) && (
                  <Pressable accessibilityRole="button" onPress={() => handleOpenTarget(item)} hitSlop={6}>
                    <Text style={styles.actionLink}>
                      {item.type === 'grade' ? 'Xem bảng điểm →' : 'Xem chi tiết →'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <Modal
        visible={Boolean(selectedAnnouncement)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedAnnouncement(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{selectedAnnouncement?.title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng chi tiết" onPress={() => setSelectedAnnouncement(null)} style={styles.modalClose}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>
            <Text style={[styles.modalMeta, { color: colors.muted }]}>
              {selectedAnnouncement?.authorName ? `${selectedAnnouncement.authorName} · ` : ''}{selectedAnnouncement?.time}
            </Text>
            <ScrollView style={styles.modalBody}>
              <Text style={[styles.modalContent, { color: colors.text }]}>{selectedAnnouncement?.content}</Text>
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" onPress={() => setSelectedAnnouncement(null)} style={[styles.modalButton, { borderColor: colors.border }]}>
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Đóng</Text>
              </Pressable>
              {selectedAnnouncement && !selectedAnnouncement.isRead && (
                <Pressable accessibilityRole="button" onPress={markAnnouncementRead} style={[styles.modalButton, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                  <Text style={[styles.modalButtonText, { color: '#FFFFFF' }]}>Đánh dấu đã đọc</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const baseStyles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8 },
  filter: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1 },
  filterLabel: { fontSize: 13, fontWeight: '600' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subTitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  markAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  markAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },
  list: {
    gap: 10,
    marginTop: 8,
  },
  notificationCard: {
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  notificationMain: { flexDirection: 'row', gap: 12 },
  notificationUnread: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  notificationRead: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxUnread: {
    backgroundColor: '#DBEAFE',
  },
  iconBoxRead: {
    backgroundColor: '#EFF6FF',
  },
  contentCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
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
  itemContent: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 520, maxHeight: '82%', alignSelf: 'center', borderRadius: 20, borderWidth: 1, padding: 18 },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  modalTitle: { flex: 1, fontSize: 18, fontWeight: '700', lineHeight: 24 },
  modalClose: { padding: 2 },
  modalMeta: { fontSize: 12, marginTop: 8 },
  modalBody: { marginTop: 16, flexShrink: 1 },
  modalContent: { fontSize: 14, lineHeight: 22 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 16 },
  modalButton: { minHeight: 40, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  modalButtonText: { fontSize: 13, fontWeight: '700' },
  itemTime: {
    fontSize: 12,
    color: '#94A3B8',
  },
  actionLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
});
