import { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { auth, isFirebaseConfigured } from './firebase';
import {
  canManageGuardianNotifications,
  getQuickNoteLabel,
  getStatusMeta,
} from './constants/tracking';
import {
  subscribeClasses,
  subscribeDailyRecords,
  subscribeNewDailyRecords,
  subscribePendingReferrals,
  subscribeStudents,
  subscribeTeachers,
} from './services/dataService';
import {
  initAudioContextOnFirstInteraction,
  playGentleAlertChime,
  showBrowserNotification,
  updateAppBadgeAndTitle,
} from './services/notifications';
import { AppShell } from './components/layout/AppShell';
import { LoginScreen } from './components/auth/LoginScreen';
import { TeacherQuickView } from './components/teacher/TeacherQuickView';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ImportExportModal } from './components/admin/ImportExportModal';
import { AddStudentModal } from './components/admin/AddStudentModal';

function TrackerWorkspace() {
  const { user, loading } = useAuth();
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [records, setRecords] = useState([]);
  const [activeTab, setActiveTab] = useState('teacher');
  const [importOpen, setImportOpen] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [importToast, setImportToast] = useState('');
  const [referralToast, setReferralToast] = useState(null);

  // عزل السجلات للمعلمين العاديين فقط، بينما يرى الوكيل والإدارة والموجه كافة السجلات
  const canManageNotifications = canManageGuardianNotifications(user);
  const visibleRecords = useMemo(() => {
    if (!user) return [];
    if (user.role === 'teacher' && !canManageNotifications) {
      return records.filter(
        (r) => r.teacherId === user.uid || r.teacherName === user.name
      );
    }
    return records;
  }, [records, user, canManageNotifications]);

  useEffect(() => {
    if (!user) return;
    if (canManageGuardianNotifications(user)) {
      setActiveTab('admin');
    } else {
      setActiveTab('teacher');
    }
  }, [user]);

  const firebaseUid = user?.firebaseUid || auth?.currentUser?.uid || '';

  useEffect(() => {
    if (loading || !user) return undefined;
    // في وضع Firebase، لا نجلب البيانات إلا بعد اكتمال المصادقة (سواء Email/Password أو Anonymous)
    if (isFirebaseConfigured && !auth?.currentUser) return undefined;

    const unsubClasses = subscribeClasses(setClasses);
    const unsubStudents = subscribeStudents(setStudents);
    const unsubTeachers = subscribeTeachers(setTeachers);
    const unsubRecords = subscribeDailyRecords(setRecords);
    return () => {
      unsubClasses();
      unsubStudents();
      unsubTeachers();
      unsubRecords();
    };
  }, [loading, user, firebaseUid]);

  useEffect(() => {
    initAudioContextOnFirstInteraction();
  }, []);

  // مستمع لحظي للإحالات المعلقة (لتحديث شارة الأيقونة وعنوان النافذة) + مستمع السجلات الجديدة (لإشعارات سطح المكتب والصوت)
  useEffect(() => {
    setReferralToast(null);

    if (loading || !user || !canManageNotifications) return undefined;
    if (isFirebaseConfigured && !auth?.currentUser) return undefined;

    const unsubPending = subscribePendingReferrals((pendingList) => {
      updateAppBadgeAndTitle(pendingList.length);
    });

    const unsubNewRecords = subscribeNewDailyRecords((latest) => {
      const noteLabels = (latest.quickNotes || []).map(getQuickNoteLabel);
      const noteText =
        noteLabels.join('، ') || getStatusMeta(latest.status).label;

      playGentleAlertChime();
      setReferralToast({
        id: latest.id,
        studentName: latest.studentName,
        teacherName: latest.teacherName,
        noteText,
        className: latest.className,
      });

      showBrowserNotification({
        title: `رصد جديد - ${noteText}`,
        body: `الطالب: ${latest.studentName || '—'} (${latest.className || '—'}) | المعلم: ${latest.teacherName || '—'}`,
        tag: `record_${latest.id}`,
      });
    });

    return () => {
      unsubPending();
      unsubNewRecords();
      updateAppBadgeAndTitle(0);
    };
  }, [loading, user, firebaseUid, canManageNotifications]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center text-[#15445a] font-bold">
        جاري تحميل نظام المتابعة اليومية...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const effectiveTab = canManageNotifications ? activeTab : 'teacher';

  return (
    <AppShell
      activeTab={effectiveTab}
      onTabChange={setActiveTab}
      onOpenImport={() => setImportOpen(true)}
      onOpenAddStudent={() => setAddStudentOpen(true)}
    >
      {referralToast && (
        <div
          dir="rtl"
          className="no-print mb-4 px-4 py-3 rounded-2xl bg-amber-50 border-2 border-[#c1b48a] text-[#15445a] text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 shadow-sm"
        >
          <div>
            <span className="font-extrabold text-amber-800 ml-1.5">
              إشعار محال جديد:
            </span>
            <span>
              الطالب <strong>{referralToast.studentName}</strong>
              {referralToast.className ? ` (${referralToast.className})` : ''} —{' '}
              {referralToast.noteText} • بواسطة المعلم:{' '}
              <strong>{referralToast.teacherName || '—'}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReferralToast(null)}
            className="px-2.5 py-1 rounded-lg bg-white border border-[#c1b48a]/60 text-xs font-bold hover:bg-[#FAF8F3]"
          >
            إغلاق
          </button>
        </div>
      )}

      {importToast && (
        <div
          dir="rtl"
          className="no-print mb-4 px-4 py-3 rounded-2xl bg-[#07a869]/12 border border-[#07a869]/35 text-[#07a869] text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2"
        >
          <span>✓ {importToast}</span>
          <button
            type="button"
            onClick={() => setImportToast('')}
            className="text-xs underline opacity-75 hover:opacity-100"
          >
            إغلاق
          </button>
        </div>
      )}

      {effectiveTab === 'admin' ? (
        <AdminDashboard
          key={user.uid}
          classes={classes}
          students={students}
          records={visibleRecords}
          onOpenImport={() => setImportOpen(true)}
          onOpenAddStudent={() => setAddStudentOpen(true)}
        />
      ) : (
        <TeacherQuickView
          key={user.uid}
          classes={classes}
          students={students}
          teachers={teachers}
          records={visibleRecords}
          onOpenAddStudent={() => setAddStudentOpen(true)}
        />
      )}

      <ImportExportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImportSuccess={(msg) => {
          setImportToast(msg);
          setTimeout(() => setImportToast(''), 6000);
        }}
      />

      <AddStudentModal
        isOpen={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        classes={classes}
        students={students}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TrackerWorkspace />
    </AuthProvider>
  );
}
