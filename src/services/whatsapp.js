import {
  getArabicDayName,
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

export function resolveWhatsAppSignature(currentUser) {
  if (
    currentUser?.uid === 't_19' ||
    currentUser?.subject === 'وكيل الطلابي'
  ) {
    return 'وكيل الشؤون الطلابية: أ. سلمان علي المشاري';
  }
  return 'الموجه الطلابي: أ. عبدالهادي بن محمد المحسن';
}

export function buildWhatsAppLink(record, options = {}) {
  const phone = normalizeSaudiPhone(record.guardianPhone);
  const studentName = record.studentName || '';
  const className = record.className || 'غير محدد';
  const date = record.date || '';
  const dayName = getArabicDayName(date);
  const subject = record.subject || 'غير محددة';
  const period = getPeriodLabel(record.period);
  const statusLabel = getStatusMeta(record.status).label;
  const notesList = (record.quickNotes || []).map(getQuickNoteLabel);
  const noteType = notesList.length > 0 ? notesList.join('، ') : statusLabel;
  const details = record.customNote ? record.customNote.trim() : '';
  const senderSignature =
    options.senderSignature || resolveWhatsAppSignature(options.currentUser);

  const lines = [
    'السلام عليكم ورحمة الله وبركاته،،',
    `ولي أمر الطالب الفاضل: ${studentName} — الصف: ${className}`,
    '',
    'نحيطكم علماً بما تم رصده خلال المتابعة اليومية في مدرسة الجشة المتوسطة:',
    `• اليوم والتاريخ: ${dayName}، ${date}`,
    `• المادة / الحصة: ${subject} — ${period}`,
    `• نوع الملاحظة: ${noteType}`,
  ];

  if (details) {
    lines.push(`• التفاصيل: ${details}`);
  }

  lines.push(
    '',
    'نأمل منكم التكرم بمتابعة ابننا والتعاون معنا لما فيه مصلحته وتفوقه الدراسي، وشاكرين لكم حسن تواصلكم وتعاونكم الدائم.',
    '',
    'مع خالص التحية،',
    senderSignature,
    'مدرسة الجشة المتوسطة'
  );

  const text = encodeURIComponent(lines.join('\n'));
  return phone
    ? `https://wa.me/${phone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
