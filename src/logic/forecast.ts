// How SomaWay turns a day's plans into weather. Ported from the prototype.
import { addDays, andJ, cap, durM, fmtH, fmtSl, fmtT, FULL, HOL, localIso, tkey, wdOf, wkOf, weekIsos, dayDiff, dNum, mon3 } from './dates';
import { DEMO_CLOCK, DEMO_TODAY } from './demo';
import type { Item, State, Weather } from './types';

export const WORSE: Record<Weather, Weather> = { Clear: 'Cloudy', Clearing: 'Cloudy', Cloudy: 'Stormy', Stormy: 'Stormy' };
export const BETTER: Record<Weather, Weather> = { Stormy: 'Cloudy', Cloudy: 'Clear', Clearing: 'Clear', Clear: 'Clear' };
export const LEGEND: [Weather, string][] = [
  ['Clear', 'Room to breathe.'], ['Cloudy', 'Busier than usual.'], ['Stormy', 'Several heavy things on one day.'], ['Clearing', 'The load is easing after a full day.'],
];
export const TYPE_LABEL: Record<string, string> = { shift: 'Shift', deadline: 'Deadline', activity: 'Activity', other: 'Other', rest: 'Rest', class: 'Class' };

/* ---------- now ---------- */
export function todayIso(s: State) { return s.demo ? DEMO_TODAY[s.demoDay] : localIso(); }
export function nowKey(s: State) { if (s.demo) return tkey(DEMO_CLOCK[s.demoDay]) || 0; const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
export function nowClock(s: State) { const k = nowKey(s), h = Math.floor(k / 60) % 12 || 12; return `${h}:${String(k % 60).padStart(2, '0')}`; }
/** The week you are planning: on Sunday that is the week that starts tomorrow. */
export function focusMon(s: State) { const t = todayIso(s); return wkOf(wdOf(t) === 'Sun' ? addDays(t, 1) : t); }
export function reviewMon(s: State) { return addDays(focusMon(s), -7); }
export function isFirstWeek(s: State) { return !s.demo && dayDiff(s.firstUse || todayIso(s), todayIso(s)) < 7; }

/* ---------- items ---------- */
/** Repeating classes take public holidays off, like the class times in Settings always did */
export function occurs(i: Item, iso: string) {
  if (i.repeat) return iso >= i.date && wdOf(iso) === wdOf(i.date) && !(i.skip || []).includes(iso) && (!i.until || iso <= i.until) && !(i.type === 'class' && HOL[iso]);
  return i.date === iso;
}
export function itemStart(i: Item) { return i.type === 'deadline' ? i.due : i.start; }
function sortT(a: Item, b: Item) { const x = tkey(itemStart(a)), y = tkey(itemStart(b)); return (x == null ? 2000 : x) - (y == null ? 2000 : y); }
export function itemsOn(s: State, iso: string) { return s.items.filter((i) => occurs(i, iso)).sort(sortT); }
export function live(i: Item) { return !(i.type === 'deadline' && i.done); }
/** Done deadlines stop counting, except on days that have already passed. */
export function counts(s: State, i: Item, iso: string) { return live(i) || iso < todayIso(s); }
export const isClass = (i: Item) => i.type === 'class';
/** Classes add busy hours only. They leave the weather as it is, like the class times in Settings. */
export function weight(i: Item) { return ({ shift: 2, deadline: 1.5, activity: 1, other: 0.5, rest: -0.5, class: 0 } as Record<string, number>)[i.type] || 0; }
export function load(s: State, iso: string) { return itemsOn(s, iso).reduce((a, i) => a + (counts(s, i, iso) ? weight(i) : 0), 0); }
export function hasClass(s: State, iso: string) { const c = s.classes; return !!(c && c.days.includes(wdOf(iso)) && !HOL[iso]); }
/** Hours in class that day: the class times in Settings plus every class item */
export function clsH(s: State, iso: string) {
  const c = s.classes, m = c && hasClass(s, iso) ? durM(c.start, c.end) : null;
  return itemsOn(s, iso).filter(isClass).reduce((h, i) => h + itemH(i), m ? m / 60 : 0);
}
/** When the day's first class starts, in minutes after midnight. null on a day with no class. */
export function clsStart(s: State, iso: string): number | null {
  const k = itemsOn(s, iso).filter(isClass).map((i) => tkey(i.start) || 0);
  if (hasClass(s, iso) && s.classes) k.push(tkey(s.classes.start) || 0);
  return k.length ? Math.min(...k) : null;
}
export function itemH(i: Item) {
  if (i.type === 'rest') return 0;
  const def = ({ shift: 4.5, deadline: 1.5, activity: 2, other: 1, class: 1 } as Record<string, number>)[i.type] || 0;
  if (i.type === 'deadline') return def;
  const m = durM(i.start, i.end); return m ? m / 60 : def;
}
export function hours(s: State, iso: string) { let h = clsH(s, iso); itemsOn(s, iso).forEach((i) => { if (!isClass(i) && counts(s, i, iso)) h += itemH(i); }); return h; }
export function shiftOn(s: State, iso: string) { return itemsOn(s, iso).find((i) => i.type === 'shift'); }
export function duesOn(s: State, iso: string) { return itemsOn(s, iso).filter((i) => i.type === 'deadline' && counts(s, i, iso)); }

/* ---------- weather ---------- */
export function base(s: State, iso: string): Weather {
  const l = load(s, iso);
  if (l >= 3) return 'Stormy';
  if (l >= 1.5) return 'Cloudy';
  if (load(s, addDays(iso, -1)) >= 3) return 'Clearing';
  return 'Clear';
}
/** Base forecast, after any change the student approved */
export function fcBase(s: State, iso: string): Weather { const a = s.fcAdj[iso]; return a ? a.to : base(s, iso); }
export function todayBody(s: State) { return s.bodyLog[todayIso(s)] || null; }
export function checkedIn(s: State) { const b = todayBody(s); return !!(b && (b.en != null || (b.ent && b.ent.length))); }
export function sleepMin(s: State) { const b = todayBody(s); return b && b.sl != null ? Math.round(b.sl * 60) : null; }
export function energyNow(s: State) { const b = todayBody(s); if (!b) return null; const e = b.ent && b.ent.length ? b.ent[b.ent.length - 1].en : b.en; return e == null ? null : e; }
/** Today gets one step heavier after a short night or a Low start */
export function bodyBump(s: State, iso: string) {
  if (iso !== todayIso(s) || !checkedIn(s)) return false;
  const sl = sleepMin(s), en = energyNow(s);
  return (sl != null && sl < 360) || (en != null && en <= 1);
}
export function fc(s: State, iso: string): Weather { const b = fcBase(s, iso); return bodyBump(s, iso) ? WORSE[b] : b; }
export function heavy(w: Weather) { return w === 'Stormy' || w === 'Cloudy'; }

/* ---------- words ---------- */
export function hrsWhy(s: State, iso: string) {
  const p: [string, number][] = [], c = clsH(s, iso);
  if (c) p.push(['Classes', c]);
  const by: Record<string, number> = {};
  itemsOn(s, iso).forEach((i) => {
    if (!counts(s, i, iso)) return;
    const L = ({ shift: 'shift', deadline: 'deadline prep', activity: 'activities', other: 'other plans' } as Record<string, string>)[i.type];
    if (L) by[L] = (by[L] || 0) + itemH(i);
  });
  Object.keys(by).forEach((k) => p.push([k, by[k]]));
  if (!p.length) return 'Nothing planned yet.';
  return p.map(([l, h], j) => `${j ? l : cap(l)} ${fmtH(h)}`).join(', ') + '.';
}
export function itemTime(i: Item) {
  if (i.type === 'deadline') return i.due ? fmtT(i.due) : 'Any time';
  return i.start ? (i.end ? `${fmtT(i.start)}` : fmtT(i.start)) : 'All day';
}
/** How an item reads in a day's line: "Shift 12:00–4:30 PM", "Statistics quiz 6:00 PM" */
export function itemWord(i: Item) { return i.type === 'shift' ? `Shift ${fmtRange(i)}` : i.type === 'deadline' ? (i.due ? `${i.title} ${fmtT(i.due)}` : i.title) : `${i.title}${i.start ? ' ' + fmtT(i.start) : ''}`; }
/** Items in a day's line. One class reads as its name, two or more read "2 classes". */
export function dayWords(its: Item[]) {
  const c = its.filter(isClass);
  return its.filter((i) => !isClass(i) || i === c[0]).map((i) => (i !== c[0] ? itemWord(i) : c.length > 1 ? `${c.length} classes` : i.title));
}
/** Short summary for a week row */
export function dayLine(s: State, iso: string) {
  const hl = HOL[iso];
  const its = itemsOn(s, iso).filter((i) => i.type !== 'rest' && counts(s, i, iso));
  const t = dayWords(its);
  if (hl) t.unshift(hl);
  if (t.length) return t.join(' · ');
  return hasClass(s, iso) ? 'Classes only' : 'Free';
}
export function fmtRange(i: Item) {
  if (!i.start) return '';
  const a = fmtT(i.start), b = fmtT(i.end);
  if (!i.end) return a;
  const [at, ap] = a.split(' '), [, bp] = b.split(' ');
  return ap === bp ? `${at}–${b}` : `${a}–${b}`;
}
export interface TLRow { k: number; time: string; label: string; done?: boolean }
export function timeline(s: State, iso: string): TLRow[] {
  const r: TLRow[] = [];
  if (HOL[iso]) r.push({ k: -2, time: 'All day', label: `${HOL[iso]} (public holiday)` });
  if (hasClass(s, iso) && s.classes) r.push({ k: tkey(s.classes.start) || 0, time: fmtT(s.classes.start), label: `Classes until ${fmtT(s.classes.end)}` });
  itemsOn(s, iso).forEach((i) => {
    const k = i.type === 'deadline' ? (i.due ? tkey(i.due) : 1500) : (i.start ? tkey(i.start) : -1);
    const label = i.type === 'shift' ? `${i.title} shift` : i.type === 'deadline' ? `${i.title}${i.done ? ' · done' : ' due'}` : i.type === 'rest' ? `Rest block until ${fmtT(i.end)}`
      : isClass(i) && i.end ? `${i.title} until ${fmtT(i.end)}` : i.title;
    r.push({ k: k == null ? 1500 : k, time: itemTime(i), label, done: !!i.done });
  });
  return r.sort((a, b) => a.k - b.k);
}

export function weekSummary(s: State, mon: string, past: boolean): [string, string, Weather] {
  const isos = weekIsos(mon), st = isos.filter((iso) => fc(s, iso) === 'Stormy').map(wdOf);
  const lk = (n: number) => past ? 'looked' : n > 1 ? 'look' : 'looks';
  if (!st.length) return [past ? 'A steady week' : 'A steadier week', past ? 'No stormy days.' : 'No stormy days ahead.', 'Cloudy'];
  if (st.length >= 2 && st.every((d) => ['Tue', 'Wed', 'Thu'].includes(d))) return ['Stormy midweek', `${andJ(st)} ${lk(2)} full.`, 'Stormy'];
  return [`Stormy ${FULL[st[0]]}`, `${andJ(st)} ${lk(st.length)} full.`, 'Stormy'];
}
/** The next stormy day to plan for, from today on */
export function stormDay(s: State): string | null {
  const t = todayIso(s), isos = weekIsos(focusMon(s)).filter((x) => x >= t);
  return isos.find((x) => fc(s, x) === 'Stormy' && shiftOn(s, x)) || isos.find((x) => fc(s, x) === 'Stormy') || null;
}
export function stormSub(s: State, iso: string) {
  const its = itemsOn(s, iso), sh = its.some((i) => i.type === 'shift'), dl = its.some((i) => i.type === 'deadline' && counts(s, i, iso)), c = clsH(s, iso) > 0;
  const w = sh && dl ? ', with a shift and a deadline' : sh && c ? ', with class straight into a shift' : sh ? ', with a shift' : dl ? ', with a deadline' : '';
  const sl = sleepMin(s);
  return `${fmtH(hours(s, iso))} busy${w}.${checkedIn(s) && sl != null && sl < 360 && iso === todayIso(s) ? ` And you slept ${fmtSl(sl)} last night.` : ''}`;
}

/* ---------- why it looks this way ---------- */
export interface Reason { ic: string; t: string; v: string; undo?: boolean }
export function reasons(s: State, iso: string, extra: { headaches?: number } = {}): Reason[] {
  const w = fc(s, iso), h = hours(s, iso), sh = shiftOn(s, iso), du = duesOn(s, iso);
  const prev = addDays(iso, -1), next = addDays(iso, 1), ti = todayIso(s), past = iso < ti;
  const out: Reason[] = [];
  const a = s.fcAdj[iso];
  if (a && !past) {
    const b = a.src ? s.bodyLog[a.src] : null, why = (s.mm[a.src || ''] || { reasons: [] }).reasons;
    const BL = ['Empty', 'Low', 'Half', 'Good', 'Full'];
    out.push({ ic: 'heart', undo: true, t: a.manual ? `You made this day ${a.dir}` : `Changed from ${a.from}, with your OK`,
      v: a.manual ? `Busy hours alone say ${a.from}.` : `Last ${FULL[wdOf(iso)]} felt ${b && b.en != null ? BL[b.en] : a.dir}, even though it looked ${a.from}${why.length ? ': ' + andJ(why.map((r) => r.toLowerCase())) : ''}.` });
  }
  if (s.helped.length && heavy(w) && !past) out.push({ ic: 'sun', t: 'What helped last time', v: `${andJ(s.helped)}. Make some room for it after this day.` });
  if (bodyBump(s, iso)) out.unshift({ ic: 'heart', t: 'Your body · one step heavier', v: `Busy hours alone say ${fcBase(s, iso)}. Your sleep and energy make it ${w}.` });
  if (w === 'Clear' || w === 'Clearing') {
    out.push({ ic: 'clock', t: `Busy hours · ${fmtH(h)}`, v: `${hrsWhy(s, iso)} ${w === 'Clearing' ? 'The load is easing after a full day.' : 'Room to breathe.'}` });
    return out;
  }
  // All of a day's classes count as one block, like the class times in Settings
  const cs = clsStart(s, iso), blocks = (cs != null ? 1 : 0) + itemsOn(s, iso).filter((i) => i.type !== 'rest' && !isClass(i) && counts(s, i, iso)).length;
  const sw = sh && du.length ? `Shift, then straight into ${du[0].title} prep.`
    : du.length >= 2 ? `${du[0].title} and ${du[1].title.toLowerCase()} on the same day.`
    : sh ? (cs != null ? (cs <= (tkey(sh.start) || 0) ? 'Class, then your shift.' : 'Your shift, then class.') : 'Your shift is the main block.')
    : 'A steady day.';
  const prevShift = shiftOn(s, prev);
  const sl = prevShift && du.length ? `${FULL[wdOf(prev)]}'s shift and ${du[0].title.split(' ')[0]} prep may push sleep late.`
    : load(s, prev) >= 3 ? `${FULL[wdOf(prev)]}'s load may push sleep late.` : 'Sleep should be steady.';
  const nd = duesOn(s, next);
  const rest = load(s, next) >= 3 && nd.length ? `No free block before ${FULL[wdOf(next)]}'s ${nd[0].title}.`
    : itemsOn(s, iso).some((i) => i.type === 'rest') ? 'Rest block planned for the evening.' : 'Your evening is free.';
  out.push({ ic: 'clock', t: `Busy hours · ${fmtH(h)}`, v: hrsWhy(s, iso) }, { ic: 'swap', t: `Switches · ${blocks}`, v: sw }, { ic: 'moon', t: 'Sleep', v: sl }, { ic: 'info', t: 'Rest', v: rest });
  if (!past && iso === ti && checkedIn(s)) {
    const m = sleepMin(s), en = energyNow(s);
    if (m != null && m < 360) out.push({ ic: 'moon', t: `Last night · ${fmtSl(m)} sleep`, v: 'Under 6h makes a full day feel heavier.' });
    if (en != null && en <= 1) out.push({ ic: 'pulse', t: `Energy · ${['Empty', 'Low'][en]} today`, v: 'Long days hit harder when you start tired.' });
  }
  if (!past && extra.headaches && h >= 8 && s.nv.head !== 'no') out.push({ ic: 'pulse', t: 'Headaches after long days', v: `Showed up ${extra.headaches === 1 ? 'once' : extra.headaches === 2 ? 'twice' : extra.headaches + ' times'} last week, after days over 8h.` });
  return out;
}

/* ---------- feat/week-v7: the Week tab and the day screen ---------- */
/** "This week", "Last week", "In 2 weeks". off counts weeks from the week you are planning. */
export function wkLabel(off: number) {
  return off === 0 ? 'This week' : off === 1 ? 'Next week' : off === -1 ? 'Last week' : off < 0 ? `${-off} weeks ago` : `In ${off} weeks`;
}
/** The small line above the big weather card */
export function heroKicker(off: number) { return off < 0 ? 'Looking back' : off > 0 ? 'Forecast so far' : 'Forecast'; }
/** The note under the week list */
export function weekNote(off: number, firstWeek = false, since = '') {
  if (off < 0) return `${firstWeek && since ? `Your history starts on ${since}, the week you joined. ` : ''}How the forecast looked, and your energy each day.`;
  if (off > 0) return 'Only what you have added so far. Repeating shifts and activities are already in.';
  return "It's only a forecast, to help you plan. Hours include classes, shifts, activities and deadline prep.";
}
/** How full the busy-hours bar is on the day screen. 11 hours fills it. */
export function busyPct(h: number) { return Math.max(0, Math.min(100, Math.round((h / 11) * 100))); }
/** A day in a later week than the one you are planning */
export function tooEarly(s: State, iso: string) { return iso > addDays(focusMon(s), 6); }
/** The Sunday you plan a later week on, like "29 Nov" */
export function planSun(iso: string) { const d = addDays(wkOf(iso), -1); return `${dNum(d)} ${mon3(d)}`; }
/** Weeks you can step back and forward on the Week tab */
export const WEEK_BACK = 3, WEEK_AHEAD = 8;
