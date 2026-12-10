// Writing the message to a supervisor. SomaWay drafts it, the student checks and sends it.
import { addDays, andJ, cap, dayDiff, dLabel, dMid, fmtR, fmtT, fromKey, FULL, tkey, wdOf, weekIsos, wkOf } from './dates';
import { bodyBump, duesOn, fc, fcBase, fmtRange, heavy, itemsOn, shiftOn, todayIso, tooEarly, planSun } from './forecast';
import { BL, bodyOf, entsOf, fwOf } from './body';
import type { AskKind, Item, Req, State, Sup } from './types';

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

/* ---------- feat/week-v7: requests on the week, and changes only after her yes ---------- */
/** The newest request for a day */
export function lastReq(s: State, iso: string): Req | null { return s.reqs.filter((r) => r.iso === iso).slice(-1)[0] || null; }
export function reqSup(s: State, r: Req): Sup | undefined { return s.sups.find((x) => x.id === r.to); }
/** "Mrs. Boateng", or "your supervisor" */
export function reqName(s: State, r: Req) { return reqSup(s, r)?.name || 'your supervisor'; }
/** "She", "He" or "They" */
export function reqPr(s: State, r: Req) { return cap(reqSup(s, r)?.pr || 'they'); }
function agreed(pr: string) { return `${pr} agreed`; }

/** Extra lines under a day in the week list */
export function rowLines(s: State, iso: string): string[] {
  const out: string[] = [], r = lastReq(s, iso), past = iso < todayIso(s);
  if (r) {
    const P = reqPr(s, r);
    if (r.reply === 'agreed' && r.swapTo) out.push(`Updated after your swap. Shift moved to ${FULL[wdOf(r.swapTo)]}.`);
    else if (r.status === 'draft') out.push('Draft saved · Tap to finish');
    else if (r.kind === 'headsup') out.push(`Heads-up sent ${r.at}`);
    else out.push(`Request sent ${r.at} · ${r.reply === 'no' ? `${P} said no` : r.reply === 'agreed' ? agreed(P) : 'Waiting for reply'}`);
  }
  itemsOn(s, iso).forEach((i) => {
    if (i.note) out.push(i.note);
    if (i.type === 'rest') out.push(`Rest block ${fmtRange(i)}`);
  });
  const a = s.fcAdj[iso];
  if (bodyBump(s, iso)) out.push(`Was ${fcBase(s, iso)}, now ${fc(s, iso)}: your sleep and energy`);
  else if (a && !past) out.push(`Was ${a.from}, now ${a.to}: ${a.manual ? 'you changed it' : 'changed with your OK'}`);
  return out;
}
/** Energy through a past day, like "Low at 7:30 AM, then Good at 2:00 PM". Null with fewer than two check-ins. */
export function feltAll(s: State, iso: string) {
  const e = entsOf(bodyOf(s, iso)).filter((x) => x.t);
  if (e.length < 2) return null;
  const p = e.map((x) => `${BL[x.en]} at ${fmtT(x.t)}`);
  return p.slice(0, -1).join(', ') + ', then ' + p[p.length - 1];
}

/** What the bottom of the day screen offers */
export type DayAct =
  | { k: 'plan' }
  | { k: 'finish'; id: number }
  | { k: 'none' }
  | { k: 'receipt'; top: string; main: string; reply?: number };
export function dayAct(s: State, iso: string): DayAct {
  const ti = todayIso(s), r = lastReq(s, iso), w = fc(s, iso);
  if (r && r.status === 'sent' && iso >= ti) {
    const nm = reqName(s, r);
    if (r.kind === 'headsup') return { k: 'receipt', top: `Heads-up sent · ${r.at}`, main: `${nm} knows ${FULL[wdOf(iso)]} is a heavy day.` };
    return { k: 'receipt', top: `Request sent · ${r.at}`, main: r.reply === 'no' ? `${nm} said no` : r.reply === 'agreed' ? `${nm} agreed` : `Waiting for ${nm}'s reply`, reply: r.reply ? undefined : r.id };
  }
  if (r && r.status === 'draft' && iso >= ti) return { k: 'finish', id: r.id };
  if (iso < ti) {
    const b = bodyOf(s, iso), fw = fwOf(b);
    if (!b || b.en == null) return { k: 'receipt', top: `${dLabel(iso)} has passed`, main: 'Nothing left to plan for this day.' };
    return { k: 'receipt', top: `${dLabel(iso)} has passed`, main: `The forecast said ${w}. Your energy was ${feltAll(s, iso) || BL[b.en]}.${fw.length ? ` You felt ${andJ(fw)}.` : ''}` };
  }
  if (!heavy(w)) return { k: 'none' };
  if (!shiftOn(s, iso)) return { k: 'receipt', top: 'No shift that day', main: 'There is nothing to ask a supervisor.' };
  if (tooEarly(s, iso)) return { k: 'receipt', top: 'Too early to plan', main: `Plan ${FULL[wdOf(iso)]} on Sunday ${planSun(iso)}, with the rest of that week.${s.remind.sun && s.notifOK ? " We'll remind you." : ''}` };
  return { k: 'plan' };
}

/** Days this week a shift could move to: after today, no shift, not Stormy. Two at most. */
export function moveDays(s: State, iso: string) {
  const ti = todayIso(s);
  return weekIsos(wkOf(iso)).filter((d) => d !== iso && d > ti && !shiftOn(s, d) && fc(s, d) !== 'Stormy').slice(0, 2);
}
/** Lighter days after the heavy day, for the make-up hours she offered */
export function mkDays(s: State, iso: string) {
  const ti = todayIso(s);
  return weekIsos(wkOf(iso)).filter((d) => d > iso && d > ti && !shiftOn(s, d) && fc(s, d) !== 'Stormy').slice(0, 4);
}
/** The new end of a shorter shift: two hours earlier, and at least an hour long */
export function shortEndKey(sh: Item | undefined) {
  const st = tkey(sh?.start), en = tkey(sh?.end);
  if (en == null) return null;
  return Math.max(st == null ? 0 : st + 60, en - 120);
}

/* The changes below only run after she says yes on screen. They change a copy of the state. */
function oneWeek(d: State, sh: Item, iso: string, x: Partial<Item>) {
  if (sh.repeat) { sh.skip = (sh.skip || []).concat(iso); d.items.push({ ...sh, id: d.nextId++, date: iso, repeat: false, skip: [], until: undefined, ...x }); }
  else Object.assign(sh, x);
}
/** Move this week's shift to another day. The usual shift stays. */
export function applyMove(d: State, id: number, to: string) {
  const r = d.reqs.find((x) => x.id === id); if (!r) return;
  const sh = shiftOn(d, r.iso);
  if (sh) oneWeek(d, sh, r.iso, { date: to, note: `${FULL[wdOf(r.iso)]} shift moved here, this week only.` });
  r.swapTo = to; r.reply = 'agreed';
}
/** End this week's shift earlier */
export function applyShort(d: State, id: number) {
  const r = d.reqs.find((x) => x.id === id); if (!r) return;
  const sh = shiftOn(d, r.iso), k = shortEndKey(sh);
  if (sh && k != null) oneWeek(d, sh, r.iso, { end: fromKey(k), note: 'Shorter shift, this week only.' });
  r.reply = 'agreed';
}
/** Put the make-up hours she offered in her week */
export function applyMakeUp(d: State, id: number, day: string) {
  const r = d.reqs.find((x) => x.id === id); if (!r) return;
  const sh = shiftOn(d, r.iso), st = sh?.start || '12:00 PM', k = tkey(st) ?? 720, sup = d.sups.find((x) => x.id === r.to);
  d.items.push({ id: d.nextId++, type: 'shift', title: sh ? sh.title : 'Make-up hours', date: day, start: st, end: fromKey(k + MAKEUP_H * 60), sup: r.to, rem: '1h',
    note: `Make-up hours you offered${sup ? ' ' + sup.name : ''}, for ${FULL[wdOf(r.iso)]}.` });
  r.makeUp = day; r.reply = 'agreed';
}
/** A rest block from 7:00 to 9:00 PM */
export function applyRest(d: State, iso: string) {
  if (itemsOn(d, iso).some((i) => i.type === 'rest' && i.start === '7:00 PM')) return;
  d.items.push({ id: d.nextId++, type: 'rest', title: 'Rest block', date: iso, start: '7:00 PM', end: '9:00 PM', rem: 'none' });
}
/** The day before a heavy day, when we ask if they replied */
export function askDay(iso: string) { return FULL[wdOf(addDays(iso, -1))]; }
