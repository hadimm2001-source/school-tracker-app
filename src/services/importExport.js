import * as XLSX from 'xlsx';
import {
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
} from '../constants/tracking';
import { normalizeSaudiPhone } from './whatsapp';

function sanitizeDocId(text, fallback = 'item') {
  const cleaned = String(text ?? '')
    .trim()
    .replace(/\//g, '-')
    .replace(/[^\w\u0600-\u06FF-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[-_]+|[-_]+$/g, '');
  return cleaned || fallback;
}

function slugifyId(text) {
  return sanitizeDocId(String(text ?? '').toLowerCase(), '');
}

function pickField(row, keys) {
  for (const key of keys) {
    if (
      row[key] !== undefined &&
      row[key] !== null &&
      String(row[key]).trim() !== ''
    ) {
      return String(row[key]).trim();
    }
  }
  return '';
}

export async function parseStudentsFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  // الأولوية لورقة "البيانات" حسب النموذج المعتمد، ثم أول ورقة متاحة
  const targetSheetName = workbook.SheetNames.includes('البيانات')
    ? 'البيانات'
    : workbook.SheetNames[0];

  if (!targetSheetName) {
    throw new Error('الملف لا يحتوي على أي ورقة بيانات.');
  }

  const sheet = workbook.Sheets[targetSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (!rows.length) {
    throw new Error('ورقة البيانات فارغة.');
  }

  const classMap = new Map();
  const studentMap = new Map();

  rows.forEach((row, index) => {
    const name = pickField(row, [
      'اسم الطالب',
      'الاسم',
      'الطالب',
      'name',
      'student_name',
      'Student Name',
    ]);
    if (!name) return;

    const studentNumberRaw = pickField(row, [
      'رقم الطالب',
      'الرقم الأكاديمي',
      'السجل',
      'الهوية',
      'studentNumber',
      'id',
    ]);
    const studentNumber = studentNumberRaw || String(440000 + index + 1);
    const stableId = `stu_${slugifyId(studentNumber) || index + 1}`;

    const className =
      pickField(row, ['الفصل', 'الصف', 'class', 'className', 'Class']) ||
      'فصل عام';
    const classId = `cls_${slugifyId(className) || 'general'}`;

    if (!classMap.has(classId)) {
      classMap.set(classId, {
        id: classId,
        name: className,
        grade: className.split('-')[0]?.trim() || className,
        academicYear: '1448هـ',
      });
    }

    const guardianName =
      pickField(row, [
        'ولي الأمر',
        'اسم ولي الأمر',
        'guardianName',
        'Guardian',
      ]) || 'ولي الأمر';

    const rawPhone = pickField(row, [
      'الجوال',
      'رقم الجوال',
      'جوال ولي الأمر',
      'الهاتف',
      'phone',
      'guardianPhone',
      'Phone',
    ]);
    const guardianPhone = normalizeSaudiPhone(rawPhone);

    // منع التكرار داخل نفس الملف بناءً على رقم الطالب
    studentMap.set(stableId, {
      id: stableId,
      name,
      classId,
      className,
      guardianName,
      guardianPhone,
      studentNumber,
    });
  });

  const students = Array.from(studentMap.values());

  if (!students.length) {
    throw new Error(
      'لم يتم العثور على أعمدة صالحة. تأكد من وجود الأعمدة: رقم الطالب، اسم الطالب، الفصل، الجوال.'
    );
  }

  return {
    classes: Array.from(classMap.values()),
    students,
  };
}

export function downloadSampleExcelTemplate() {
  const headers = [['رقم الطالب', 'اسم الطالب', 'الفصل', 'الجوال']];
  const worksheet = XLSX.utils.aoa_to_sheet(headers);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 30 },
    { wch: 18 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'البيانات');
  XLSX.writeFile(workbook, 'نموذج_استيراد_الطلاب.xlsx');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportRecordsToWordDoc({
  title,
  subtitle,
  records,
  filename = 'تقرير_المتابعة_اليومية.doc',
}) {
  const rowsHtml = records
    .map((r, i) => {
      const status = getStatusMeta(r.status).label;
      const notes =
        (r.quickNotes || []).map(getQuickNoteLabel).join('، ') || '—';
      return `
        <tr>
          <td>${i + 1}</td>
          <td>${escapeHtml(r.studentName)}</td>
          <td>${escapeHtml(r.className)}</td>
          <td>${escapeHtml(r.date)}</td>
          <td>${escapeHtml(getPeriodLabel(r.period))}</td>
          <td>${escapeHtml(r.subject || '—')}</td>
          <td>${escapeHtml(r.teacherName || '—')}</td>
          <td>${escapeHtml(status)}</td>
          <td>${escapeHtml(notes)}</td>
          <td>${escapeHtml(r.customNote || '—')}</td>
        </tr>
      `;
    })
    .join('');

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40"
          dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          @page { size: A4; margin: 1.5cm; }
          body { font-family: 'Tajawal', 'Arial', sans-serif; direction: rtl; color: #15445a; }
          .header { border-bottom: 3px solid #15445a; padding-bottom: 10px; margin-bottom: 16px; }
          h1 { margin: 0 0 6px 0; font-size: 20px; color: #15445a; }
          p { margin: 0; font-size: 13px; color: #475569; }
          table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 12px; }
          th { background-color: #15445a; color: #ffffff; padding: 8px 6px; border: 1px solid #cbd5e1; text-align: right; }
          td { padding: 7px 6px; border: 1px solid #cbd5e1; text-align: right; }
          tr:nth-child(even) td { background-color: #FAF8F3; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${escapeHtml(title)}</h1>
          <p>${escapeHtml(subtitle)}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>اسم الطالب</th>
              <th>الفصل</th>
              <th>التاريخ</th>
              <th>الحصة</th>
              <th>المادة</th>
              <th>المعلم</th>
              <th>الحالة</th>
              <th>الملاحظات السريعة</th>
              <th>ملاحظة المعلم</th>
            </tr>
          </thead>
          <tbody>
            ${
              rowsHtml ||
              '<tr><td colspan="10" style="text-align:center;">لا توجد سجلات مطابقة</td></tr>'
            }
          </tbody>
        </table>
      </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
