import { useMemo } from 'react';
import {
  AlertTriangle,
  BookX,
  Clock3,
  TrendingUp,
} from 'lucide-react';
import { BentoCard } from '../layout/BentoCard';

function getTopStudents(records, predicate, limit = 3) {
  const counts = new Map();
  records.forEach((r) => {
    if (!predicate(r)) return;
    const prev = counts.get(r.studentId) || {
      studentId: r.studentId,
      studentName: r.studentName,
      className: r.className,
      count: 0,
    };
    prev.count += 1;
    counts.set(r.studentId, prev);
  });
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function SmartStatsBento({ records, totalStudents }) {
  const stats = useMemo(() => {
    const present = records.filter((r) => r.status === 'present').length;
    const absent = records.filter((r) => r.status === 'absent').length;
    const late = records.filter((r) => r.status === 'late').length;
    const escaped = records.filter((r) => r.status === 'escaped').length;

    const topLate = getTopStudents(records, (r) => r.status === 'late');
    const topEscaped = getTopStudents(records, (r) => r.status === 'escaped');
    const topHomework = getTopStudents(records, (r) =>
      (r.quickNotes || []).includes('no_homework')
    );

    return {
      present,
      absent,
      late,
      escaped,
      topLate,
      topEscaped,
      topHomework,
    };
  }, [records]);

  const renderTopList = (items, emptyText, badgeColor) => {
    if (!items.length) {
      return <p className="text-xs text-[#15445a]/50 mt-2">{emptyText}</p>;
    }
    return (
      <ul className="mt-2.5 space-y-1.5">
        {items.map((item) => (
          <li
            key={item.studentId}
            className="flex items-center justify-between gap-2 text-xs bg-[#FAF8F3] px-2.5 py-1.5 rounded-xl"
          >
            <div className="truncate">
              <span className="font-bold text-[#15445a]">{item.studentName}</span>
              <span className="text-[#15445a]/60 mr-1.5">({item.className})</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full font-extrabold shrink-0 ${badgeColor}`}
            >
              {item.count} مرات
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* بطاقة الملخص العام */}
      <BentoCard accent="navy">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#15445a]/70">
            إجمالي السجلات المعروضة
          </span>
          <TrendingUp className="w-4 h-4 text-[#19a9a6]" />
        </div>
        <div className="text-2xl font-extrabold text-[#15445a] mt-1">
          {records.length}
          <span className="text-xs font-medium text-[#15445a]/60 mr-1.5">
            من أصل {totalStudents} طالب
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 mt-3 text-center text-[11px] font-bold">
          <div className="rounded-lg bg-[#07a869]/12 text-[#07a869] py-1">
            {stats.present} حاضر
          </div>
          <div className="rounded-lg bg-rose-50 text-rose-700 py-1">
            {stats.absent} غائب
          </div>
          <div className="rounded-lg bg-amber-50 text-amber-800 py-1">
            {stats.late} تأخر
          </div>
          <div className="rounded-lg bg-red-100 text-red-900 py-1">
            {stats.escaped} هروب
          </div>
        </div>
      </BentoCard>

      {/* أكثر الطلاب تكراراً للتأخر */}
      <BentoCard accent="gold">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#15445a]">
            الأكثر تكراراً للتأخر
          </span>
          <Clock3 className="w-4 h-4 text-amber-600" />
        </div>
        {renderTopList(
          stats.topLate,
          'لا توجد حالات تأخر متكررة',
          'bg-amber-100 text-amber-800'
        )}
      </BentoCard>

      {/* أكثر الطلاب تكراراً للهروب */}
      <BentoCard accent="teal">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#15445a]">
            الأكثر تكراراً للهروب
          </span>
          <AlertTriangle className="w-4 h-4 text-red-700" />
        </div>
        {renderTopList(
          stats.topEscaped,
          'لا توجد حالات هروب مسجلة',
          'bg-red-100 text-red-800'
        )}
      </BentoCard>

      {/* أكثر الطلاب نقصاً للواجبات */}
      <BentoCard accent="emerald">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#15445a]">
            الأكثر نقصاً للواجبات
          </span>
          <BookX className="w-4 h-4 text-[#15445a]" />
        </div>
        {renderTopList(
          stats.topHomework,
          'لا توجد ملاحظات واجبات',
          'bg-[#15445a]/10 text-[#15445a]'
        )}
      </BentoCard>
    </div>
  );
}
