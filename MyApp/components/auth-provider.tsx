import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { showAlert } from '@/utils/feedback';
import {
  getCurrentUser,
  getStoredToken,
  isAccountDisabled,
  removeStoredToken,
  storeToken,
  updateCurrentUser,
  type AuthUser,
  type AuthSession,
} from '@/utils/auth';
import {
  summarizeSync,
  synchronizeAcademics,
  type AcademicSyncResult,
  type AcademicSyncSummary,
  type GradesData,
  type TimetableData,
} from '@/utils/academic';
import {
  notifyUserOfNewGrades,
  persistAllNotificationsRead,
  persistNotificationRead,
  syncNotificationsForStudent,
  type AppNotification,
} from '@/utils/notifications';

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  timetable: TimetableData | null;
  grades: GradesData | null;
  isSyncing: boolean;
  syncSummary: AcademicSyncSummary | null;
  syncErrors: { timetable: string | null; grades: string | null };
  notifications: AppNotification[];
  unreadNotificationCount: number;
  signIn: (session: AuthSession) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (profile: Pick<AuthUser, 'name' | 'email' | 'className' | 'cohort' | 'major' | 'faculty' | 'avatar'>) => Promise<AuthUser>;
  refreshAcademics: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const AUTO_GRADE_CHECK_MIN_MS = 60_000;
const AUTO_GRADE_POLL_MS = 5 * 60_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timetable, setTimetable] = useState<TimetableData | null>(null);
  const [grades, setGrades] = useState<GradesData | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState<AcademicSyncSummary | null>(null);
  const [syncErrors, setSyncErrors] = useState({ timetable: null as string | null, grades: null as string | null });
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const sessionVersion = useRef(0);
  const lastSyncAt = useRef(0);
  const userRef = useRef<AuthUser | null>(null);
  const notificationsRef = useRef<AppNotification[]>([]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const applyAcademicResult = useCallback((result: AcademicSyncResult) => {
    setTimetable(prev => result.timetable ?? prev);
    setGrades(prev => result.grades ?? prev);
    setSyncErrors({ timetable: result.timetableError, grades: result.gradesError });
    setSyncSummary(summarizeSync(result));
  }, []);

  const syncAcademicsAndNotifications = useCallback(async (
    studentId: string,
    version: number,
    tokenOverride?: string | null,
  ) => {
    lastSyncAt.current = Date.now();
    const token = tokenOverride !== undefined ? tokenOverride : await getStoredToken();
    const academicResult = await synchronizeAcademics(studentId, token);
    if (version !== sessionVersion.current) return;

    applyAcademicResult(academicResult);

    const notifResult = await syncNotificationsForStudent({
      studentId,
      tables: academicResult.grades?.tables ?? null,
      token,
    });
    if (version !== sessionVersion.current) return;

    setNotifications(notifResult.notifications);
    if (notifResult.freshGradeAlerts.length > 0) {
      notifyUserOfNewGrades(notifResult.freshGradeAlerts);
    }
  }, [applyAcademicResult]);

  // Khôi phục phiên khi mở lại app
  useEffect(() => {
    let active = true;
    const version = sessionVersion.current;
    const isCurrent = () => active && version === sessionVersion.current;

    async function restoreSession() {
      try {
        const token = await getStoredToken();
        if (token) {
          const response = await getCurrentUser(token);
          if (isCurrent()) {
            setUser(response.user);
            setIsLoading(false);
            setIsSyncing(true);
          }
          await syncAcademicsAndNotifications(response.user.studentId, version, token);
        }
      } catch (error) {
        if (isCurrent() && isAccountDisabled(error)) {
          // Tài khoản đã bị khóa/xóa trong lúc app đóng
          await removeStoredToken();
          if (isCurrent()) {
            setUser(null);
            setTimetable(null);
            setGrades(null);
            setNotifications([]);
          }
          showAlert('Tài khoản không khả dụng', error.message);
        }
        // Lỗi khác (mất mạng...): giữ token để không đăng xuất oan.
      } finally {
        if (isCurrent()) {
          setIsLoading(false);
          setIsSyncing(false);
        }
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [syncAcademicsAndNotifications]);

  // Khi đang đăng nhập: kiểm tra định kỳ tài khoản và đồng bộ điểm mới từ web trường
  useEffect(() => {
    if (!user) return;
    let stopped = false;

    async function checkAccount() {
      try {
        const token = await getStoredToken();
        if (!token) return;
        await getCurrentUser(token);
      } catch (error) {
        if (!stopped && isAccountDisabled(error)) {
          stopped = true;
          await signOut();
          showAlert('Tài khoản không khả dụng', error.message);
          router.replace('/');
        }
      }
    }

    async function checkNewGrades() {
      const currentUser = userRef.current;
      if (!currentUser || stopped) return;
      if (Date.now() - lastSyncAt.current < AUTO_GRADE_CHECK_MIN_MS) return;

      const version = sessionVersion.current;
      try {
        await syncAcademicsAndNotifications(currentUser.studentId, version);
      } catch {
        // Bỏ qua lỗi nền để không làm gián đoạn trải nghiệm
      }
    }

    const accountTimer = setInterval(checkAccount, 30000);
    const gradeTimer = setInterval(checkNewGrades, AUTO_GRADE_POLL_MS);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void checkAccount();
        void checkNewGrades();
      }
    });

    return () => {
      stopped = true;
      clearInterval(accountTimer);
      clearInterval(gradeTimer);
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, syncAcademicsAndNotifications]);

  async function signIn(session: AuthSession) {
    await storeToken(session.token);
    const version = ++sessionVersion.current;
    setUser(session.user);
    setIsLoading(false);
    setIsSyncing(true);
    setTimetable(null);
    setGrades(null);
    setSyncSummary(null);
    setSyncErrors({ timetable: null, grades: null });
    setNotifications([]);

    void syncAcademicsAndNotifications(session.user.studentId, version, session.token)
      .catch(() => {
        if (version !== sessionVersion.current) return;
        const message = 'Không thể đồng bộ dữ liệu học tập lúc này.';
        setSyncErrors({ timetable: message, grades: message });
      })
      .finally(() => {
        if (version === sessionVersion.current) setIsSyncing(false);
      });
  }

  async function signOut() {
    await removeStoredToken();
    sessionVersion.current++;
    setUser(null);
    setIsSyncing(false);
    setTimetable(null);
    setGrades(null);
    setSyncSummary(null);
    setSyncErrors({ timetable: null, grades: null });
    setNotifications([]);
  }

  const refreshAcademics = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    const version = sessionVersion.current;
    setIsSyncing(true);
    try {
      await syncAcademicsAndNotifications(currentUser.studentId, version);
    } finally {
      if (version === sessionVersion.current) setIsSyncing(false);
    }
  }, [syncAcademicsAndNotifications]);

  const markNotificationRead = useCallback(async (id: string) => {
    const target = notificationsRef.current.find(item => item.id === id || item.dedupeKey === id);
    if (!target || target.isRead) return;

    setNotifications(prev =>
      prev.map(item =>
        item.id === target.id || item.dedupeKey === target.dedupeKey
          ? { ...item, isRead: true }
          : item
      )
    );

    const currentUser = userRef.current;
    if (!currentUser) return;
    const token = await getStoredToken();
    await persistNotificationRead(currentUser.studentId, target, token);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const currentItems = notificationsRef.current;
    const unreadItems = currentItems.filter(item => !item.isRead);
    if (unreadItems.length === 0) return;

    setNotifications(prev => prev.map(item => ({ ...item, isRead: true })));

    const currentUser = userRef.current;
    if (!currentUser) return;
    const token = await getStoredToken();
    await persistAllNotificationsRead(currentUser.studentId, unreadItems, token);
  }, []);

  async function updateProfile(
    profile: Pick<AuthUser, 'name' | 'email' | 'className' | 'cohort' | 'major' | 'faculty' | 'avatar'>,
  ) {
    const token = await getStoredToken();
    if (!token) throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    const response = await updateCurrentUser(token, profile);
    setUser(response.user);
    return response.user;
  }

  const unreadNotificationCount = useMemo(
    () => notifications.filter(item => !item.isRead).length,
    [notifications],
  );

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      timetable,
      grades,
      isSyncing,
      syncSummary,
      syncErrors,
      notifications,
      unreadNotificationCount,
      signIn,
      signOut,
      updateProfile,
      refreshAcademics,
      markNotificationRead,
      markAllNotificationsRead,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth phải được dùng bên trong AuthProvider.');
  return context;
}
