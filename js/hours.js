// Opening hours: "08:00-22:00" per day, or "closed". Uses India time so the status is right for visitors in India.
export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function parseRange(value) {
  const m = String(value || '').match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return { open: +m[1] * 60 + +m[2], close: +m[3] * 60 + +m[4] };
}

// Current day key and minutes since midnight in Asia/Kolkata.
function nowInIndia() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return { day: parts.weekday.slice(0, 3).toLowerCase(), minutes: +parts.hour * 60 + +parts.minute };
}

// "08:00" -> "8:00 AM"
export function formatTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

export function formatRange(value) {
  const r = parseRange(value);
  return r ? `${formatTime(r.open)} – ${formatTime(r.close)}` : null;
}

// { today, open: bool, closesAt?, opensAt? }
export function openStatus(hours) {
  const { day, minutes } = nowInIndia();
  const r = parseRange(hours?.[day]);
  if (r && minutes >= r.open && minutes < r.close) return { today: day, open: true, closesAt: formatTime(r.close) };
  if (r && minutes < r.open) return { today: day, open: false, opensAt: formatTime(r.open) };
  return { today: day, open: false };
}
