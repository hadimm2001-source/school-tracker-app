let sharedAudioCtx = null;
let audioUnlockBound = false;

function getOrCreateAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext || null;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function unlockAudioContext() {
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // تجاهل أي قيود في المتصفح
  }
}

export function initAudioContextOnFirstInteraction() {
  if (typeof window === 'undefined' || audioUnlockBound) return;
  audioUnlockBound = true;

  const handleFirstInteraction = () => {
    unlockAudioContext();
    window.removeEventListener('pointerdown', handleFirstInteraction);
    window.removeEventListener('keydown', handleFirstInteraction);
  };

  window.addEventListener('pointerdown', handleFirstInteraction, {
    passive: true,
  });
  window.addEventListener('keydown', handleFirstInteraction, { passive: true });
}

export function playGentleAlertChime() {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.03);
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
    playTone(880.0, 0.14, 0.34); // A5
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
  unlockAudioContext();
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
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  if (Notification.permission !== 'granted') return null;

  try {
    const notification = new Notification(title, {
      body,
      dir: 'rtl',
      lang: 'ar',
      icon: './icon-192.png',
      tag: tag || `record_${Date.now()}`,
      requireInteraction: false,
    });

    notification.onclick = () => {
      try {
        window.focus();
      } finally {
        notification.close();
      }
    };

    return notification;
  } catch {
    return null;
  }
}

export async function triggerTestDesktopAlert() {
  unlockAudioContext();
  let perm = getBrowserNotificationPermission();
  if (perm === 'default') {
    perm = await requestBrowserNotificationPermission();
  }

  playGentleAlertChime();

  if (perm === 'granted') {
    showBrowserNotification({
      title: 'رصد جديد - تنبيه تجريبي',
      body: 'الطالب: طالب تجريبي (الأول متوسط - أ) | المعلم: تجربة النظام',
      tag: `test_alert_${Date.now()}`,
    });
  }

  return perm;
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
