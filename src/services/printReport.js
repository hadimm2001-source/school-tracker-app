import {
  getArabicDayName,
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
} from '../constants/tracking';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printReportA4({
  title = 'مدرسة الجشة المتوسطة — التقرير اليومي لمتابعة الحصص والسلوك',
  filterDate = 'جميع التواريخ',
  filterClass = 'جميع الفصول',
  teacherName = '',
  records = [],
}) {
  if (!records || records.length === 0) {
    window.alert('لا توجد سجلات مطابقة للطباعة حالياً.');
    return;
  }

  const existing = document.getElementById('print-report-container');
  if (existing) {
    existing.remove();
  }

  const printDate = new Date().toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const rowsHtml = records
    .map((r, index) => {
      const dayName = getArabicDayName(r.date);
      const dayAndDate = r.date ? `${dayName}، ${r.date}` : '—';
      const periodLabel = getPeriodLabel(r.period);
      const statusLabel = getStatusMeta(r.status).label;
      const notesList = [
        ...(r.quickNotes || []).map(getQuickNoteLabel),
        r.customNote ? r.customNote.trim() : '',
      ].filter(Boolean);
      const notesText = notesList.length > 0 ? notesList.join(' — ') : '—';

      return `
        <tr class="print-break-inside-avoid" style="${
          index % 2 === 1 ? 'background-color:#FAF8F3;' : 'background-color:#ffffff;'
        }">
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-weight:700;">${index + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;font-weight:700;color:#15445a;">${escapeHtml(r.studentName || '—')}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.className || '—')}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;white-space:nowrap;">${escapeHtml(dayAndDate)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(periodLabel)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.subject || '—')}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;font-weight:700;">${escapeHtml(statusLabel)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(notesText)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.teacherName || '—')}</td>
        </tr>
      `;
    })
    .join('');

  const container = document.createElement('div');
  container.id = 'print-report-container';
  container.setAttribute('dir', 'rtl');
  container.setAttribute('lang', 'ar');

  container.innerHTML = `
    <div style="font-family:'Tajawal',Arial,sans-serif;direction:rtl;color:#15445a;padding:4px;">
      <div style="border-bottom:3px solid #15445a;padding-bottom:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div>
          <div style="font-size:12px;font-weight:700;color:#19a9a6;">
            الإدارة العامة للتعليم بمحافظة الأحساء
          </div>
          <h1 style="margin:4px 0 0 0;font-size:18px;font-weight:800;color:#15445a;">
            ${escapeHtml(title)}
          </h1>
        </div>
        <div style="text-align:left;font-size:11px;color:#475569;line-height:1.6;">
          <div style="font-weight:700;color:#15445a;">نظام المتابعة اليومية</div>
          <div>تاريخ الطباعة: ${escapeHtml(printDate)}</div>
        </div>
      </div>

      <div style="background:#FAF8F3;border:1px solid #c1b48a;border-radius:8px;padding:8px 12px;margin-bottom:12px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;color:#15445a;">
        <span>التاريخ: ${escapeHtml(filterDate)}</span>
        <span>الفصل: ${escapeHtml(filterClass)}</span>
        ${teacherName ? `<span>المعلم: ${escapeHtml(teacherName)}</span>` : ''}
        <span>عدد السجلات: ${records.length}</span>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
        <thead>
          <tr style="background-color:#15445a;color:#ffffff;">
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:center;">#</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">اسم الطالب</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">الفصل</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">اليوم والتاريخ</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">الحصة</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">المادة</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">الحالة</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">الملاحظات</th>
            <th style="border:1px solid #cbd5e1;padding:7px 5px;text-align:right;">المعلم</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="print-break-inside-avoid" style="margin-top:24px;padding-top:12px;border-top:1px solid #cbd5e1;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;text-align:center;font-size:11px;font-weight:700;color:#15445a;">
        <div>
          <div>توقيع المعلم</div>
          <div style="margin-top:20px;color:#94a3b8;">............................</div>
        </div>
        <div>
          <div>الموجه الطلابي</div>
          <div style="margin-top:20px;color:#94a3b8;">............................</div>
        </div>
        <div>
          <div>مدير المدرسة</div>
          <div style="margin-top:20px;color:#94a3b8;">............................</div>
        </div>
      </div>

      <div style="margin-top:16px;text-align:center;font-size:11px;font-weight:700;color:#475569;">
        إعداد الموجه الطلابي: عبدالهادي المحسن
      </div>
    </div>
  `;

  document.body.appendChild(container);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    const node = document.getElementById('print-report-container');
    if (node) node.remove();
  };

  window.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(cleanup, 60000);

  requestAnimationFrame(() => {
    setTimeout(() => {
      window.print();
    }, 60);
  });
}
