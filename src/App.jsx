import { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { auth, isFirebaseConfigured } from './firebase';
import { canManageGuardianNotifications } from './constants/tracking';
import {
  subscribeClasses,
  subscribeDailyRecords,
  subscribeStudents,
  subscribeTeachers,
} from './services/dataService';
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
