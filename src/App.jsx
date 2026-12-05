import { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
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

  // عزل السجلات للمعلم بحيث لا يرى إلا ما سجّله هو فقط
  const visibleRecords = useMemo(() => {
    if (!user || user.role !== 'teacher') return records;
    return records.filter(
      (r) => r.teacherId === user.uid || r.teacherName === user.name
    );
  }, [records, user]);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'admin' || user.role === 'school_admin') {
      setActiveTab('admin');
    } else {
      setActiveTab('teacher');
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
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
  }, [user]);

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

  const canAccessAdmin =
    user.role === 'admin' || user.role === 'school_admin';
  const effectiveTab = canAccessAdmin ? activeTab : 'teacher';

  return (
    <AppShell
      activeTab={effectiveTab}
      onTabChange={setActiveTab}
      onOpenImport={() => setImportOpen(true)}
      onOpenAddStudent={() => setAddStudentOpen(true)}
    >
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
