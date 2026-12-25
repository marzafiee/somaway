// Dates are stored as ISO strings (YYYY-MM-DD). Times are stored as "7:30 AM".
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Day = (typeof DAYS)[number];
export const FULL: Record<Day, string> = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday',
};
export const MONS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON3 = MONS.map((m) => m.slice(0, 3));

export function dObj(iso: string) { return new Date(iso + 'T00:00:00Z'); }
export function isoD(d: Date) { return d.toISOString().slice(0, 10); }
export function addDays(iso: string, n: number) { const d = dObj(iso); d.setUTCDate(d.getUTCDate() + n); return isoD(d); }
export function wdOf(iso: string): Day { return DAYS[(dObj(iso).getUTCDay() + 6) % 7]; }
export function wkOf(iso: string) { return addDays(iso, -DAYS.indexOf(wdOf(iso))); }
export function weekIsos(mon: string) { return DAYS.map((_, i) => addDays(mon, i)); }
export function dayDiff(a: string, b: string) { return Math.round((dObj(b).getTime() - dObj(a).getTime()) / 864e5); }
export function localIso(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function pad(n: number) { return String(n).padStart(2, '0'); }
export function dNum(iso: string) { return dObj(iso).getUTCDate(); }
export function mon3(iso: string) { return MON3[dObj(iso).getUTCMonth()]; }
export function dLabel(iso: string) { return `${wdOf(iso)} ${dNum(iso)} ${mon3(iso)}`; }
export function dLong(iso: string) { const d = dObj(iso); return `${FULL[wdOf(iso)]} ${d.getUTCDate()} ${MONS[d.getUTCMonth()]}`; }
export function dMid(iso: string) { return `${FULL[wdOf(iso)]} ${dNum(iso)} ${mon3(iso)}`; }
export function wkRange(mon: string) {
  const a = dObj(mon), e = dObj(addDays(mon, 6));
  return a.getUTCMonth() === e.getUTCMonth()
    ? `${a.getUTCDate()}–${e.getUTCDate()} ${MON3[e.getUTCMonth()]}`
    : `${a.getUTCDate()} ${MON3[a.getUTCMonth()]}–${e.getUTCDate()} ${MON3[e.getUTCMonth()]}`;
}

/** Minutes after midnight. Accepts "7:30 AM", "19:30", "6:00". Bare 1 to 7 count as PM. */
export function tkey(t?: string | null): number | null {
  const m = String(t || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!m) return null;
  let h = +m[1];
  const mi = +(m[2] || 0), ap = (m[3] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  else if (ap === 'am' && h === 12) h = 0;
  else if (!ap && h >= 1 && h <= 7) h += 12;
  return h * 60 + mi;
}
export function fromKey(k: number) { const h = Math.floor(k / 60) % 24, m = k % 60; return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`; }
export function fmtT(t?: string | null) { const k = tkey(t); return k == null ? t || '' : fromKey(k); }
export function durM(a?: string, b?: string) { const x = tkey(a), y = tkey(b); if (x == null || y == null) return null; return (y - x + 1440) % 1440; }
export function fmtH(h: number) { const w = Math.floor(h), m = Math.round((h - w) * 60); return m === 60 ? `${w + 1}h` : m ? (w ? `${w}h ${m}m` : `${m}m`) : `${w}h`; }
/** A duration that fits on one line ("8h 30m", "45m", "0m") and the full words a screen reader says ("8 hours 30 minutes"). */
export function fmtDur(h: number): { text: string; label: string } {
  const t = Number.isFinite(h) && h > 0 ? Math.round(h * 60) : 0, hh = Math.floor(t / 60), mm = t % 60;
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  if (hh && mm) return { text: `${hh}h ${mm}m`, label: `${say(hh, 'hour')} ${say(mm, 'minute')}` };
  return hh ? { text: `${hh}h`, label: say(hh, 'hour') } : { text: `${mm}m`, label: say(mm, 'minute') };
}
export function fmtSl(min: number) { const h = Math.floor(min / 60), m = Math.round(min % 60); return m ? `${h}h ${m}m` : `${h}h`; }
/** "12:00–4:30 PM", or "11:00 AM–1:00 PM" when the halves differ */
export function fmtR(a?: string, b?: string) {
  if (!a) return '';
  const x = fmtT(a), y = fmtT(b);
  if (!b) return x;
  const [xt, xa] = x.split(' '), [, ya] = y.split(' ');
  return xa === ya ? `${xt}–${y}` : `${x}–${y}`;
}
/** Keeps each time and its AM or PM together, so a line never breaks between "4:30" and "PM" */
export const keepTimes = (t: string) => t.replace(/(\d) ([AP]M)\b/g, '$1\u00A0$2');
export function nowT(d = new Date()) { return fromKey(d.getHours() * 60 + Math.floor(d.getMinutes() / 5) * 5); }
export function andJ(a: string[]) { return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
export function cap(t: string) { return t.charAt(0).toUpperCase() + t.slice(1); }
export function partOfDay(k: number | null) { if (k == null) return 'Hello'; return k < 12 * 60 ? 'Morning' : k < 17 * 60 ? 'Afternoon' : 'Evening'; }

/** Public holidays in Ghana, 2026 and 2027 */
export const HOL: Record<string, string> = {
  '2026-01-01': "New Year's Day", '2026-01-07': 'Constitution Day', '2026-01-09': 'Constitution Day (observed)', '2026-03-06': 'Independence Day',
  '2026-03-20': 'Eid al-Fitr', '2026-03-21': 'Shaqq Day', '2026-03-23': 'Shaqq Day (observed)', '2026-04-03': 'Good Friday', '2026-04-06': 'Easter Monday',
  '2026-05-01': 'Labour Day', '2026-05-27': 'Eid al-Adha', '2026-07-01': 'Republic Day', '2026-07-03': 'Republic Day (observed)', '2026-09-21': "Founder's Day",
  '2026-12-04': "Farmers' Day", '2026-12-25': 'Christmas Day', '2026-12-26': 'Boxing Day', '2026-12-28': 'Boxing Day (observed)',
  '2027-01-01': "New Year's Day", '2027-01-07': 'Constitution Day', '2027-03-06': 'Independence Day', '2027-03-26': 'Good Friday', '2027-03-29': 'Easter Monday',
  '2027-05-01': 'Labour Day', '2027-07-01': 'Republic Day', '2027-09-21': "Founder's Day", '2027-12-03': "Farmers' Day", '2027-12-25': 'Christmas Day', '2027-12-26': 'Boxing Day',
};

