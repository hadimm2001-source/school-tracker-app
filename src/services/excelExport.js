import ExcelJSModule from 'exceljs/dist/exceljs.min.js';
import { getQuickNoteLabel, getStatusMeta } from '../constants/tracking';

function getWorkbookConstructor() {
  const ctor =
    ExcelJSModule?.Workbook ||
    ExcelJSModule?.default?.Workbook ||
    (typeof window !== 'undefined' ? window.ExcelJS?.Workbook : null);
  if (!ctor) {
    throw new Error('تعذر تحميل مكتبة ExcelJS في المتصفح.');
  }
  return ctor;
}

function formatExportTimestamp(isoOrDate) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(d.getTime())) return String(isoOrDate || '');
  return d.toLocaleString('ar-SA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

export async function exportNotesLogToExcel({
  records,
  students = [],
  filename = 'سجل_ملاحظات_الطلاب.xlsx',
}) {
  const studentNumberMap = new Map(
    students.map((s) => [s.id, s.studentNumber || '—'])
  );

  const Workbook = getWorkbookConstructor();
  const workbook = new Workbook();
  workbook.creator = 'مدرسة الجشة المتوسطة';
  workbook.created = new Date();

  const ws = workbook.addWorksheet('سجل الملاحظات', {
    views: [{ rightToLeft: true }],
  });

  // تعريف عرض الأعمدة الـ 10
  ws.columns = [
    { key: 'index', width: 7 },
    { key: 'datetime', width: 26 },
    { key: 'studentNumber', width: 17 },
    { key: 'studentName', width: 31 },
    { key: 'className', width: 19 },
    { key: 'subject', width: 24 },
    { key: 'noteType', width: 22 },
    { key: 'details', width: 44 },
    { key: 'teacher', width: 25 },
    { key: 'whatsapp', width: 20 },
  ];

  const totalCount = records.length;
  const whatsappSentCount = records.filter((r) => Boolean(r.whatsappSent)).length;
  const positiveCount = records.filter((r) =>
    (r.quickNotes || []).includes('positive_behavior')
  ).length;
  const exportTime = formatExportTimestamp(new Date());

  // الصف 1 (مدمج A1:J1)
  ws.mergeCells('A1:J1');
  const row1 = ws.getRow(1);
  row1.height = 36;
  const cellA1 = ws.getCell('A1');
  cellA1.value = 'مدرسة الجشة المتوسطة — سجل متابعة الواجبات والسلوك الصفي';
  cellA1.font = {
    name: 'Tajawal',
    size: 16,
    bold: true,
    color: { argb: 'FFFFFFFF' },
  };
  cellA1.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF123B5D' },
  };
  cellA1.alignment = { vertical: 'middle', horizontal: 'center' };

  // الصف 2 (مدمج A2:J2)
  ws.mergeCells('A2:J2');
  const row2 = ws.getRow(2);
  row2.height = 26;
  const cellA2 = ws.getCell('A2');
  cellA2.value = `تاريخ التصدير: ${exportTime}   |   إجمالي الملاحظات: ${totalCount}   |   إشعارات واتساب المرسلة: ${whatsappSentCount}   |   سلوك إيجابي متميز: ${positiveCount}`;
  cellA2.font = {
    name: 'Tajawal',
    size: 11,
    bold: false,
    color: { argb: 'FFFFFFFF' },
  };
  cellA2.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF176B87' },
  };
  cellA2.alignment = { vertical: 'middle', horizontal: 'center' };

  // الصف 3 (مدمج A3:J3) - صف فاصل فارغ
  ws.mergeCells('A3:J3');
  const row3 = ws.getRow(3);
  row3.height = 10;
  const cellA3 = ws.getCell('A3');
  cellA3.value = '';
  cellA3.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8FAFC' },
  };

  // الصف 4 (ترويسة الجدول - 10 أعمدة)
  const headers = [
    'م',
    'التاريخ والوقت',
    'رقم الطالب',
    'اسم الطالب',
    'الفصل',
    'المادة',
    'نوع الملاحظة',
    'التفاصيل',
    'المعلم',
    'حالة إشعار واتساب',
  ];
  const headerRow = ws.getRow(4);
  headerRow.height = 28;
  headers.forEach((title, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = title;
    cell.font = {
      name: 'Tajawal',
      size: 11.5,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E4D6B' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    cell.border = THIN_BORDER;
  });

  // صفوف البيانات (من الصف 5 فصاعداً)
  records.forEach((rec, index) => {
    const rowNumber = 5 + index;
    const row = ws.getRow(rowNumber);
    row.height = 26;

    const noteLabels = (rec.quickNotes || []).map(getQuickNoteLabel);
    const noteTypeText =
      noteLabels.length > 0
        ? noteLabels.join('، ')
        : getStatusMeta(rec.status).label;
    const isPositive = (rec.quickNotes || []).includes('positive_behavior');
    const isSent = Boolean(rec.whatsappSent);
    const studentNum =
      rec.studentNumber || studentNumberMap.get(rec.studentId) || '—';

    const values = [
      index + 1,
      rec.updatedAt ? formatExportTimestamp(rec.updatedAt) : rec.date || '—',
      studentNum,
      rec.studentName || '—',
      rec.className || '—',
      rec.subject || '—',
      noteTypeText,
      rec.customNote || '—',
      rec.teacherName || '—',
      isSent ? 'تم الإرسال ✓' : 'لم يُرسل',
    ];

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.border = THIN_BORDER;
      cell.font = {
        name: 'Tajawal',
        size: 10.5,
        color: { argb: 'FF1E293B' },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colIdx === 3 || colIdx === 7 ? 'right' : 'center',
        wrapText: colIdx === 7,
      };

      if (index % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        };
      }

      // عمود م
      if (colIdx === 0) {
        cell.font = {
          name: 'Tajawal',
          size: 10.5,
          bold: true,
          color: { argb: 'FF59697A' },
        };
      }

      // عمود اسم الطالب
      if (colIdx === 3) {
        cell.font = {
          name: 'Tajawal',
          size: 11,
          bold: true,
          color: { argb: 'FF123B5D' },
        };
      }

      // عمود نوع الملاحظة (شارة ملونة)
      if (colIdx === 6) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isPositive ? 'FFDCFCE7' : 'FFE0F2FE' },
        };
        cell.font = {
          name: 'Tajawal',
          size: 10.5,
          bold: true,
          color: { argb: isPositive ? 'FF166534' : 'FF075985' },
        };
      }

      // عمود حالة إشعار واتساب
      if (colIdx === 9) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isSent ? 'FFDCFCE7' : 'FFF1F5F9' },
        };
        cell.font = {
          name: 'Tajawal',
          size: 10.5,
          bold: true,
          color: { argb: isSent ? 'FF166534' : 'FF475569' },
        };
      }
    });
  });

  // الصف الأخير (تذييل مدمج A:J)
  const footerRowNum = 5 + records.length;
  ws.mergeCells(`A${footerRowNum}:J${footerRowNum}`);
  const footerRow = ws.getRow(footerRowNum);
  footerRow.height = 24;
  const footerCell = ws.getCell(`A${footerRowNum}`);
  footerCell.value = `إجمالي السجلات المصدّرة: ${totalCount} ملاحظة   ·   مدرسة الجشة المتوسطة — بوابة متابعة الطلاب`;
  footerCell.font = {
    name: 'Tajawal',
    size: 10.5,
    bold: true,
    color: { argb: 'FF123B5D' },
  };
  footerCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F5F9' },
  };
  footerCell.alignment = { vertical: 'middle', horizontal: 'center' };
  footerCell.border = THIN_BORDER;

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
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
