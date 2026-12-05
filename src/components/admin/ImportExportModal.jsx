import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import {
  downloadSampleExcelTemplate,
  parseStudentsFile,
} from '../../services/importExport';
import { importClassesAndStudents } from '../../services/dataService';

export function ImportExportModal({ isOpen, onClose, onImportSuccess }) {
  const [parsedData, setParsedData] = useState(null);
  const [error, setError] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccessMsg('');
    try {
      const result = await parseStudentsFile(file);
      setParsedData(result);
    } catch (err) {
      console.error('خطأ في قراءة ملف الاستيراد:', err);
      setParsedData(null);
      setError(err?.message || 'تعذر قراءة الملف.');
    }
  };

  const handleConfirmImport = async () => {
    if (!parsedData || isImporting) return;
    setIsImporting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await importClassesAndStudents(
        parsedData.classes,
        parsedData.students
      );
      const msg = `تم استيراد ${res.studentsCount} طالب و ${res.classesCount} فصل بنجاح.`;
      setSuccessMsg(msg);
      setParsedData(null);
      if (onImportSuccess) {
        onImportSuccess(msg);
      }
      onClose();
    } catch (err) {
      console.error('فشل استيراد كشوف الطلاب والفصول:', err);
      setError(
        err?.message ||
          'حدث خطأ أثناء حفظ البيانات. يرجى التحقق من الاتصال والصلاحيات والمحاولة مرة أخرى.'
      );
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#15445a]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#15445a]/15 max-w-lg w-full p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-extrabold text-[#15445a] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#07a869]" />
            استيراد كشوف الطلاب والفصول (Excel / CSV)
          </h3>
          <button
            type="button"
            disabled={isImporting}
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[#FAF8F3] text-[#15445a]/70 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#15445a]/75 leading-relaxed mb-4">
          ارفع ملف <code className="font-bold">.xlsx</code> أو{' '}
          <code className="font-bold">.csv</code> (ورقة{' '}
          <span className="font-bold text-[#15445a]">البيانات</span>) بالأعمدة
          المعتمدة:{' '}
          <span className="font-bold text-[#15445a]">
            رقم الطالب، اسم الطالب، الفصل، الجوال
          </span>
          . يتم تهيئة أرقام الجوال تلقائياً بصيغة{' '}
          <span dir="ltr" className="font-bold">9665xxxxxxxx</span>.
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            disabled={isImporting}
            onClick={downloadSampleExcelTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F3] border border-[#c1b48a] text-xs font-bold text-[#15445a] hover:bg-[#c1b48a]/20 transition disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#15445a]" />
            تحميل نموذج Excel جاهز
          </button>

          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#19a9a6] hover:bg-[#158f8c] text-white text-xs font-bold cursor-pointer transition">
            <Upload className="w-4 h-4" />
            اختيار ملف Excel / CSV
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={isImporting}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-3">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-[#07a869]/12 border border-[#07a869]/30 text-[#07a869] text-xs font-bold mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {parsedData && (
          <div className="rounded-xl bg-[#FAF8F3] border border-[#15445a]/15 p-3 mb-4">
            <div className="text-xs font-extrabold text-[#15445a] mb-2">
              معاينة البيانات الجاهزة للاستيراد:
            </div>
            <div className="text-xs text-[#15445a]/80 space-y-1">
              <div>• عدد الفصول المكتشفة: {parsedData.classes.length}</div>
              <div>• عدد الطلاب المكتشفين: {parsedData.students.length}</div>
              <div className="pt-1 text-[11px] text-[#15445a]/60">
                أول طالب: {parsedData.students[0]?.name} ({parsedData.students[0]?.className})
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[#15445a]/10">
          <button
            type="button"
            disabled={isImporting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#15445a]/20 text-xs font-bold text-[#15445a] hover:bg-[#FAF8F3] disabled:opacity-40"
          >
            إغلاق
          </button>
          {parsedData && (
            <button
              type="button"
              disabled={isImporting}
              onClick={handleConfirmImport}
              className="px-4 py-2 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold transition disabled:opacity-50"
            >
              {isImporting ? 'جاري الاستيراد...' : 'اعتماد الاستيراد'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
