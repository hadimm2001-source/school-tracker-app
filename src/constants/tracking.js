export const STATUS_OPTIONS = [
  {
    id: 'present',
    label: 'حاضر',
    shortLabel: 'حاضر',
    bgClass: 'bg-[#07a869] text-white border-[#07a869]',
    pillClass: 'bg-[#07a869]/12 text-[#07a869] border-[#07a869]/30',
    dotClass: 'bg-[#07a869]',
  },
  {
    id: 'absent',
    label: 'غائب',
    shortLabel: 'غائب',
    bgClass: 'bg-rose-600 text-white border-rose-600',
    pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-600',
  },
  {
    id: 'late',
    label: 'متأخر عن الحصة',
    shortLabel: 'متأخر',
    bgClass: 'bg-amber-500 text-white border-amber-500',
    pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'escaped',
    label: 'هروب من الحصة',
    shortLabel: 'هروب',
    bgClass: 'bg-red-800 text-white border-red-800',
    pillClass: 'bg-red-100 text-red-900 border-red-300',
    dotClass: 'bg-red-800',
  },
];

export const QUICK_NOTE_OPTIONS = [
  { id: 'no_homework', label: 'عدم حل الواجب' },
  { id: 'no_book_notebook', label: 'عدم إحضار الكتاب أو الدفتر' },
  { id: 'no_activity', label: 'عدم أداء النشاط' },
  { id: 'no_attention', label: 'عدم الانتباه أثناء الشرح' },
  { id: 'excessive_talking', label: 'كثرة الحديث أثناء الحصة' },
  { id: 'disturbing_peers', label: 'إزعاج الزملاء' },
  { id: 'not_following_instructions', label: 'عدم الالتزام بتعليمات المعلم' },
  { id: 'no_participation', label: 'عدم المشاركة الصفية' },
  { id: 'positive_behavior', label: 'سلوك إيجابي متميز' },
  { id: 'other_note', label: 'ملاحظة أخرى' },
];

export const DEFAULT_TEACHERS = [
  { uid: 't_01', name: 'يوسف مكي العطية', phone: '0505890712', subject: 'اللغة العربية', role: 'teacher', active: true },
  { uid: 't_02', name: 'علي بن حسن النجيدي', phone: '0504924304', subject: 'اللغة العربية', role: 'teacher', active: true },
  { uid: 't_03', name: 'علي بن عبدالله الشبيب', phone: '0506831336', subject: 'اللغة العربية', role: 'teacher', active: true },
  { uid: 't_04', name: 'علي بن عبدالله الياسين', phone: '0506905632', subject: 'رياضيات', role: 'teacher', active: true },
  { uid: 't_05', name: 'حسين معتوق البوسعد', phone: '0548565222', subject: 'رياضيات', role: 'teacher', active: true },
  { uid: 't_06', name: 'أحمد بن علي المطاوعة', phone: '0504828317', subject: 'علوم', role: 'teacher', active: true },
  { uid: 't_07', name: 'جعفر بن جاسم بوخمسين', phone: '0504852580', subject: 'علوم', role: 'teacher', active: true },
  { uid: 't_08', name: 'مرتضى بن عبدالرزاق العيد', phone: '0548004487', subject: 'انجليزي', role: 'teacher', active: true },
  { uid: 't_09', name: 'أحمد بن جابر البخيت', phone: '0506933657', subject: 'انجليزي', role: 'teacher', active: true },
  { uid: 't_10', name: 'سماح بن محمد السلطان', phone: '0505913726', subject: 'اجتماعيات', role: 'teacher', active: true },
  { uid: 't_11', name: 'محمد بن عبدالله الصالح', phone: '0506932747', subject: 'اجتماعيات', role: 'teacher', active: true },
  { uid: 't_12', name: 'حمد محمد الصايل', phone: '0562229388', subject: 'اسلاميات', role: 'teacher', active: true },
  { uid: 't_13', name: 'وليد خليفة الحجرف', phone: '0541441234', subject: 'اسلاميات', role: 'teacher', active: true },
  { uid: 't_14', name: 'عبدالرحيم محمد الجمعان', phone: '0558454281', subject: 'فنية', role: 'teacher', active: true },
  { uid: 't_15', name: 'محمد مبارك العياده', phone: '0505935294', subject: 'مهارات رقمية', role: 'teacher', active: true },
  { uid: 't_16', name: 'صادق عمران الأحمد', phone: '0546849408', subject: 'رياضيات', role: 'teacher', active: true },
  { uid: 't_17', name: 'عبدالله محمد الخوفي', phone: '0501766663', subject: 'اسلاميات', role: 'teacher', active: true },
  { uid: 't_18', name: 'فيصل عبدالله الحويل', phone: '0544005449', subject: 'اسلاميات', role: 'teacher', active: true },
  { uid: 't_19', name: 'سلمان علي المشاري', phone: '0504934280', subject: 'وكيل الطلابي', role: 'teacher', active: true },
];

export const SCHOOL_ADMIN_ACCOUNT = {
  uid: 'school_admin_1',
  name: 'سلمان علي المشاري',
  phone: '0504934280',
  subject: 'إدارة المدرسة',
  role: 'school_admin',
  active: true,
};

export const COUNSELOR_ADMIN_ACCOUNT = {
  uid: 'counselor_admin_1',
  name: 'عبدالهادي بن محمد المحسن',
  subject: 'التوجيه الطلابي',
  role: 'admin',
  active: true,
};

export const COUNSELOR_PASSWORD = 'hadi@';

export const SUBJECT_OPTIONS = [
  'الرياضيات',
  'اللغة العربية',
  'العلوم',
  'الإنجليزي',
  'الاجتماعيات',
  'الإسلاميات',
  'الفنية',
  'المهارات الرقمية',
  'التفكير الناقد',
  'المهارات الحياتية والأسرية',
];

export const PERIOD_OPTIONS = [
  { value: 1, label: 'الحصة الأولى' },
  { value: 2, label: 'الحصة الثانية' },
  { value: 3, label: 'الحصة الثالثة' },
  { value: 4, label: 'الحصة الرابعة' },
  { value: 5, label: 'الحصة الخامسة' },
  { value: 6, label: 'الحصة السادسة' },
  { value: 7, label: 'الحصة السابعة' },
];

export const ROLE_LABELS = {
  teacher: 'معلم',
  school_admin: 'إدارة المدرسة',
  admin: 'الموجه الطلابي',
};

export function canManageGuardianNotifications(user) {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.role === 'school_admin' ||
    user.uid === 't_19' ||
    user.subject === 'وكيل الطلابي'
  );
}

export function matchSubjectOption(rawSubject) {
  const s = String(rawSubject || '').trim();
  if (!s) return SUBJECT_OPTIONS[0];
  const exact = SUBJECT_OPTIONS.find((opt) => opt === s);
  if (exact) return exact;
  const map = {
    رياضيات: 'الرياضيات',
    علوم: 'العلوم',
    انجليزي: 'الإنجليزي',
    إنجليزي: 'الإنجليزي',
    اجتماعيات: 'الاجتماعيات',
    اسلاميات: 'الإسلاميات',
    إسلاميات: 'الإسلاميات',
    فنية: 'الفنية',
    'مهارات رقمية': 'المهارات الرقمية',
  };
  return map[s] || SUBJECT_OPTIONS[0];
}

export function getStatusMeta(statusId) {
  return STATUS_OPTIONS.find((item) => item.id === statusId) || STATUS_OPTIONS[0];
}

export function getQuickNoteLabel(noteId) {
  if (noteId === 'no_book') return 'عدم إحضار الكتاب أو الدفتر';
  if (noteId === 'bad_behavior') return 'سلوك غير جيد';
  return QUICK_NOTE_OPTIONS.find((item) => item.id === noteId)?.label || noteId;
}

export function getPeriodLabel(periodNum) {
  return PERIOD_OPTIONS.find((p) => p.value === Number(periodNum))?.label || `الحصة ${periodNum}`;
}

export function getTodayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function getArabicDayName(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '—';
  const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
  return ARABIC_WEEKDAYS[localDate.getDay()] || '—';
}
