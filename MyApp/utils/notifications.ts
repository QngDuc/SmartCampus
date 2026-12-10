import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '@/utils/api-config';
import {
  parseCourseGrades,
  type CourseGrade,
  type GradeTable,
} from '@/utils/academic';
import { showAlert } from '@/utils/feedback';

export type AppNotification = {
  id: string;
  dedupeKey: string;
  type: 'grade' | 'event' | 'system';
  title: string;
  content: string;
  time: string;
  createdAt: string;
  isRead: boolean;
  courseCode?: string;
  semester?: string;
  url?: string;
  authorName?: string;
};

type RawSchoolNotice = {
  id?: string;
  title?: string;
  url?: string;
  publishedAt?: string | null;
  description?: string;
};

type RawAdminAnnouncement = {
  id?: string;
  title?: string;
  content?: string;
  createdAt?: string | null;
  pinned?: boolean;
  authorName?: string;
};

type BackendNotification = {
  id: string;
  dedupeKey: string;
  type: 'grade' | 'event' | 'system';
  title: string;
  content: string;
  courseCode?: string;
  semester?: string;
  url?: string;
  isRead: boolean;
  createdAt: string;
};

const READ_KEYS_PREFIX = 'sc-notif-read-';
const SNAPSHOT_PREFIX = 'sc-grade-snap-';
const LOCAL_NOTIFS_PREFIX = 'sc-notifs-';
const MAX_READ_KEYS = 150;
const MAX_LOCAL_NOTIFS = 30;

function normalizeText(value: string) {
  return value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function hashKey(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

async function readStorage(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorage(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
      return;
    }
    if (value.length > 1950) return;
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Bỏ qua lỗi bộ nhớ cục bộ để không làm gián đoạn ứng dụng
  }
}

export function formatNotificationTime(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Thông báo trường';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Thông báo trường';

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return 'Vừa xong';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(diffMs / 86_400_000);
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

function buildCourseKey(course: CourseGrade) {
  const codeOrName = (course.code || normalizeText(course.subject)).trim().toUpperCase();
  const period = [course.year || '', course.term || ''].join('|');
  return `${codeOrName}|${period || normalizeText(course.semester)}`;
}

function buildScoreSignature(course: CourseGrade) {
  const s = course.scores;
  return [
    course.letter ?? '',
    s.process,
    s.exam1,
    s.exam2,
    s.total1,
    s.total2,
  ].join('|');
}

function hasAnyGrade(course: CourseGrade) {
  const s = course.scores;
  return Boolean(
    course.letter ||
    s.total2 ||
    s.total1 ||
    s.exam2 ||
    s.exam1 ||
    s.process
  );
}

function buildGradeNotification(course: CourseGrade, isUpdate: boolean, nowIso: string): AppNotification {
  const s = course.scores;
  const finalScore = s.total2 || s.total1;
  const parts: string[] = [];

  if (finalScore && course.letter) {
    parts.push(`Điểm tổng kết: ${finalScore} (${course.letter})`);
  } else if (course.letter) {
    parts.push(`Kết quả: Điểm ${course.letter}`);
  } else if (finalScore) {
    parts.push(`Điểm tổng kết: ${finalScore}`);
  }

  if (s.process) parts.push(`ĐBP: ${s.process}`);
  if (s.exam1) parts.push(`Thi 1: ${s.exam1}`);
  if (s.exam2) parts.push(`Thi 2: ${s.exam2}`);
  if (course.semester) parts.push(course.semester);

  const courseKey = buildCourseKey(course);
  const signature = buildScoreSignature(course);
  const dedupeKey = `grade:${courseKey}:${signature}`;

  return {
    id: dedupeKey,
    dedupeKey,
    type: 'grade',
    title: isUpdate
      ? `Điểm ${course.subject} đã được cập nhật`
      : `Điểm học phần ${course.subject}`,
    content: parts.join(' · ') || 'Đã có kết quả học phần trên cổng thông tin trường.',
    time: formatNotificationTime(nowIso),
    createdAt: nowIso,
    isRead: false,
    courseCode: course.code,
    semester: course.semester,
  };
}

function pickInitialCourses(courses: CourseGrade[], limit = 5): CourseGrade[] {
  const graded = courses.filter(hasAnyGrade);
  if (!graded.length) return [];

  const withSortKey = graded.map(course => ({
    course,
    sortKey: (parseInt(course.year, 10) || 0) * 10 + (parseInt(course.term, 10) || 0),
  }));
  const maxSortKey = Math.max(...withSortKey.map(item => item.sortKey));
  const latestSemester = withSortKey
    .filter(item => item.sortKey === maxSortKey)
    .map(item => item.course);

  const pool = latestSemester.length ? latestSemester : graded;
  return pool.slice(-limit).reverse();
}

export async function loadReadKeys(studentId: string): Promise<Set<string>> {
  const raw = await readStorage(`${READ_KEYS_PREFIX}${studentId}`);
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export async function saveReadKeys(studentId: string, keys: Set<string>): Promise<void> {
  const compact = [...keys].slice(-MAX_READ_KEYS);
  await writeStorage(`${READ_KEYS_PREFIX}${studentId}`, JSON.stringify(compact));
}

function isKeyMarkedRead(readKeys: Set<string>, dedupeKey: string) {
  return readKeys.has(hashKey(dedupeKey)) || readKeys.has(dedupeKey);
}

async function loadGradeSnapshot(studentId: string): Promise<Record<string, string> | null> {
  const raw = await readStorage(`${SNAPSHOT_PREFIX}${studentId}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed as Record<string, string> : null;
  } catch {
    return null;
  }
}

async function saveGradeSnapshot(studentId: string, snapshot: Record<string, string>): Promise<void> {
  await writeStorage(`${SNAPSHOT_PREFIX}${studentId}`, JSON.stringify(snapshot));
}

async function loadLocalNotifications(studentId: string): Promise<AppNotification[]> {
  const raw = await readStorage(`${LOCAL_NOTIFS_PREFIX}${studentId}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as AppNotification[] : [];
  } catch {
    return [];
  }
}

async function saveLocalNotifications(studentId: string, items: AppNotification[]): Promise<void> {
  const gradeOnly = items.filter(item => item.type === 'grade').slice(0, MAX_LOCAL_NOTIFS);
  let payload = JSON.stringify(gradeOnly);
  if (Platform.OS !== 'web' && payload.length > 1900) {
    payload = JSON.stringify(gradeOnly.slice(0, 8));
  }
  await writeStorage(`${LOCAL_NOTIFS_PREFIX}${studentId}`, payload);
}

async function fetchBackendNotifications(token: string | null): Promise<AppNotification[] | null> {
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/api/notifications`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = await res.json() as { notifications?: BackendNotification[] };
    if (!Array.isArray(data.notifications)) return null;
    return data.notifications.map(item => ({
      id: item.id,
      dedupeKey: item.dedupeKey,
      type: item.type,
      title: item.title,
      content: item.content,
      time: formatNotificationTime(item.createdAt),
      createdAt: item.createdAt,
      isRead: Boolean(item.isRead),
      courseCode: item.courseCode,
      semester: item.semester,
      url: item.url,
    }));
  } catch {
    return null;
  }
}

async function syncBackendGrades(token: string | null, tables: GradeTable[]): Promise<void> {
  if (!token) return;
  try {
    await fetch(`${API_BASE_URL}/api/notifications/sync-grades`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ tables }),
    });
  } catch {
    // Dự phòng offline hoặc backend phiên bản cũ không chặn app
  }
}

async function fetchSchoolNoticeNotifications(readKeys: Set<string>): Promise<AppNotification[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/notices`);
    if (!res.ok) return [];
    const data = await res.json() as { notices?: RawSchoolNotice[] };
    if (!Array.isArray(data.notices)) return [];

    return data.notices.slice(0, 10).flatMap((notice, index) => {
      const title = String(notice.title ?? '').trim();
      const url = String(notice.url ?? '').trim();
      const rawId = String(notice.id || url || index);
      if (!title) return [];

      const dedupeKey = `notice:${rawId}`;
      const createdAt = notice.publishedAt || '';
      return [{
        id: dedupeKey,
        dedupeKey,
        type: 'event' as const,
        title,
        content: String(notice.description || '').trim() || 'Thông báo mới từ cổng thông tin sinh viên trường.',
        time: formatNotificationTime(createdAt),
        createdAt,
        isRead: isKeyMarkedRead(readKeys, dedupeKey),
        url,
      }];
    });
  } catch {
    return [];
  }
}

async function fetchAdminAnnouncementNotifications(
  token: string | null,
  readKeys: Set<string>,
): Promise<AppNotification[]> {
  if (!token) return [];
  try {
    const res = await fetch(`${API_BASE_URL}/api/notifications/admin-announcements`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const data = await res.json() as { announcements?: RawAdminAnnouncement[] };
    if (!Array.isArray(data.announcements)) return [];

    return data.announcements.flatMap((announcement) => {
      const id = String(announcement.id || '').trim();
      const title = String(announcement.title || '').trim();
      if (!id || !title) return [];
      const dedupeKey = `admin-announcement:${id}`;
      const createdAt = announcement.createdAt || '';
      return [{
        id: dedupeKey,
        dedupeKey,
        type: 'event' as const,
        title,
        content: String(announcement.content || '').trim() || 'Thông báo mới từ nhà trường.',
        time: formatNotificationTime(createdAt),
        createdAt,
        isRead: isKeyMarkedRead(readKeys, dedupeKey),
        authorName: announcement.authorName,
      }];
    });
  } catch {
    return [];
  }
}

export async function syncNotificationsForStudent(params: {
  studentId: string;
  tables: GradeTable[] | null;
  token: string | null;
}): Promise<{ notifications: AppNotification[]; freshGradeAlerts: AppNotification[] }> {
  const { studentId, tables, token } = params;
  if (!studentId) {
    return { notifications: [], freshGradeAlerts: [] };
  }

  const readKeys = await loadReadKeys(studentId);
  const nowIso = new Date().toISOString();

  let localItems = await loadLocalNotifications(studentId);
  let freshGradeAlerts: AppNotification[] = [];

  if (tables) {
    const courses = parseCourseGrades(tables);
    const prevSnapshot = await loadGradeSnapshot(studentId);
    const nextSnapshot: Record<string, string> = {};

    for (const course of courses) {
      const cHash = hashKey(buildCourseKey(course));
      const sHash = hashKey(buildScoreSignature(course));
      nextSnapshot[cHash] = sHash;
    }

    if (!prevSnapshot) {
      const initialCourses = pickInitialCourses(courses, 5);
      const seeded = initialCourses.map(course => {
        const item = buildGradeNotification(course, false, nowIso);
        return {
          ...item,
          isRead: isKeyMarkedRead(readKeys, item.dedupeKey),
        };
      });
      localItems = mergeNotifications(seeded, localItems, readKeys);
      await saveGradeSnapshot(studentId, nextSnapshot);
      await saveLocalNotifications(studentId, localItems);
    } else {
      const changedCourses = courses.filter(course => {
        if (!hasAnyGrade(course)) return false;
        const cHash = hashKey(buildCourseKey(course));
        const sHash = hashKey(buildScoreSignature(course));
        return prevSnapshot[cHash] !== sHash;
      });

      if (changedCourses.length > 0) {
        freshGradeAlerts = changedCourses.map(course => buildGradeNotification(course, true, nowIso));
        localItems = mergeNotifications(freshGradeAlerts, localItems, readKeys);
        await saveGradeSnapshot(studentId, nextSnapshot);
        await saveLocalNotifications(studentId, localItems);
      } else if (Object.keys(nextSnapshot).length !== Object.keys(prevSnapshot).length) {
        await saveGradeSnapshot(studentId, nextSnapshot);
      }
    }

    await syncBackendGrades(token, tables);
  }

  const [backendItems, schoolItems, adminItems] = await Promise.all([
    fetchBackendNotifications(token),
    fetchSchoolNoticeNotifications(readKeys),
    fetchAdminAnnouncementNotifications(token, readKeys),
  ]);

  const combined = mergeNotifications(
    backendItems ?? [],
    mergeNotifications(localItems, mergeNotifications(schoolItems, adminItems, readKeys), readKeys),
    readKeys
  );

  // Đồng bộ lại local cache cho các thông báo điểm thật
  await saveLocalNotifications(studentId, combined);

  // Nếu backend đánh dấu mới cho 1 thông báo nhưng local chưa từng thấy trong lần mở trước
  // (không lọc bỏ freshGradeAlerts đã phát hiện qua snapshot).
  return {
    notifications: combined,
    freshGradeAlerts,
  };
}

function mergeNotifications(
  primary: AppNotification[],
  secondary: AppNotification[],
  readKeys: Set<string>,
): AppNotification[] {
  const byKey = new Map<string, AppNotification>();

  for (const item of [...primary, ...secondary]) {
    const existing = byKey.get(item.dedupeKey);
    const isRead = Boolean(item.isRead || existing?.isRead || isKeyMarkedRead(readKeys, item.dedupeKey));

    if (!existing) {
      byKey.set(item.dedupeKey, {
        ...item,
        time: item.createdAt ? formatNotificationTime(item.createdAt) : item.time,
        isRead,
      });
    } else {
      byKey.set(item.dedupeKey, {
        ...existing,
        id: existing.id.startsWith('grade:') && !item.id.startsWith('grade:') ? item.id : existing.id,
        isRead,
      });
    }
  }

  return [...byKey.values()].sort((a, b) => {
    const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
    const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
    if (aTime !== bTime) return bTime - aTime;
    if (a.type === 'grade' && b.type !== 'grade') return -1;
    if (b.type === 'grade' && a.type !== 'grade') return 1;
    return 0;
  });
}

export async function persistNotificationRead(
  studentId: string,
  item: AppNotification,
  token: string | null,
): Promise<void> {
  const readKeys = await loadReadKeys(studentId);
  readKeys.add(hashKey(item.dedupeKey));
  await saveReadKeys(studentId, readKeys);

  const localItems = await loadLocalNotifications(studentId);
  if (localItems.length > 0) {
    await saveLocalNotifications(
      studentId,
      localItems.map(n =>
        n.id === item.id || n.dedupeKey === item.dedupeKey ? { ...n, isRead: true } : n
      )
    );
  }

  if (token) {
    try {
      await fetch(`${API_BASE_URL}/api/notifications/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: item.id,
          dedupeKey: item.dedupeKey,
          type: item.type,
          title: item.title,
          content: item.content,
          courseCode: item.courseCode,
          semester: item.semester,
          url: item.url,
        }),
      });
    } catch {
      // Đã lưu cục bộ nên không chặn thao tác người dùng
    }
  }
}

export async function persistAllNotificationsRead(
  studentId: string,
  items: AppNotification[],
  token: string | null,
): Promise<void> {
  const readKeys = await loadReadKeys(studentId);
  for (const item of items) {
    readKeys.add(hashKey(item.dedupeKey));
  }
  await saveReadKeys(studentId, readKeys);

  const localItems = await loadLocalNotifications(studentId);
  if (localItems.length > 0) {
    await saveLocalNotifications(
      studentId,
      localItems.map(item => ({ ...item, isRead: true }))
    );
  }

  if (token) {
    try {
      await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: items.map(item => ({
            dedupeKey: item.dedupeKey,
            type: item.type,
            title: item.title,
            content: item.content,
            courseCode: item.courseCode,
            semester: item.semester,
            url: item.url,
          })),
        }),
      });
    } catch {
      // Đã lưu cục bộ nên không chặn thao tác người dùng
    }
  }
}

export function notifyUserOfNewGrades(alerts: AppNotification[]): void {
  if (alerts.length === 0) return;

  const summary = alerts.length === 1
    ? `${alerts[0].title}\n${alerts[0].content}`
    : `Có ${alerts.length} học phần vừa có điểm mới:\n${alerts
        .slice(0, 4)
        .map(item => `• ${item.title.replace(/^Điểm /, '')}: ${item.content}`)
        .join('\n')}`;

  showAlert('Thông báo điểm mới', summary);

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'Notification' in window &&
    window.Notification.permission === 'granted'
  ) {
    try {
      new window.Notification('Smart Campus - Có điểm mới!', { body: summary });
    } catch {
      // Trình duyệt có thể chặn Notification constructor trên một số ngữ cảnh
    }
  }
}
