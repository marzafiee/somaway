// Writing the message to a supervisor. SomaWay drafts it, the student checks and sends it.
import { andJ, dayDiff, dMid, fmtR, fromKey, tkey } from './dates';
import { duesOn, shiftOn, todayIso } from './forecast';
import type { AskKind, State, Sup } from './types';

export const ASK_LABEL: Record<AskKind, string> = { swap: 'Swap my shift', short: 'Shorter shift', light: 'Lighter tasks', other: 'Other' };
export const OFFER = "I'm happy to make up the hours another day.";

export function shiftTime(s: State, iso: string) { const sh = shiftOn(s, iso); return sh ? fmtR(sh.start, sh.end) : ''; }
/** Two hours earlier than the usual end, written like "2:30" */
export function shortEnd(s: State, iso: string) {
  const sh = shiftOn(s, iso), e = tkey(sh?.end), st = tkey(sh?.start);
  if (e == null) return '';
  const k = Math.max(st == null ? 0 : st + 60, e - 120);
  return fromKey(k).split(' ')[0];
}
export function askLine(s: State, iso: string, ask: AskKind, other: string) {
  const t = shiftTime(s, iso);
  if (ask === 'other') return other.trim();
  if (ask === 'swap') return `Could I swap my ${t ? t + ' ' : ''}shift to another day this week?`;
  if (ask === 'short') { const e = shortEnd(s, iso); return `Could I do a shorter shift that day${e ? `, finishing at ${e}` : ''}?`; }
  return `Could I have lighter tasks during my ${t ? t + ' ' : ''}shift?`;
}
/* ---------- trust: things a supervisor can check, without any health data ---------- */
/** "My Statistics quiz is that day." Only school deadlines, never sleep, energy or feelings. */
export function dueLine(s: State, iso: string) {
  const ds = duesOn(s, iso);
  if (!ds.length) return '';
  const nm = ds.map((d) => { const w = d.title.split(' ')[0]; return s.courses.includes(w) || w === w.toUpperCase() ? d.title : d.title.charAt(0).toLowerCase() + d.title.slice(1); });
  return `My ${andJ(nm)} ${ds.length > 1 ? 'are' : 'is'} that day.`;
}
/** Days between today and the heavy day */
export function noticeDays(s: State, iso: string) { return dayDiff(todayIso(s), iso); }
/** Requests she sent in the last 30 days, not counting this one */
export function recentAsks(s: State, exceptId?: number) {
  const ti = todayIso(s);
  return s.reqs.filter((r) => r.kind === 'request' && r.status === 'sent' && r.id !== exceptId && r.sentIso && dayDiff(r.sentIso, ti) <= 30).length;
}
export function nth(n: number) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); }
export const MAKEUP_H = 2;

export function buildMsg(s: State, o: { iso: string; kind: 'request' | 'headsup'; ask: AskKind; other: string; offer: boolean; due?: boolean; sup: Sup | undefined }) {
  const nm = s.name || 'there', to = o.sup ? o.sup.name : 'there', ds = dMid(o.iso);
  const why = o.due ? dueLine(s, o.iso) : '';
  if (o.kind === 'request') {
    const line = askLine(s, o.iso, o.ask, o.other);
    return `Hi ${to}, it's ${nm}. ${ds} is a heavy school day for me.${why ? ' ' + why : ''}${line ? ' ' + line : ''}${o.offer ? ' ' + OFFER : ''} Thank you.`;
  }
  const t = shiftTime(s, o.iso);
  return `Hi ${to}, it's ${nm}. Just a heads-up that ${ds} is a heavy school day for me.${why ? ' ' + why : ''} I'll be in for my ${t ? t + ' ' : ''}shift as planned.`;
}
export function initials(n: string) {
  const w = n.replace(/^(mrs?|ms|dr|prof)\.?\s+/i, '').trim().split(/\s+/).filter(Boolean);
  const t = n.match(/^(mrs?|ms|dr|prof)\.?\s+/i);
  if (t && w.length) return (t[1][0] + w[0][0]).toUpperCase();
  return ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
}
/** WhatsApp wants digits only, with the country code. Ghana numbers starting with 0 become 233. */
export function waNumber(phone?: string) {
  let d = (phone || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '233' + d.slice(1);
  return d;
}
