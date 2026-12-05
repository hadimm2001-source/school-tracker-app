import {
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
} from '../../constants/tracking';

export function PrintableReportA4({
  title = 'سجل متابعة الواجبات والسلوك الصفي',
  filterLabel = 'جميع الفصول والسجلات',
  teacherLabel = '',
  records = [],
}) {
  const printDate = new Date().toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return (
    <section className="hidden print:block print-a4-sheet text-right" dir="rtl">
      {/* الترويسة الرسمية */}
      <div className="border-b-2 border-[#123B5D] pb-3 mb-3 flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-[#176B87]">
            الإدارة العامة للتعليم بمحافظة الأحساء — مدرسة الجشة المتوسطة
          </div>
          <h1 className="text-lg font-extrabold text-[#123B5D] mt-0.5">
            {title}
          </h1>
        </div>
        <div className="text-[11px] text-slate-600 text-left shrink-0">
          <div>بوابة متابعة الطلاب</div>
          <div>تاريخ الطباعة: {printDate}</div>
        </div>
      </div>

      {/* شريط البيانات المختصر */}
      <div className="mb-3 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#123B5D]">
        <span>الفلتر / الفصل: {filterLabel}</span>
        {teacherLabel && <span>المعلم: {teacherLabel}</span>}
        <span>إجمالي الملاحظات: {records.length}</span>
      </div>

      {/* الجدول المنسق */}
      <table className="w-full border-collapse text-[10.5px]">
        <thead>
          <tr className="bg-[#123B5D] text-white">
            <th className="border border-slate-300 p-1.5 text-center">م</th>
            <th className="border border-slate-300 p-1.5 text-right">التاريخ</th>
            <th className="border border-slate-300 p-1.5 text-right">اسم الطالب</th>
            <th className="border border-slate-300 p-1.5 text-right">الفصل</th>
            <th className="border border-slate-300 p-1.5 text-right">المادة</th>
            <th className="border border-slate-300 p-1.5 text-right">الحصة / الحالة</th>
            <th className="border border-slate-300 p-1.5 text-right">نوع الملاحظة</th>
            <th className="border border-slate-300 p-1.5 text-right">التفاصيل</th>
            <th className="border border-slate-300 p-1.5 text-right">المعلم</th>
            <th className="border border-slate-300 p-1.5 text-center">حالة الواتساب</th>
          </tr>
        </thead>
        <tbody>
          {records.length === 0 ? (
            <tr>
              <td
                colSpan="10"
                className="border border-slate-300 p-4 text-center text-slate-500"
              >
                لا توجد سجلات مطابقة للطباعة.
              </td>
            </tr>
          ) : (
            records.map((r, index) => {
              const noteLabels = (r.quickNotes || [])
                .map(getQuickNoteLabel)
                .join('، ');
              const statusLabel = getStatusMeta(r.status).label;
              return (
                <tr
                  key={r.id}
                  className="print-break-inside-avoid even:bg-slate-50"
                >
                  <td className="border border-slate-300 p-1.5 text-center font-bold">
                    {index + 1}
                  </td>
                  <td className="border border-slate-300 p-1.5 whitespace-nowrap">
                    {r.date || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5 font-bold text-[#123B5D]">
                    {r.studentName || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5">
                    {r.className || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5">
                    {r.subject || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5">
                    {getPeriodLabel(r.period)} ({statusLabel})
                  </td>
                  <td className="border border-slate-300 p-1.5 font-bold">
                    {noteLabels || statusLabel}
                  </td>
                  <td className="border border-slate-300 p-1.5">
                    {r.customNote || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5">
                    {r.teacherName || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5 text-center font-bold">
                    {r.whatsappSent ? 'تم الإرسال ✓' : 'لم يُرسل'}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* التذييل الرسمي لحفظه في ملف المعلم */}
      <div className="mt-8 pt-4 border-t border-slate-300 grid grid-cols-3 gap-4 text-center text-xs font-bold text-[#123B5D] print-break-inside-avoid">
        <div>
          <div>توقيع المعلم</div>
          <div className="mt-6 text-slate-400">....................................</div>
        </div>
        <div>
          <div>الموجه الطلابي</div>
          <div className="mt-6 text-slate-400">....................................</div>
        </div>
        <div>
          <div>مدير المدرسة</div>
          <div className="mt-6 text-slate-400">....................................</div>
        </div>
      </div>
    </section>
  );
}
