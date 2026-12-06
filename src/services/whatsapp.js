import {
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
} from '../constants/tracking';

export function toEnglishDigits(input) {
  return String(input || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
}

export function normalizeSaudiPhone(phone) {
  if (!phone) return '';
  let digits = toEnglishDigits(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('05') && digits.length === 10) {
    digits = `966${digits.slice(1)}`;
  } else if (digits.startsWith('5') && digits.length === 9) {
    digits = `966${digits}`;
  }
  return digits;
}

export function extractLast9Digits(phone) {
  const digits = toEnglishDigits(phone).replace(/\D/g, '');
  if (digits.length < 9) return '';
  const last9 = digits.slice(-9);
  return last9.startsWith('5') ? last9 : '';
}

export function buildWhatsAppLink(record, options = {}) {
  const phone = normalizeSaudiPhone(record.guardianPhone);
  const statusLabel = getStatusMeta(record.status).label;
  const periodLabel = getPeriodLabel(record.period);
  const notesList = (record.quickNotes || []).map(getQuickNoteLabel);

  const primaryObservation =
    notesList.length > 0 ? notesList.join('، ') : statusLabel;
  const detailsText =
    record.customNote && record.customNote.trim()
      ? ` — ${record.customNote.trim()}`
      : '';
  const recordedCase = `${primaryObservation}${detailsText}`;
  const senderFooter =
    options.senderTitle || 'إدارة مدرسة الجشة المتوسطة';

  const lines = [
    'السلام عليكم ورحمة الله وبركاته،',
    '',
    `ولي أمر الطالب: *${record.studentName || ''}*`,
    '',
    'نود إشعاركم بأنه تمت متابعة ابنكم في مدرسة الجشة المتوسطة، وذلك وفق البيانات التالية:',
    '',
    `- *الصف والفصل:* ${record.className || 'غير محدد'}`,
    `- *التاريخ:* ${record.date || ''}`,
    `- *الحصة الدراسية:* ${periodLabel}`,
    `- *المادة:* ${record.subject || 'غير محددة'}`,
    `- *الحالة المسجلة:* ${recordedCase}`,
    '',
    'نأمل منكم الاطلاع على الإشعار، والتعاون مع المدرسة في متابعة ابنكم وتعزيز التزامه الدراسي والسلوكي؛ بما يسهم في تحسين مستواه وتحقيق الأهداف التربوية والتعليمية المنشودة.',
    '',
    'شاكرين لكم حسن تعاونكم واهتمامكم.',
    '',
    `*${senderFooter}*`,
  ];

  const text = encodeURIComponent(lines.join('\n'));
  return phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
