import { useState } from 'react';
import { CheckCircle2, UserPlus, X } from 'lucide-react';
import { addSingleStudent } from '../../services/dataService';
import { normalizeSaudiPhone } from '../../services/whatsapp';

function slugifyClassId(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^\w\u0600-\u06FF-]/g, '');
}

export function AddStudentModal({ isOpen, onClose, classes = [], students = [] }) {
  const [studentNumber, setStudentNumber] = useState('');
  const [name, setName] = useState('');
  const [selectedClassId, setSelectedClassId] = useState(
    () => (classes.length > 0 ? classes[0].id : '__new__')
  );
  const [newClassName, setNewClassName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const isCreatingNewClass = classes.length === 0 || selectedClassId === '__new__';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedNum = studentNumber.trim();
    const trimmedName = name.trim();
    if (!trimmedNum) {
      setError('يرجى إدخال رقم الطالب.');
      return;
    }
    if (!trimmedName) {
      setError('يرجى إدخال اسم الطالب الكامل.');
      return;
    }

    const duplicate = students.some(
      (s) => String(s.studentNumber || '').trim() === trimmedNum
    );
    if (duplicate) {
      setError(`رقم الطالب (${trimmedNum}) مسجل مسبقاً لطالب آخر.`);
      return;
    }

    let classObj = null;
    let finalClassId = '';
    let finalClassName = '';

    if (isCreatingNewClass) {
      const trimmedClass = newClassName.trim();
      if (!trimmedClass) {
        setError('يرجى كتابة اسم الفصل الجديد.');
        return;
      }
      const existingByName = classes.find(
        (c) => c.name.trim() === trimmedClass
      );
      if (existingByName) {
        finalClassId = existingByName.id;
        finalClassName = existingByName.name;
      } else {
        finalClassId = `cls_${slugifyClassId(trimmedClass) || Date.now()}`;
        finalClassName = trimmedClass;
        classObj = {
          id: finalClassId,
          name: finalClassName,
          grade: finalClassName.split('-')[0]?.trim() || finalClassName,
          academicYear: '1448هـ',
        };
      }
    } else {
      const found = classes.find((c) => c.id === selectedClassId);
      if (!found) {
        setError('يرجى اختيار الفصل الدراسي.');
        return;
      }
      finalClassId = found.id;
      finalClassName = found.name;
    }

    const normalizedPhone = normalizeSaudiPhone(guardianPhone);

    setSaving(true);
    try {
      await addSingleStudent(
        {
          id: `stu_${slugifyClassId(trimmedNum) || Date.now()}`,
          studentNumber: trimmedNum,
          name: trimmedName,
          classId: finalClassId,
          className: finalClassName,
          guardianName: 'ولي الأمر',
          guardianPhone: normalizedPhone,
        },
        classObj
      );
      setStudentNumber('');
      setName('');
      setNewClassName('');
      setGuardianPhone('');
      onClose();
    } catch (err) {
      setError(err?.message || 'حدث خطأ أثناء حفظ بيانات الطالب.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#15445a]/50 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
    >
      <div className="bg-white rounded-2xl border border-[#15445a]/15 max-w-md w-full p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-extrabold text-[#15445a] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#19a9a6]" />
            إضافة طالب جديد
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[#FAF8F3] text-[#15445a]/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[#15445a] mb-1">
              رقم الطالب <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={studentNumber}
              onChange={(e) => setStudentNumber(e.target.value)}
              placeholder="مثال: 1161206790"
              className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-sm focus:outline-none focus:border-[#19a9a6]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#15445a] mb-1">
              اسم الطالب الكامل <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="الاسم الرباعي للطالب"
              className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-sm focus:outline-none focus:border-[#19a9a6]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#15445a] mb-1">
              الفصل <span className="text-rose-600">*</span>
            </label>
            {classes.length > 0 && (
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-sm font-bold text-[#15445a] focus:outline-none focus:border-[#19a9a6] mb-2"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value="__new__">+ إضافة فصل جديد...</option>
              </select>
            )}

            {isCreatingNewClass && (
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="اكتب اسم الفصل الجديد (مثال: اول متوسط-أ)"
                className="w-full px-3 py-2 rounded-xl border border-[#19a9a6]/50 bg-white text-sm focus:outline-none focus:border-[#19a9a6]"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#15445a] mb-1">
              رقم جوال ولي الأمر (واتساب)
            </label>
            <input
              type="tel"
              dir="ltr"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="9665xxxxxxxx أو 05xxxxxxxx"
              className="w-full px-3 py-2 rounded-xl border border-[#15445a]/20 bg-[#FAF8F3]/60 text-sm text-right focus:outline-none focus:border-[#19a9a6]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#15445a]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#15445a]/20 text-xs font-bold text-[#15445a] hover:bg-[#FAF8F3]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : 'حفظ الطالب'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
