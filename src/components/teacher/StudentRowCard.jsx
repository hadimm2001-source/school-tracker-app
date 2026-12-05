import { useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  MessageSquarePlus,
  Save,
} from 'lucide-react';
import {
  QUICK_NOTE_OPTIONS,
  STATUS_OPTIONS,
} from '../../constants/tracking';
import { buildWhatsAppLink } from '../../services/whatsapp';

export function StudentRowCard({
  student,
  record,
  onSaveStatus,
  onToggleQuickNote,
  onSaveCustomNote,
  metaContext,
}) {
  const [noteOpen, setNoteOpen] = useState(Boolean(record?.customNote));
  const [noteDraft, setNoteDraft] = useState(record?.customNote || '');
  const [saving, setSaving] = useState(false);

  const currentStatus = record?.status || '';
  const currentQuickNotes = record?.quickNotes || [];

  const handleStatusClick = async (statusId) => {
    setSaving(true);
    try {
      await onSaveStatus(student, statusId);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickNoteClick = async (noteId) => {
    setSaving(true);
    try {
      await onToggleQuickNote(student, noteId);
    } finally {
      setSaving(false);
    }
  };

  const handleCustomNoteSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveCustomNote(student, noteDraft.trim());
    } finally {
      setSaving(false);
    }
  };

  const whatsappHref = buildWhatsAppLink({
    studentName: student.name,
    className: student.className || metaContext.className,
    guardianPhone: student.guardianPhone,
    date: metaContext.date,
    period: metaContext.period,
    subject: metaContext.subject,
    status: currentStatus || 'present',
    quickNotes: currentQuickNotes,
    customNote: noteDraft || record?.customNote || '',
  });

  return (
    <div className="rounded-2xl bg-white border border-[#15445a]/12 p-3.5 sm:p-4 shadow-sm transition hover:border-[#19a9a6]/40">
      {/* رأس بطاقة الطالب */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-[#15445a] text-sm sm:text-base">
              {student.name}
            </h3>
            {record && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#07a869] bg-[#07a869]/10 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                مرصود
              </span>
            )}
          </div>
          <p className="text-xs text-[#15445a]/60 mt-0.5">
            ولي الأمر: {student.guardianName || '—'} •{' '}
            <span dir="ltr">{student.guardianPhone || 'بدون رقم'}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            title="إرسال رسالة واتساب لولي الأمر"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#07a869]/12 hover:bg-[#07a869] text-[#07a869] hover:text-white text-xs font-bold transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">واتساب</span>
          </a>
          <button
            type="button"
            onClick={() => setNoteOpen((prev) => !prev)}
            title="إضافة ملاحظة نصية"
            className={`p-1.5 rounded-xl border text-xs transition ${
              noteOpen || record?.customNote
                ? 'bg-[#15445a] text-white border-[#15445a]'
                : 'bg-[#FAF8F3] text-[#15445a] border-[#15445a]/15 hover:border-[#19a9a6]'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* أزرار الحالة بضغطة واحدة */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        {STATUS_OPTIONS.map((opt) => {
          const isSelected = currentStatus === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={saving}
              onClick={() => handleStatusClick(opt.id)}
              className={`py-2 px-2.5 rounded-xl border text-xs sm:text-sm font-bold transition active:scale-[0.98] ${
                isSelected
                  ? `${opt.bgClass} shadow-sm`
                  : 'bg-[#FAF8F3] text-[#15445a] border-[#15445a]/15 hover:border-[#19a9a6]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* أزرار الملاحظات السريعة */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_NOTE_OPTIONS.map((note) => {
          const active = currentQuickNotes.includes(note.id);
          return (
            <button
              key={note.id}
              type="button"
              disabled={saving}
              onClick={() => handleQuickNoteClick(note.id)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                active
                  ? 'bg-[#c1b48a]/30 border-[#c1b48a] text-[#15445a] font-bold'
                  : 'bg-white border-[#15445a]/15 text-[#15445a]/75 hover:border-[#c1b48a]'
              }`}
            >
              {active ? '✓ ' : '+ '}
              {note.label}
            </button>
          );
        })}
      </div>

      {/* خانة الملاحظة النصية الاختيارية */}
      {noteOpen && (
        <form
          onSubmit={handleCustomNoteSubmit}
          className="mt-3 pt-3 border-t border-[#15445a]/10 flex gap-2"
        >
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="اكتب ملاحظة إضافية اختيارية لولي الأمر أو الإدارة..."
            className="flex-1 px-3 py-1.5 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-xs sm:text-sm focus:outline-none focus:border-[#19a9a6]"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#19a9a6] hover:bg-[#158f8c] text-white text-xs font-bold transition shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            حفظ
          </button>
        </form>
      )}
    </div>
  );
}
