import {
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  ROLE_LABELS,
  canManageGuardianNotifications,
} from '../../constants/tracking';
import { downloadSampleExcelTemplate } from '../../services/importExport';

export function AppShell({
  activeTab,
  onTabChange,
  onOpenImport,
  onOpenAddStudent,
  children,
}) {
  const { user, logout } = useAuth();

  const isSystemAdmin = user?.role === 'admin';
  const canAccessAdmin = canManageGuardianNotifications(user);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#15445a] flex flex-col">
      {/* الشريط العلوي */}
      <header className="no-print sticky top-0 z-30 bg-[#15445a] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#c1b48a]/40 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#c1b48a]" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold leading-tight">
                نظام المتابعة اليومية
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/85 mt-0.5">
                {isSystemAdmin ? (
                  <span className="font-bold text-[#FAF8F3]">
                    الموجه الطلابي: {user?.name}
                  </span>
                ) : (
                  <>
                    <span className="font-bold">{user?.name}</span>
                    <span className="text-[#c1b48a]">•</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#FAF8F3] font-medium">
                      {ROLE_LABELS[user?.role] || 'مستخدم'}
                      {user?.role === 'teacher' && user?.subject
                        ? ` (${user.subject})`
                        : ''}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* أزرار الإدارة الكاملة (للموجه الطلابي فقط) */}
            {isSystemAdmin && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={onOpenAddStudent}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#19a9a6] hover:bg-[#158f8c] text-white text-xs font-bold shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة طالب</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold shadow-sm transition"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>استيراد طلاب (Excel)</span>
                </button>
                <button
                  type="button"
                  onClick={downloadSampleExcelTemplate}
                  title="تحميل نموذج Excel"
                  aria-label="تحميل نموذج Excel"
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[#c1b48a] hover:text-white border border-[#c1b48a]/40 transition"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={logout}
              title="تسجيل الخروج"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-bold transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* شريط التبويب بين لوحة المتابعة وشاشة الرصد */}
        {canAccessAdmin && (
          <div className="bg-[#0f3445] border-t border-white/10">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 flex gap-2 py-1.5">
              <button
                type="button"
                onClick={() => onTabChange('admin')}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-bold transition ${
                  activeTab === 'admin'
                    ? 'bg-[#FAF8F3] text-[#15445a] shadow-sm'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-[#19a9a6]" />
                لوحة الإدارة والتوجيه
              </button>
              <button
                type="button"
                onClick={() => onTabChange('teacher')}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-bold transition ${
                  activeTab === 'teacher'
                    ? 'bg-[#FAF8F3] text-[#15445a] shadow-sm'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <ClipboardCheck className="w-4 h-4 text-[#07a869]" />
                شاشة الرصد السريع
              </button>
            </div>
          </div>
        )}
      </header>

      {/* المحتوى الرئيسي */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {children}
      </main>
    </div>
  );
}
