/**
 * Pure frontend domain guard helpers tested automatically in CI (closes Lab 7 Action / TD-02).
 */

export const CANCELLATION_CUTOFF_MS = 24 * 60 * 60 * 1000;

export function toLocalDateStr(d) {
  if (!d) return '';
  const dateObj = typeof d === 'string' ? new Date(d) : d;
  if (isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
}

export function isWithinCancellationCutoff(slotStart, nowMs = Date.now()) {
  if (!slotStart) return false;
  const startMs = new Date(slotStart).getTime();
  if (isNaN(startMs)) return false;
  return startMs - nowMs < CANCELLATION_CUTOFF_MS;
}

export function getAppointmentActionState(slotStart, nowMs = Date.now()) {
  if (!slotStart) return 'ACTIONABLE';
  const startMs = new Date(slotStart).getTime();
  if (isNaN(startMs)) return 'ACTIONABLE';
  const diffMs = startMs - nowMs;
  if (diffMs <= 0) return 'PAST';
  if (diffMs < CANCELLATION_CUTOFF_MS) return 'WITHIN_24H';
  return 'ACTIONABLE';
}

export function getLoginErrorMessage(status, lang = 'th') {
  if (typeof status === 'number' && status >= 500) {
    return lang === 'th'
      ? 'ระบบหรือฐานข้อมูลขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง'
      : 'Server or database temporarily unavailable. Please try again.';
  }
  return lang === 'th'
    ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง'
    : 'Invalid email or password. Please try again.';
}

export function shouldRefreshRescheduleOnError(status, message) {
  return status === 409 || /409|conflict|no longer available/i.test(String(message || ''));
}

export function computeBarPercent(value, total) {
  if (!total || total <= 0 || !value || value <= 0) return 0;
  return Math.min(100, Math.round((value / total) * 100));
}

export function filterVisibleReminders(reminders, dismissedIds) {
  const dismissed = new Set(dismissedIds || []);
  return (reminders || []).filter((r) => r && !dismissed.has(r.appointmentId));
}
