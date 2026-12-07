import { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  QUICK_NOTE_OPTIONS,
  STATUS_OPTIONS,
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
  getTodayISO,
} from '../../constants/tracking';
import { deleteDailyRecord, saveDailyRecord } from '../../services/dataService';
import {
  downloadSampleExcelTemplate,
  exportRecordsToWordDoc,
} from '../../services/importExport';
import { exportNotesLogToExcel } from '../../services/excelExport';
import { buildWhatsAppLink } from '../../services/whatsapp';
import { BentoCard } from '../layout/BentoCard';
import { SmartStatsBento } from './SmartStatsBento';
import { VicePrincipalInbox } from './VicePrincipalInbox';
import { printReportA4 } from '../../services/printReport';

export function AdminDashboard({
  classes,
  students,
  records,
  onOpenImport,
  onOpenAddStudent,
}) {
  const { user } = useAuth();
  const isSystemAdmin = user?.role === 'admin';

  const [filterClassId, setFilterClassId] = useState('all');
  const [filterStudentId, setFilterStudentId] = useState('all');
  const [filterDate, setFilterDate] = useState(getTodayISO);
  const [filterType, setFilterType] = useState('all');
  const [exportingExcel, setExportingExcel] = useState(false);

  const studentsInSelectedClass = useMemo(() => {
    if (filterClassId === 'all') return students;
    return students.filter((s) => s.classId === filterClassId);
  }, [students, filterClassId]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filterClassId !== 'all' && r.classId !== filterClassId) return false;
      if (filterStudentId !== 'all' && r.studentId !== filterStudentId) {
        return false;
      }
      if (filterDate && r.date !== filterDate) return false;

      if (filterType !== 'all') {
        if (filterType.startsWith('status:')) {
          const targetStatus = filterType.replace('status:', '');
          if (r.status !== targetStatus) return false;
        } else if (filterType.startsWith('note:')) {
          const targetNote = filterType.replace('note:', '');
          if (!(r.quickNotes || []).includes(targetNote)) return false;
        } else if (filterType === 'issues_only') {
          const hasIssue =
            r.status !== 'present' ||
            (r.quickNotes && r.quickNotes.length > 0) ||
            Boolean(r.customNote);
          if (!hasIssue) return false;
        }
      }
      return true;
    });
  }, [records, filterClassId, filterStudentId, filterDate, filterType]);

  const reportTitle =
    filterStudentId !== 'all'
      ? `مدرسة الجشة المتوسطة — تقرير الطالب: ${
          students.find((s) => s.id === filterStudentId)?.name || ''
        }`
      : 'مدرسة الجشة المتوسطة — التقرير اليومي لمتابعة الحصص والسلوك';

  const reportSubtitle = `التاريخ: ${
    filterDate || 'جميع التواريخ'
  } • الفصل: ${
    filterClassId === 'all'
      ? 'جميع الفصول'
      : classes.find((c) => c.id === filterClassId)?.name || ''
  } • عدد السجلات: ${filteredRecords.length}`;

  const handlePrintPdf = () => {
    const selectedClassLabel =
      filterClassId === 'all'
        ? 'جميع الفصول'
        : classes.find((c) => c.id === filterClassId)?.name || '';
    printReportA4({
      title: reportTitle,
      filterDate: filterDate || 'جميع التواريخ',
      filterClass: selectedClassLabel,
      records: filteredRecords,
    });
  };

  const handleExportWord = () => {
    exportRecordsToWordDoc({
      title: reportTitle,
      subtitle: reportSubtitle,
      records: filteredRecords,
    });
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportNotesLogToExcel({
        records: filteredRecords,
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

  const handleAdminWhatsApp = async (rec) => {
    window.open(
      buildWhatsAppLink(rec, { currentUser: user }),
      '_blank',
      'noopener,noreferrer'
    );
    if (!rec.whatsappSent) {
      await saveDailyRecord({
        ...rec,
        whatsappSent: true,
        whatsappSentAt: new Date().toISOString(),
      });
    }
  };

  return (
    <>
      <div className="no-print space-y-5">
        {/* إشعارات محالة من المعلمين */}
        <VicePrincipalInbox records={records} currentUser={user} />

        {/* بطاقات الإحصائيات الذكية */}
        <SmartStatsBento
          records={filteredRecords}
          totalStudents={students.length}
        />

        {/* شريط الفلاتر والأدوات */}
        <BentoCard accent="navy">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base sm:text-lg font-extrabold text-[#15445a] flex items-center gap-2">
              <Filter className="w-5 h-5 text-[#19a9a6]" />
              المتابعة اللحظية والتصفية
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {isSystemAdmin && (
                <div className="inline-flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={onOpenAddStudent}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#19a9a6] hover:bg-[#158f8c] text-white text-xs font-bold transition"
                  >
                    <Plus className="w-4 h-4" />
                    إضافة طالب
                  </button>
                  <button
                    type="button"
                    onClick={onOpenImport}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold transition"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    استيراد طلاب (Excel)
                  </button>
                  <button
                    type="button"
                    onClick={downloadSampleExcelTemplate}
                    title="تحميل نموذج Excel"
                    aria-label="تحميل نموذج Excel"
                    className="p-2 rounded-xl bg-[#FAF8F3] border border-[#c1b48a] hover:bg-[#c1b48a]/25 text-[#15445a] transition"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={exportingExcel || filteredRecords.length === 0}
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold transition disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {exportingExcel ? 'جاري التصدير...' : 'تصدير Excel'}
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#15445a] hover:bg-[#103445] text-white text-xs font-bold transition"
              >
                <Printer className="w-4 h-4" />
                طباعة / PDF (A4)
              </button>

              <button
                type="button"
                onClick={handleExportWord}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#c1b48a] hover:bg-[#c1b48a]/25 text-[#15445a] text-xs font-bold transition"
              >
                <FileText className="w-4 h-4" />
                تصدير Word (.doc)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 min-w-0 max-w-full">
            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1">
                الفصل
              </label>
              <select
                value={filterClassId}
                onChange={(e) => {
                  setFilterClassId(e.target.value);
                  setFilterStudentId('all');
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-sm font-bold text-[#15445a]"
              >
                <option value="all">جميع الفصول</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1">
                الطالب (للتقرير الفردي)
              </label>
              <select
                value={filterStudentId}
                onChange={(e) => setFilterStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-sm font-bold text-[#15445a]"
              >
                <option value="all">جميع الطلاب</option>
                {studentsInSelectedClass.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1">
                التاريخ (اتركه فارغاً للكل)
              </label>
              <div className="flex gap-1.5 min-w-0 max-w-full">
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-base sm:text-sm font-bold text-[#15445a]"
                />
                {filterDate && (
                  <button
                    type="button"
                    onClick={() => setFilterDate('')}
                    className="px-2.5 rounded-xl bg-[#FAF8F3] border border-[#15445a]/20 text-xs font-bold text-[#15445a]/70 hover:text-[#15445a]"
                  >
                    الكل
                  </button>
                )}
              </div>
            </div>

            <div className="min-w-0 max-w-full">
              <label className="block text-xs font-bold text-[#15445a]/75 mb-1">
                نوع الحالة / الملاحظة
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3] text-sm font-bold text-[#15445a]"
              >
                <option value="all">الكل</option>
                <option value="issues_only">المخالفات والملاحظات فقط</option>
                <optgroup label="الحالة">
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st.id} value={`status:${st.id}`}>
                      {st.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="الملاحظات السريعة">
                  {QUICK_NOTE_OPTIONS.map((n) => (
                    <option key={n.id} value={`note:${n.id}`}>
                      {n.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>
        </BentoCard>

        {/* جدول السجلات اللحظية */}
        <BentoCard padding="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[#15445a] text-white text-xs">
                <tr>
                  <th className="py-3 px-4 font-bold">الطالب والفصل</th>
                  <th className="py-3 px-3 font-bold">التاريخ والحصة</th>
                  <th className="py-3 px-3 font-bold">الحالة</th>
                  <th className="py-3 px-3 font-bold">الملاحظات</th>
                  <th className="py-3 px-3 font-bold">الراصد</th>
                  <th className="py-3 px-4 font-bold text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#15445a]/10">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="py-10 text-center text-[#15445a]/60 text-sm"
                    >
                      لا توجد سجلات مطابقة لمعايير التصفية الحالية.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => {
                    const statusMeta = getStatusMeta(rec.status);
                    return (
                      <tr
                        key={rec.id}
                        className="hover:bg-[#FAF8F3]/80 transition"
                      >
                        <td className="py-3 px-4">
                          <div className="font-extrabold text-[#15445a]">
                            {rec.studentName}
                          </div>
                          <div className="text-xs text-[#15445a]/60">
                            {rec.className}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <div className="font-bold text-[#15445a]">
                            {rec.date}
                          </div>
                          <div className="text-[#15445a]/65">
                            {getPeriodLabel(rec.period)} • {rec.subject || '—'}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${statusMeta.pillClass}`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`}
                            />
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 max-w-xs">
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
                            <p className="text-xs text-[#15445a]/75 mt-1">
                              {rec.customNote}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#15445a]/75">
                          {rec.teacherName || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdminWhatsApp(rec)}
                              title="مراسلة ولي الأمر عبر واتساب"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#07a869]/12 hover:bg-[#07a869] text-[#07a869] hover:text-white text-xs font-bold transition"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              {rec.whatsappSent ? 'تم الإرسال ✓' : 'واتساب'}
                            </button>
                            {isSystemAdmin && (
                              <button
                                type="button"
                                onClick={() => deleteDailyRecord(rec.id)}
                                title="حذف السجل"
                                className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </BentoCard>
      </div>
    </>
  );
}
