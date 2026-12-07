import { useState } from 'react';
import {
  Bell,
  BellRing,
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
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  triggerTestDesktopAlert,
} from '../../services/notifications';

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
  const [notifPerm, setNotifPerm] = useState(getBrowserNotificationPermission);

  const handleEnableNotifications = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifPerm(res);
  };

  const handleTestNotification = async () => {
    const res = await triggerTestDesktopAlert();
    setNotifPerm(res);
    if (res === 'denied') {
      window.alert(
        'تم حظر الإشعارات في المتصفح. يرجى السماح بالإشعارات من إعدادات الموقع بجانب شريط العنوان.'
      );
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FAF8F3] text-[#15445a] flex flex-col">
      {/* الشريط العلوي */}
      <header
        className="no-print sticky top-0 z-30 w-full bg-[#15445a] text-white shadow-md"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div
          className="w-full max-w-none lg:max-w-7xl mx-auto py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0"
          style={{
            paddingLeft: 'max(1rem, env(safe-area-inset-left))',
            paddingRight: 'max(1rem, env(safe-area-inset-right))',
          }}
        >
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#c1b48a]/40 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#c1b48a]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                  نظام المتابعة اليومية
                </h1>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-white/85 mt-0.5 break-words">
                  {isSystemAdmin ? (
                    <span className="font-bold text-[#FAF8F3] break-words">
                      الموجه الطلابي: {user?.name}
                    </span>
                  ) : (
                    <>
                      <span className="font-bold break-words">{user?.name}</span>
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

            {/* زر الخروج على الجوال للمعلمين العاديين فقط */}
            {!canAccessAdmin && (
              <button
                type="button"
                onClick={logout}
                title="تسجيل الخروج"
                className="sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-bold transition shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج</span>
              </button>
            )}
          </div>

          <div
            className={
              canAccessAdmin
                ? 'grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto'
                : 'hidden sm:flex sm:items-center gap-2'
            }
          >
            {/* أزرار تفعيل واختبار إشعارات سطح المكتب لحسابات الإدارة والوكيل */}
            {canAccessAdmin && (
              <>
                {notifPerm === 'granted' ? (
                  <span
                    title="إشعارات سطح المكتب مفعّلة"
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-xl bg-[#07a869]/20 border border-[#07a869]/50 text-[#FAF8F3] text-xs font-bold"
                  >
                    <Bell className="w-4 h-4 text-[#07a869] shrink-0" />
                    <span className="hidden md:inline">التنبيهات مفعّلة</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition"
                  >
                    <Bell className="w-4 h-4 shrink-0" />
                    <span>تفعيل التنبيهات</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTestNotification}
                  title="إطلاق إشعار تجريبي مع الصوت"
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold transition"
                >
                  <BellRing className="w-4 h-4 text-[#c1b48a] shrink-0" />
                  <span>اختبار التنبيه</span>
                </button>
              </>
            )}

            {/* أزرار الإدارة الكاملة (للموجه الطلابي فقط) */}
            {isSystemAdmin && (
              <>
                <button
                  type="button"
                  onClick={onOpenAddStudent}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-[#19a9a6] hover:bg-[#158f8c] text-white text-xs font-bold shadow-sm transition"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>إضافة طالب</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold shadow-sm transition"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>استيراد طلاب (Excel)</span>
                </button>
                <button
                  type="button"
                  onClick={downloadSampleExcelTemplate}
                  title="تحميل نموذج Excel"
                  aria-label="تحميل نموذج Excel"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[#c1b48a] hover:text-white border border-[#c1b48a]/40 text-xs font-bold transition"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">نموذج Excel</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={logout}
              title="تسجيل الخروج"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-bold transition"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* شريط التبويب بين لوحة المتابعة وشاشة الرصد */}
        {canAccessAdmin && (
          <div className="w-full bg-[#0f3445] border-t border-white/10">
            <div
              className="w-full max-w-none lg:max-w-7xl mx-auto grid grid-cols-2 sm:flex gap-2 py-1.5 min-w-0"
              style={{
                paddingLeft: 'max(1rem, env(safe-area-inset-left))',
                paddingRight: 'max(1rem, env(safe-area-inset-right))',
              }}
            >
              <button
                type="button"
                onClick={() => onTabChange('admin')}
                className={`inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                  activeTab === 'admin'
                    ? 'bg-[#FAF8F3] text-[#15445a] shadow-sm'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-[#19a9a6] shrink-0" />
                <span className="truncate">لوحة الإدارة والتوجيه</span>
              </button>
              <button
                type="button"
                onClick={() => onTabChange('teacher')}
                className={`inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                  activeTab === 'teacher'
                    ? 'bg-[#FAF8F3] text-[#15445a] shadow-sm'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <ClipboardCheck className="w-4 h-4 text-[#07a869] shrink-0" />
                <span className="truncate">شاشة الرصد السريع</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* المحتوى الرئيسي */}
      <main
        className="flex-1 w-full max-w-none lg:max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 min-w-0"
        style={{
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        {children}
      </main>

      {/* تذييل الصفحة */}
      <footer className="no-print w-full border-t border-[#15445a]/10 bg-white/60 py-3 px-4 text-center text-xs font-bold text-[#15445a]/75">
        إعداد الموجه الطلابي:{' '}
        <span className="text-[#15445a] font-extrabold">عبدالهادي المحسن</span>
      </footer>
    </div>
  );
}
