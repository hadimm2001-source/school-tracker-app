export function playGentleAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext || window.webkitAudioContext || null;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + startOffset + duration
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    };

    playTone(587.33, 0, 0.22); // D5
    playTone(880.0, 0.14, 0.32); // A5

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // تجاهل قيود التشغيل التلقائي للصوت في المتصفح
  }
}

export function getBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showBrowserNotification({ title, body, tag }) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    new Notification(title, {
      body,
      dir: 'rtl',
      lang: 'ar',
      tag: tag || 'vp-referral',
    });
  } catch {
    // تجاهل أخطاء إشعارات المتصفح في البيئات المقيدة
  }
}

const DEFAULT_DOCUMENT_TITLE = 'نظام المتابعة اليومية - مدرسة الجشة المتوسطة';

export function updateAppBadgeAndTitle(pendingCount) {
  const count = Number(pendingCount) || 0;
  try {
    if (count > 0) {
      if ('setAppBadge' in navigator) {
        Promise.resolve(navigator.setAppBadge(count)).catch(() => {});
      }
      document.title = `(${count}) نظام المتابعة اليومية`;
    } else {
      if ('clearAppBadge' in navigator) {
        Promise.resolve(navigator.clearAppBadge()).catch(() => {});
      }
      document.title = DEFAULT_DOCUMENT_TITLE;
    }
  } catch {
    // تجاهل في المتصفحات التي لا تدعم Badging API
  }
}
