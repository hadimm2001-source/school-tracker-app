import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCheck,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  MessageCircle,
  Plus,
  Printer,
  Save,
  Search,
  Send,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_TEACHERS,
  PERIOD_OPTIONS,
  QUICK_NOTE_OPTIONS,
  STATUS_OPTIONS,
  SUBJECT_OPTIONS,
  canManageGuardianNotifications,
  getArabicDayName,
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
  getTodayISO,
  matchSubjectOption,
} from '../../constants/tracking';
import {
  deleteDailyRecord,
  deleteStudent,
  saveDailyRecord,
  saveDailyRecordsBatch,
} from '../../services/dataService';
import { buildWhatsAppLink } from '../../services/whatsapp';
import { exportNotesLogToExcel } from '../../services/excelExport';
import { BentoCard } from '../layout/BentoCard';
import { PrintableReportA4 } from '../reports/PrintableReportA4';

function formatNotesCountLabel(count) {
  if (count === 0) return '0 ملاحظات';
  if (count === 1) return '1 ملاحظة';
  if (count === 2) return 'ملاحظتان';
  if (count <= 10) return `${count} ملاحظات`;
  return `${count} ملاحظة`;
}

function formatSelectedCountLabel(count) {
  if (count === 0) return 'تم تحديد 0 طلاب';
  if (count === 1) return 'تم تحديد طالب واحد';
  if (count === 2) return 'تم تحديد طالبين';
  if (count <= 10) return `تم تحديد ${count} طلاب`;
  return `تم تحديد ${count} طالباً`;
}

export function TeacherQuickView({
  classes,
  students,
  teachers = [],
  records,
  onOpenAddStudent,
}) {
  const { user } = useAuth();
  const isSystemAdmin = user?.role === 'admin';
  const canSendWhatsApp = canManageGuardianNotifications(user);
  const isTeacherUser = user?.role === 'teacher' && !canSendWhatsApp;
  const [selectedSubject, setSelectedSubject] = useState(() =>
    user?.role === 'teacher'
      ? matchSubjectOption(user.subject)
      : SUBJECT_OPTIONS[0]
  );
  const [selectedClassId, setSelectedClassId] = useState('all');
  const [selectedPeriod, setSelectedPeriod] = useState(1);
  const [selectedDate, setSelectedDate] = useState(getTodayISO);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [batchStatus, setBatchStatus] = useState('present');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState(() =>
    user?.role === 'teacher' ? user.uid : ''
  );
  const [selectedNoteType, setSelectedNoteType] = useState(
    QUICK_NOTE_OPTIONS[0].id
  );
  const [noteDetails, setNoteDetails] = useState('');
  const [saving, setSaving] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [logSearch, setLogSearch] = useState('');

  const effectiveClassId =
    selectedClassId === 'all'
      ? 'all'
      : classes.find((c) => c.id === selectedClassId)?.id || 'all';

  const currentClass =
    effectiveClassId === 'all'
      ? null
      : classes.find((c) => c.id === effectiveClassId) || null;

  // دمج قائمة المعلمين الـ 18 الافتراضية مع أي معلمين مضافين في القاعدة
  const teacherOptions = useMemo(() => {
    const map = new Map();
    DEFAULT_TEACHERS.forEach((t) => map.set(t.uid, t));
    teachers.forEach((t) => {
      if (t.role === 'teacher') {
        map.set(t.uid, t);
      }
    });
    const list = Array.from(map.values());
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q)
    );
  }, [teachers, teacherSearch]);

  const selectedTeacher = useMemo(() => {
    return (
      teacherOptions.find((t) => t.uid === selectedTeacherId) ||
      DEFAULT_TEACHERS.find((t) => t.uid === selectedTeacherId) ||
      null
    );
  }, [teacherOptions, selectedTeacherId]);

  // ترتيب الطلاب أبجدياً وتصفيتهم بالفصل والبحث
  const studentsInScope = useMemo(() => {
    const base =
      effectiveClassId === 'all'
        ? students
        : students.filter((s) => s.classId === effectiveClassId);
    return [...base].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'ar')
    );
  }, [students, effectiveClassId]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return studentsInScope;
    return studentsInScope.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        String(s.studentNumber || '').toLowerCase().includes(q)
    );
  }, [studentsInScope, searchTerm]);

  const selectedStudents = useMemo(() => {
    const idSet = new Set(selectedStudentIds);
    return students.filter((s) => idSet.has(s.id));
  }, [students, selectedStudentIds]);

  const selectedStudent =
    selectedStudents.length === 1 ? selectedStudents[0] : null;
  const isMultiSelect = selectedStudents.length > 1;
  const hasSelection = selectedStudents.length > 0;

  // عدد الملاحظات المسجلة لكل طالب
  const notesCountByStudentId = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      const hasNote =
        (r.quickNotes && r.quickNotes.length > 0) ||
        Boolean(r.customNote && r.customNote.trim());
      if (hasNote) {
        map.set(r.studentId, (map.get(r.studentId) || 0) + 1);
      }
    });
    return map;
  }, [records]);

  // خريطة سجلات الحصة والتاريخ المختارين حالياً
  const recordByStudentId = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      if (
        r.date === selectedDate &&
        Number(r.period) === Number(selectedPeriod)
      ) {
        map.set(r.studentId, r);
      }
    });
    return map;
  }, [records, selectedDate, selectedPeriod]);

  const counts = useMemo(() => {
    const summary = { present: 0, absent: 0, late: 0, escaped: 0, total: 0 };
    studentsInScope.forEach((stu) => {
      const rec = recordByStudentId.get(stu.id);
      if (rec?.status && summary[rec.status] !== undefined) {
        summary[rec.status] += 1;
        summary.total += 1;
      }
    });
    return summary;
  }, [studentsInScope, recordByStudentId]);

  // سجل الملاحظات (قسم ٤)
  const allNotesRecords = useMemo(() => {
    return records.filter(
      (r) =>
        (r.quickNotes && r.quickNotes.length > 0) ||
        Boolean(r.customNote && r.customNote.trim()) ||
        r.status !== 'present'
    );
  }, [records]);

  const displayedNotesRecords = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return allNotesRecords.filter((r) => {
      if (!q) return true;
      return (
        (r.studentName || '').toLowerCase().includes(q) ||
        (r.teacherName || '').toLowerCase().includes(q) ||
        (r.className || '').toLowerCase().includes(q) ||
        (r.customNote || '').toLowerCase().includes(q)
      );
    });
  }, [allNotesRecords, logSearch]);

  const buildBasePayload = (student, existing) => {
    const activeTeacherName =
      selectedTeacher?.name || existing?.teacherName || user?.name || 'المعلم';
    const activeSubject =
      selectedSubject || selectedTeacher?.subject || existing?.subject || 'عام';
    const activeTeacherId =
      selectedTeacher?.uid || existing?.teacherId || user?.uid || 'unknown';

    return {
      id: `${selectedDate}_${selectedPeriod}_${student.id}`,
      date: selectedDate,
      period: Number(selectedPeriod),
      classId: student.classId || (effectiveClassId !== 'all' ? effectiveClassId : ''),
      className: student.className || currentClass?.name || '',
      studentId: student.id,
      studentNumber: student.studentNumber || '',
      studentName: student.name,
      guardianPhone: student.guardianPhone || '',
      teacherId: activeTeacherId,
      teacherName: activeTeacherName,
      subject: activeSubject,
      status: existing?.status || 'present',
      quickNotes: existing?.quickNotes || [],
      customNote: existing?.customNote || '',
      whatsappSent: Boolean(existing?.whatsappSent),
    };
  };

  const handleSaveStatus = async (student, statusId) => {
    const existing = recordByStudentId.get(student.id);
    const payload = buildBasePayload(student, existing);
    payload.status = statusId;
    await saveDailyRecord(payload);
  };

  const handleMarkAllPresent = async () => {
    if (!studentsInScope.length) return;
    setBulkSaving(true);
    try {
      await Promise.all(
        studentsInScope.map((stu) => {
          const existing = recordByStudentId.get(stu.id);
          if (existing) return Promise.resolve();
          const payload = buildBasePayload(stu, null);
          payload.status = 'present';
          return saveDailyRecord(payload);
        })
      );
    } finally {
      setBulkSaving(false);
    }
  };

  const toggleStudentSelection = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
    setFeedbackMsg('');
  };

  const handleSelectAllVisible = () => {
    const visibleIds = filteredStudents.map((s) => s.id);
    setSelectedStudentIds(visibleIds);
    setFeedbackMsg('');
  };

  const handleClearSelection = () => {
    setSelectedStudentIds([]);
    setFeedbackMsg('');
  };

  const handleSaveObservation = async (sendToVicePrincipal = false) => {
    if (!hasSelection) return;
    setFeedbackMsg('');
    if (!isTeacherUser && !selectedTeacherId) {
      setFeedbackMsg('يرجى اختيار اسم المعلم أولاً.');
      return;
    }

    setSaving(true);
    try {
      if (selectedStudents.length === 1) {
        const target = selectedStudents[0];
        const existing = recordByStudentId.get(target.id);
        const payload = buildBasePayload(target, existing);
        const existingNotes = Array.isArray(payload.quickNotes)
          ? payload.quickNotes
          : [];
        payload.quickNotes = existingNotes.includes(selectedNoteType)
          ? existingNotes
          : [...existingNotes, selectedNoteType];
        payload.customNote = noteDetails.trim();
        payload.teacherId = selectedTeacher?.uid || payload.teacherId;
        payload.teacherName = selectedTeacher?.name || payload.teacherName;
        payload.subject =
          selectedSubject || selectedTeacher?.subject || payload.subject;
        if (sendToVicePrincipal) {
          payload.sentToVicePrincipal = true;
          payload.vpStatus = 'pending';
        }

        await saveDailyRecord(payload);
        setFeedbackMsg(
          sendToVicePrincipal
            ? 'تم حفظ الملاحظة وإرسالها لوكيل المدرسة بنجاح.'
            : 'تم حفظ الملاحظة بنجاح.'
        );
        setNoteDetails('');
      } else {
        const payloads = selectedStudents.map((stu) => {
          const existing = recordByStudentId.get(stu.id);
          const payload = buildBasePayload(stu, existing);
          const existingNotes = Array.isArray(payload.quickNotes)
            ? payload.quickNotes
            : [];
          payload.status = batchStatus;
          payload.quickNotes = existingNotes.includes(selectedNoteType)
            ? existingNotes
            : [...existingNotes, selectedNoteType];
          payload.customNote = noteDetails.trim();
          payload.teacherId = selectedTeacher?.uid || payload.teacherId;
          payload.teacherName = selectedTeacher?.name || payload.teacherName;
          payload.subject =
            selectedSubject || selectedTeacher?.subject || payload.subject;
          if (sendToVicePrincipal) {
            payload.sentToVicePrincipal = true;
            payload.vpStatus = 'pending';
          }
          return payload;
        });

        await saveDailyRecordsBatch(payloads);
        setFeedbackMsg(
          sendToVicePrincipal
            ? `تم حفظ الملاحظة وإرسالها لوكيل المدرسة لـ ${selectedStudents.length} طلاب بنجاح.`
            : `تم حفظ الملاحظة لـ ${selectedStudents.length} طلاب بنجاح.`
        );
        setNoteDetails('');
        setSelectedStudentIds([]);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNoteRecord = async (recordId) => {
    const confirmed = window.confirm('هل أنت متأكد من حذف هذه الملاحظة؟');
    if (!confirmed) return;
    await deleteDailyRecord(recordId);
  };

  const handleDeleteStudent = async (e, student) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الطالب ${student.name} (${student.className || 'بدون فصل'}) بسبب النقل من المدرسة؟`
    );
    if (!confirmed) return;
    await deleteStudent(student.id);
    setSelectedStudentIds((prev) => prev.filter((id) => id !== student.id));
  };

  const handleSendWhatsAppFromLog = async (rec) => {
    if (!canSendWhatsApp) return;
    const waUrl = buildWhatsAppLink(rec, { currentUser: user });
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!rec.whatsappSent) {
      await saveDailyRecord({
        ...rec,
        whatsappSent: true,
        whatsappSentAt: new Date().toISOString(),
      });
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportNotesLogToExcel({
        records: displayedNotesRecords,
        students,
      });
    } catch (err) {
      console.error('فشل تصدير ملف Excel:', err);
      window.alert(
        `تعذر تصدير ملف Excel: ${err?.message || 'حدث خطأ غير متوقع.'}`
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const selectedStudentRecord = selectedStudent
    ? recordByStudentId.get(selectedStudent.id)
    : null;

  return (
    <>
      <div className="no-print space-y-4 w-full max-w-full min-w-0">
      {/* ١. شريط الحصة والتاريخ وملخص الحضور */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0 max-w-full">
        <BentoCard accent="navy" className="lg:col-span-7 min-w-0 max-w-full">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[#15445a] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#19a9a6]" />
              ١. إعدادات الحصة اليومية
            </h2>
            <button
              type="button"
              disabled={bulkSaving || !studentsInScope.length}
              onClick={handleMarkAllPresent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold transition disabled:opacity-50"
            >
              <CheckCheck className="w-4 h-4" />
              {bulkSaving ? 'جاري التحضير...' : 'تحضير غير المرصودين (حاضر)'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 min-w-0 max-w-full">
            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#19a9a6]" />
                الحصة
              </label>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-base sm:text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6]"
              >
                {PERIOD_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#19a9a6]" />
                التاريخ
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-base sm:text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6]"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#19a9a6]" />
                اليوم
              </label>
              <div className="w-full min-h-[44px] flex items-center px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-base sm:text-sm font-bold text-[#15445a]">
                {getArabicDayName(selectedDate)}
              </div>
            </div>
          </div>
        </BentoCard>

        {/* بطاقة ملخص الحصة */}
        <BentoCard
          accent="emerald"
          className="lg:col-span-5 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-extrabold text-[#15445a]">
              ملخص الحضور ({counts.total}/{studentsInScope.length})
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#19a9a6]/15 text-[#15445a]">
              {currentClass?.name || 'كل الفصول'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {STATUS_OPTIONS.map((st) => (
              <div
                key={st.id}
                className={`rounded-xl p-2 border ${st.pillClass}`}
              >
                <div className="text-lg font-extrabold leading-none">
                  {counts[st.id]}
                </div>
                <div className="text-[11px] font-bold mt-1">
                  {st.shortLabel}
                </div>
              </div>
            ))}
          </div>
        </BentoCard>
      </div>

      {/* الشبكة الثنائية: اليمين (٢. تحديد المادة والفصل + قائمة الطلاب) | اليسار (٣. تسجيل واجب أو ملاحظة صفية + ٤. سجل الملاحظات) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0 max-w-full">
        {/* العمود الأيمن: ٢. تحديد المادة والفصل */}
        <BentoCard accent="teal" className="lg:col-span-5 space-y-4 min-w-0 max-w-full">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#15445a] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#19a9a6]" />
              ٢. تحديد المادة والفصل
            </h2>
            {isSystemAdmin && onOpenAddStudent && (
              <button
                type="button"
                onClick={onOpenAddStudent}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#19a9a6] hover:bg-[#158f8c] text-white text-xs font-bold transition shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة طالب
              </button>
            )}
          </div>

          {/* الحقول العلوية مرتبة بمرونة (grid-cols-2 على الجوال) لمنع التكبير في Safari */}
          <div className="grid grid-cols-2 sm:grid-cols-1 gap-2.5 sm:gap-3 min-w-0 max-w-full" dir="rtl">
            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a] mb-1">
                المادة الدراسية
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-base sm:text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6]"
              >
                {SUBJECT_OPTIONS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a] mb-1">
                الفصل
              </label>
              <select
                value={effectiveClassId}
                onChange={(e) => {
                  setSelectedClassId(e.target.value);
                  setSelectedStudentIds([]);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-base sm:text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6]"
              >
                <option value="all">كل الفصول</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold text-[#15445a] mb-1">
                البحث عن طالب
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#15445a]/50 absolute right-3 top-3.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="اكتب اسم الطالب أو رقم الطالب"
                  className="w-full min-h-[44px] pr-9 pl-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#15445a]/20 text-base sm:text-sm focus:outline-none focus:border-[#19a9a6]"
                />
              </div>
            </div>
          </div>

          {/* ترويسة قائمة الطلاب وأزرار التحديد السريع */}
          <div className="pt-2 border-t border-[#15445a]/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-[#15445a]">
                قائمة الطلاب
              </span>
              <span className="text-xs font-bold text-[#15445a]/70 bg-[#FAF8F3] px-2.5 py-1 rounded-full border border-[#15445a]/10">
                عرض {filteredStudents.length} من {studentsInScope.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F3] px-2.5 py-2 rounded-xl border border-[#15445a]/10">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={filteredStudents.length === 0}
                  onClick={handleSelectAllVisible}
                  className="px-2.5 py-1 rounded-lg bg-[#15445a] hover:bg-[#103445] text-white text-[11px] font-bold transition disabled:opacity-40"
                >
                  تحديد الكل
                </button>
                <button
                  type="button"
                  disabled={selectedStudentIds.length === 0}
                  onClick={handleClearSelection}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#15445a]/20 hover:bg-rose-50 hover:text-rose-700 text-[#15445a] text-[11px] font-bold transition disabled:opacity-40"
                >
                  إلغاء التحديد
                </button>
              </div>
              <span className="text-[11px] font-extrabold text-[#19a9a6]">
                {formatSelectedCountLabel(selectedStudentIds.length)}
              </span>
            </div>

            {/* قائمة الطلاب القابلة للتمرير */}
            <div className="space-y-2 max-h-[460px] overflow-y-auto pl-1">
              {filteredStudents.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#15445a]/60 bg-[#FAF8F3]/60 rounded-xl">
                  لا يوجد طلاب مطابقون للبحث. استخدم زر «استيراد طلاب (Excel)» بالأعلى.
                </div>
              ) : (
                filteredStudents.map((student) => {
                  const isSelected = selectedStudentIds.includes(student.id);
                  const notesCount = notesCountByStudentId.get(student.id) || 0;
                  return (
                    <div
                      key={`${student.id}_${selectedDate}_${selectedPeriod}`}
                      onClick={() => toggleStudentSelection(student.id)}
                      className={`rounded-xl border px-3 py-2.5 cursor-pointer transition flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#19a9a6]/10 border-[#19a9a6] ring-2 ring-[#19a9a6]/25'
                          : 'bg-white border-[#15445a]/12 hover:border-[#19a9a6]/50 hover:bg-[#FAF8F3]/60'
                      }`}
                    >
                      {/* اليمين: الاسم والسطر الفرعي */}
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-sm text-[#15445a] break-words">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 break-words">
                          رقم الطالب: {student.studentNumber || '—'} ·{' '}
                          {student.className || '—'}
                        </div>
                      </div>

                      {/* اليسار: شارة عدد الملاحظات + زر اختيار + زر حذف للـ admin فقط */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold">
                          {formatNotesCountLabel(notesCount)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStudentSelection(student.id);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            isSelected
                              ? 'bg-[#07a869] text-white'
                              : 'bg-[#19a9a6] hover:bg-[#158f8c] text-white'
                          }`}
                        >
                          {isSelected ? 'مختار ✓' : 'اختيار'}
                        </button>
                        {isSystemAdmin && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteStudent(e, student)}
                            title="حذف الطالب"
                            aria-label="حذف الطالب"
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/80 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </BentoCard>

        {/* العمود الأيسر: ٣. تسجيل واجب أو ملاحظة صفية + ٤. سجل الملاحظات */}
        <div className="lg:col-span-7 space-y-4 min-w-0 max-w-full">
          {/* ٣. تسجيل واجب أو ملاحظة صفية */}
          <BentoCard accent="gold" className="space-y-4 min-w-0 max-w-full">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#15445a]">
                ٣. تسجيل واجب أو ملاحظة صفية
              </h2>
              {selectedStudent && (
                <span className="px-3 py-1 rounded-full bg-[#15445a] text-white text-xs font-bold">
                  {selectedStudent.name} — {selectedStudent.className}
                </span>
              )}
              {isMultiSelect && (
                <span className="px-3 py-1 rounded-full bg-[#19a9a6] text-white text-xs font-extrabold">
                  تم تحديد ({selectedStudents.length}) طلاب
                </span>
              )}
            </div>

            {/* شريط التنبيه الكريمي بحدود ذهبية قبل اختيار الطالب */}
            {!hasSelection ? (
              <div className="rounded-xl bg-[#FAF8F3] border border-[#c1b48a] px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#15445a]">
                <AlertCircle className="w-4 h-4 text-[#c1b48a] shrink-0" />
                <span>
                  اختر طالباً أو أكثر من القائمة اليمنى لبدء تسجيل الواجب أو الملاحظة الصفية.
                </span>
              </div>
            ) : selectedStudent ? (
              /* أزرار الحضور والغياب والتأخر والهروب للطالب المختار */
              <div className="rounded-xl bg-[#FAF8F3] border border-[#15445a]/12 p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#15445a]/75 mb-2">
                  <span>حالة الحضور في {getPeriodLabel(selectedPeriod)}:</span>
                  <span dir="ltr">{selectedStudent.guardianPhone || 'بدون جوال'}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = selectedStudentRecord?.status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSaveStatus(selectedStudent, opt.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition ${
                          active
                            ? `${opt.bgClass} shadow-xs`
                            : 'bg-white text-[#15445a] border-[#15445a]/15 hover:border-[#19a9a6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* شريط اختيار حالة الحضور الجماعية عند تحديد أكثر من طالب */
              <div className="rounded-xl bg-[#FAF8F3] border border-[#19a9a6]/30 p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#15445a]/75 mb-2">
                  <span>
                    حالة الحضور الجماعية في {getPeriodLabel(selectedPeriod)} ({selectedStudents.length} طلاب):
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = batchStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBatchStatus(opt.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition ${
                          active
                            ? `${opt.bgClass} shadow-xs`
                            : 'bg-white text-[#15445a] border-[#15445a]/15 hover:border-[#19a9a6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* صف القائمتين المنسدلتين المتجاورتين (RTL) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 max-w-full">
              {/* اليمين: اسم المعلم */}
              <div className="min-w-0 max-w-full">
                <label className="block text-xs font-bold text-[#15445a] mb-1">
                  اسم المعلم
                </label>
                {isTeacherUser ? (
                  <div className="w-full px-3 py-2.5 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-sm font-bold text-[#15445a] select-none">
                    {user?.name} — {user?.subject}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      placeholder="بحث سريع عن المعلم أو المادة..."
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/15 bg-[#FAF8F3] text-base sm:text-xs focus:outline-none focus:border-[#19a9a6]"
                    />
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/20 bg-white text-base sm:text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6]"
                    >
                      <option value="">اختر اسم المعلم</option>
                      {teacherOptions.map((teacher) => (
                        <option key={teacher.uid} value={teacher.uid}>
                          {teacher.name} — {teacher.subject}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* اليسار: نوع الملاحظة */}
              <div className="flex flex-col justify-end min-w-0 max-w-full">
                <label className="block text-xs font-bold text-[#15445a] mb-1">
                  نوع الملاحظة
                </label>
                <select
                  value={selectedNoteType}
                  onChange={(e) => setSelectedNoteType(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#15445a]/20 bg-white text-base sm:text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6]"
                >
                  {QUICK_NOTE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* أزرار الاختيار السريع للملاحظات (سهلة اللمس على الجوال) */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
              {QUICK_NOTE_OPTIONS.map((opt) => {
                const active = selectedNoteType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedNoteType(opt.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold text-right sm:text-center transition ${
                      active
                        ? 'bg-[#15445a] text-white border-[#15445a] shadow-xs'
                        : 'bg-[#FAF8F3] text-[#15445a] border-[#15445a]/15 hover:border-[#19a9a6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* تفاصيل الملاحظة */}
            <div>
              <label className="block text-xs font-bold text-[#15445a] mb-1">
                تفاصيل الملاحظة
              </label>
              <textarea
                rows={3}
                value={noteDetails}
                onChange={(e) => setNoteDetails(e.target.value)}
                placeholder="أضف تفاصيل مختصرة عند الحاجة..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-base sm:text-sm focus:outline-none focus:border-[#19a9a6]"
              />
            </div>

            {feedbackMsg && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-bold ${
                  feedbackMsg.includes('يرجى')
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-[#07a869]/12 text-[#07a869] border border-[#07a869]/30'
                }`}
              >
                {feedbackMsg}
              </div>
            )}

            {/* الزران الرئيسيان */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={!hasSelection || saving}
                onClick={() => handleSaveObservation(false)}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#15445a] hover:bg-[#103445] text-white text-sm font-bold transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isMultiSelect
                  ? `حفظ الملاحظة (${selectedStudents.length} طلاب)`
                  : 'حفظ الملاحظة'}
              </button>

              <button
                type="button"
                disabled={!hasSelection || saving}
                onClick={() => handleSaveObservation(true)}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-sm font-bold transition disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {isMultiSelect
                  ? `حفظ وإرسال لوكيل المدرسة (${selectedStudents.length} طلاب)`
                  : 'حفظ وإرسال لوكيل المدرسة'}
              </button>
            </div>
          </BentoCard>

          {/* ٤. سجل الملاحظات */}
          <BentoCard accent="navy" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#15445a] flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#19a9a6]" />
                  ٤. سجل الملاحظات
                </h2>
                <span className="px-3 py-1 rounded-full bg-[#FAF8F3] border border-[#c1b48a]/60 text-xs font-extrabold text-[#15445a]">
                  إجمالي المعروض: {displayedNotesRecords.length} من أصل{' '}
                  {allNotesRecords.length} ملاحظة
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={exportingExcel || displayedNotesRecords.length === 0}
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold shadow-xs transition disabled:opacity-50"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  {exportingExcel ? 'جاري التصدير...' : 'تصدير Excel'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15445a] hover:bg-[#103445] text-white text-xs font-bold shadow-xs transition"
                >
                  <Printer className="w-4 h-4" />
                  طباعة PDF
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#15445a]/50 absolute right-3 top-3.5" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="تصفية سجل الملاحظات بالطالب أو المعلم أو الفصل..."
                className="w-full min-h-[44px] pr-9 pl-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#15445a]/15 text-base sm:text-xs focus:outline-none focus:border-[#19a9a6]"
              />
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pl-1">
              {displayedNotesRecords.length === 0 ? (
                <div className="text-center py-6 text-xs text-[#15445a]/60">
                  لا توجد ملاحظات مسجلة مطابقة للبحث.
                </div>
              ) : (
                displayedNotesRecords.map((rec) => {
                  const st = getStatusMeta(rec.status);
                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-[#15445a]/12 bg-[#FAF8F3]/60 p-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
                    >
                      <div className="space-y-1 w-full min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-extrabold text-sm text-[#15445a] break-words">
                            {rec.studentName}
                          </span>
                          <span className="text-xs text-[#15445a]/65">
                            ({rec.className})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${st.pillClass}`}
                          >
                            {st.label}
                          </span>
                          {rec.vpStatus === 'pending' && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                              محال لوكيل المدرسة
                            </span>
                          )}
                          {rec.vpStatus === 'handled' && (
                            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-[11px] font-bold">
                              تمت المعالجة ✓
                            </span>
                          )}
                          {rec.whatsappSent && (
                            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-[11px] font-bold">
                              تم الإرسال ✓
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {(rec.quickNotes || []).map((qn) => (
                            <span
                              key={qn}
                              className="px-2 py-0.5 rounded-md bg-[#c1b48a]/25 text-[#15445a] text-[11px] font-bold"
                            >
                              {getQuickNoteLabel(qn)}
                            </span>
                          ))}
                        </div>

                        {rec.customNote && (
                          <p className="text-xs text-[#15445a]/80">
                            {rec.customNote}
                          </p>
                        )}

                        <div className="text-[11px] text-[#15445a]/60">
                          المعلم: {rec.teacherName || '—'}{' '}
                          {rec.subject ? `(${rec.subject})` : ''} • {rec.date} •{' '}
                          {getPeriodLabel(rec.period)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canSendWhatsApp && (
                          <button
                            type="button"
                            onClick={() => handleSendWhatsAppFromLog(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#07a869]/12 hover:bg-[#07a869] text-[#07a869] hover:text-white text-xs font-bold transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            واتساب
                          </button>
                        )}
                        {isSystemAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteNoteRecord(rec.id)}
                            title="حذف الملاحظة"
                            aria-label="حذف الملاحظة"
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/80 text-xs font-bold transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </BentoCard>
        </div>
      </div>
      </div>

      {/* شريط الإرسال المثبت أسفل الشاشة على الجوال */}
      <div className="no-print sm:hidden sticky bottom-0 z-20 bg-white/95 backdrop-blur-sm border-t border-[#15445a]/15 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] -mx-3 shadow-[0_-4px_16px_rgba(21,68,90,0.08)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasSelection || saving}
            onClick={() => handleSaveObservation(false)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#15445a] hover:bg-[#103445] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50 shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>حفظ</span>
          </button>
          <button
            type="button"
            disabled={!hasSelection || saving}
            onClick={() => handleSaveObservation(true)}
            className="min-h-[44px] flex-1 px-4 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>
              {isMultiSelect
                ? `حفظ وإرسال لوكيل المدرسة (${selectedStudents.length})`
                : 'حفظ وإرسال لوكيل المدرسة'}
            </span>
          </button>
        </div>
      </div>

      {/* تقرير الطباعة A4 لملف المعلم */}
      <PrintableReportA4
        title="سجل متابعة الواجبات والسلوك الصفي"
        filterLabel={
          logSearch.trim()
            ? `${currentClass?.name || 'كل الفصول'} (بحث: ${logSearch.trim()})`
            : currentClass?.name || 'كل الفصول'
        }
        teacherLabel={
          isTeacherUser ? user?.name || '' : selectedTeacher?.name || ''
        }
        records={displayedNotesRecords}
      />
    </>
  );
}
