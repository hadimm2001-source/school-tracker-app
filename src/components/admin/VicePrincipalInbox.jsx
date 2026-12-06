import { useMemo, useState } from 'react';
import { Bell, BellRing, CheckCheck, MessageCircle } from 'lucide-react';
import {
  getPeriodLabel,
  getQuickNoteLabel,
  getStatusMeta,
} from '../../constants/tracking';
import { saveDailyRecord } from '../../services/dataService';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from '../../services/notifications';
import { buildWhatsAppLink } from '../../services/whatsapp';
import { BentoCard } from '../layout/BentoCard';

export function VicePrincipalInbox({ records = [], currentUser }) {
  const [busyId, setBusyId] = useState('');
  const [notifPerm, setNotifPerm] = useState(getBrowserNotificationPermission);

  const handleEnableNotifications = async () => {
    const result = await requestBrowserNotificationPermission();
    setNotifPerm(result);
  };

  const pendingReferrals = useMemo(
    () => records.filter((r) => r.vpStatus === 'pending'),
    [records]
  );

  const handleNotifyGuardian = async (rec) => {
    const waUrl = buildWhatsAppLink(rec, { currentUser });
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    if (!rec.whatsappSent) {
      setBusyId(rec.id);
      try {
        await saveDailyRecord({
          ...rec,
          whatsappSent: true,
          whatsappSentAt: new Date().toISOString(),
        });
      } finally {
        setBusyId('');
      }
    }
  };

  const handleCloseReferral = async (rec) => {
    setBusyId(rec.id);
    try {
      await saveDailyRecord({
        ...rec,
        vpStatus: 'handled',
        vpHandledAt: new Date().toISOString(),
        vpHandledBy: currentUser?.name || 'وكيل المدرسة',
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <BentoCard accent="gold" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#15445a]">
              إشعارات محالة من المعلمين
            </h2>
            <p className="text-xs text-[#15445a]/65">
              الملاحظات المحالة للتواصل مع أولياء الأمور عبر إدارة المدرسة
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notifPerm === 'default' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#19a9a6]/15 hover:bg-[#19a9a6] text-[#15445a] hover:text-white border border-[#19a9a6]/40 text-xs font-bold transition"
            >
              <Bell className="w-3.5 h-3.5" />
              تفعيل تنبيهات المتصفح
            </button>
          )}
          {notifPerm === 'granted' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#07a869]/12 text-[#07a869] text-[11px] font-bold">
              <Bell className="w-3 h-3" />
              تنبيهات الخلفية مفعّلة ✓
            </span>
          )}
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              pendingReferrals.length > 0
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-[#07a869]/12 text-[#07a869]'
            }`}
          >
            {pendingReferrals.length > 0
              ? `${pendingReferrals.length} إشعار معلق`
              : 'لا توجد إشعارات معلقة'}
          </span>
        </div>
      </div>

      {pendingReferrals.length === 0 ? (
        <div className="rounded-xl bg-[#FAF8F3] border border-[#15445a]/10 py-4 px-4 text-center text-xs font-bold text-[#15445a]/65">
          تمت معالجة جميع الإشعارات المحالة من المعلمين.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[380px] overflow-y-auto pl-1">
          {pendingReferrals.map((rec) => {
            const notesList = (rec.quickNotes || []).map(getQuickNoteLabel);
            const statusLabel = getStatusMeta(rec.status).label;
            const isBusy = busyId === rec.id;

            return (
              <div
                key={rec.id}
                className="rounded-xl border border-[#c1b48a]/60 bg-[#FAF8F3] p-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
              >
                <div className="space-y-1.5 w-full min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-extrabold text-sm text-[#15445a] break-words">
                      {rec.studentName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#15445a]/15 text-[11px] font-bold text-[#15445a] break-words">
                      {rec.className || '—'}
                    </span>
                    {rec.whatsappSent && (
                      <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-[11px] font-bold">
                        تم إرسال واتساب ✓
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs min-w-0 break-words">
                    <span className="font-bold text-[#19a9a6] break-words">
                      نوع الملاحظة: {notesList.join('، ') || statusLabel}
                    </span>
                    <span className="text-[#15445a]/40 hidden sm:inline">•</span>
                    <span className="text-[#15445a]/80 break-words">
                      المادة: {rec.subject || '—'}
                    </span>
                    <span className="text-[#15445a]/40 hidden sm:inline">•</span>
                    <span className="text-[#15445a]/80 break-words">
                      المعلم: {rec.teacherName || '—'}
                    </span>
                  </div>

                  {rec.customNote && (
                    <p className="text-xs text-[#15445a]/85 bg-white/80 px-2.5 py-1.5 rounded-lg border border-[#15445a]/10 break-words">
                      {rec.customNote}
                    </p>
                  )}

                  <div className="text-[11px] text-[#15445a]/60 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 break-words">
                    <span>{rec.date}</span>
                    <span>•</span>
                    <span>{getPeriodLabel(rec.period)}</span>
                    <span>•</span>
                    <span>جوال ولي الأمر:</span>
                    <span dir="ltr">{rec.guardianPhone || 'غير مسجل'}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleNotifyGuardian(rec)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl bg-[#07a869] hover:bg-[#068d58] text-white text-xs font-bold transition disabled:opacity-50"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>إشعار ولي الأمر عبر واتساب</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleCloseReferral(rec)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl bg-[#15445a] hover:bg-[#103445] text-white text-xs font-bold transition disabled:opacity-50"
                  >
                    <CheckCheck className="w-4 h-4 shrink-0" />
                    <span>تم التواصل / إغلاق</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </BentoCard>
  );
}
