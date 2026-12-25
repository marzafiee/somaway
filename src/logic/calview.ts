// The Week tab's views (list, week grid, 3 days, month) and its filter. Pure, so the rules can be tested without React Native.
import { addDays, dayDiff, dNum, durM, fmtR, fromKey, HOL, mon3, tkey } from './dates';
import { counts, dayLine, dayWords, fmtRange, hasClass, isClass, itemH, itemsOn, itemTime, TYPE_LABEL, wkLabel, WEEK_AHEAD, WEEK_BACK } from './forecast';
import { colorOf } from './colors';
import type { ClassColor, Item, ItemType, State } from './types';

/* ---------- views ---------- */
export type CalView = 'list' | 'week' | 'days3' | 'month';
/** The Change view menu, top to bottom. Another view is one more row here. */
export const VIEWS: { k: CalView; label: string; icon: string }[] = [
  { k: 'list', label: 'List', icon: 'list' },
  { k: 'week', label: 'Week grid', icon: 'wk' },
  { k: 'days3', label: '3 days', icon: 'days3' },
  { k: 'month', label: 'Month', icon: 'cal' },
];

/* ---------- the filter, shared by every view ---------- */
export type Cat = 'school' | 'shift' | 'activity' | 'other';
/** The Filter menu, top to bottom. The filter is a list of these: the groups that show. An empty list shows everything. */
export const CATS: [Cat, string][] = [['school', 'School'], ['shift', 'Shifts'], ['activity', 'Activities'], ['other', 'Other']];
/** Deadlines and classes count as school, rest blocks as other */
export const catOf = (i: Item): Cat => (i.type === 'deadline' || i.type === 'class' ? 'school' : i.type === 'rest' ? 'other' : i.type);
/** Known groups in menu order, once each. Every group ticked is the same as everything, so it becomes the empty list. */
export function normCats(cs: readonly unknown[]): Cat[] {
  const out = CATS.map(([k]) => k).filter((k) => cs.includes(k));
  return out.length === CATS.length ? [] : out;
}
export const inCats = (cs: readonly Cat[], c: Cat) => !cs.length || cs.includes(c);
export const inFilter = (cs: readonly Cat[], i: Item) => inCats(cs, catOf(i));
/** Tick or untick one group in the menu */
export const toggleCat = (cs: readonly Cat[], c: Cat) => normCats(cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]);
/** "School, Shifts" for the pill. '' when everything shows. */
export const catsLabel = (cs: readonly Cat[]) => CATS.filter(([k]) => cs.includes(k)).map(([, l]) => l).join(', ');

const NONE: Record<Cat, string> = { school: 'school', shift: 'shifts', activity: 'activities', other: 'other plans' };
const orJ = (a: string[]) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]);
/** A day's line in the list. With a filter on it only names what matches, and classes count as school. "No school or shifts" when nothing does. */
export function dayLineIn(s: State, iso: string, cs: readonly Cat[]) {
  if (!cs.length) return dayLine(s, iso);
  const t = dayWords(itemsOn(s, iso).filter((i) => i.type !== 'rest' && counts(s, i, iso) && inFilter(cs, i)));
  if (cs.includes('school') && hasClass(s, iso)) t.unshift('Classes');
  if (!t.length) t.push('No ' + orJ(CATS.filter(([k]) => cs.includes(k)).map(([k]) => NONE[k])));
  if (HOL[iso]) t.unshift(HOL[iso]);
  return t.join(' · ');
}

/* ---------- week grid and 3 days ---------- */
/** A block on the hour grid. a and b are minutes after midnight. Classes have no id and open the day. color: its own colour, like a course's. */
export interface Block { key: string; id?: number; title: string; type: string; cat: Cat; color?: ClassColor; time: string; a: number; b: number }
export interface Placed extends Block { col: number; cols: number }
/** Holidays, items with no time and deadlines go in a strip above the hours */
export interface AllDay { key: string; id?: number; title: string; type: string; cat: Cat | 'hol'; color?: ClassColor; time: string; done?: boolean }
/** The shortest a block is drawn, so a 15 minute item can still be read */
export const MIN_M = 30;

/** What a day shows on the grid. A time with no end gets the usual length for its kind (like the busy hours), and stops at midnight. */
export function dayGrid(s: State, iso: string, cs: readonly Cat[]): { allDay: AllDay[]; timed: Placed[] } {
  const allDay: AllDay[] = [], timed: Block[] = [], c = s.classes;
  if (HOL[iso]) allDay.push({ key: 'hol', title: HOL[iso], type: 'Holiday', cat: 'hol', time: 'All day' });
  if (c && hasClass(s, iso) && inCats(cs, 'school')) {
    const a = tkey(c.start), m = durM(c.start, c.end), cls = { key: 'classes', title: 'Classes', type: 'Classes', cat: 'school' as const };
    if (a != null && m) timed.push({ ...cls, time: fmtR(c.start, c.end), a, b: Math.min(1440, a + m) });
    else allDay.push({ ...cls, time: 'All day' });
  }
  itemsOn(s, iso).filter((i) => inFilter(cs, i)).forEach((i) => {
    const a = i.type === 'deadline' ? null : tkey(i.start), it = { key: 'i' + i.id, id: i.id, title: i.title, type: TYPE_LABEL[i.type], cat: catOf(i), color: colorOf(s, i) };
    if (a == null) allDay.push({ ...it, time: itemTime(i), done: !!i.done });
    else timed.push({ ...it, time: fmtRange(i), a, b: Math.min(1440, a + (durM(i.start, i.end) || Math.round(itemH(i) * 60) || 60)) });
  });
  return { allDay, timed: layout(timed) };
}

/** Blocks that overlap go side by side. Each group of overlapping blocks shares its columns. Touching blocks don't overlap. */
export function layout(bs: Block[]): Placed[] {
  const out: Placed[] = [];
  let grp: Placed[] = [], ends: number[] = [], until = -1;
  const close = () => { grp.forEach((p) => { p.cols = ends.length; }); out.push(...grp); grp = []; ends = []; };
  [...bs].sort((x, y) => x.a - y.a || y.b - x.b).forEach((b) => {
    const e = Math.max(b.b, b.a + MIN_M);
    if (b.a >= until) close();
    let col = ends.findIndex((x) => x <= b.a);
    if (col < 0) col = ends.push(e) - 1; else ends[col] = e;
    grp.push({ ...b, col, cols: 1 });
    until = Math.max(until, e);
  });
  close();
  return out;
}

/** The hours on the grid: 7 AM to 10 PM, stretched to fit anything earlier or later */
export function hourRange(days: { timed: Block[] }[]): [number, number] {
  let lo = 7, hi = 22;
  days.forEach((d) => d.timed.forEach((b) => { lo = Math.min(lo, Math.floor(b.a / 60)); hi = Math.max(hi, Math.ceil(Math.max(b.b, b.a + MIN_M) / 60)); }));
  return [lo, Math.min(24, hi)];
}
/** "7 AM", "12 PM" */
export const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

/* ---------- tap an empty slot to add ---------- */
/** What a tap on an empty slot adds: a shift, unless the filter shows exactly one of shifts, activities or other */
export function addType(cs: readonly Cat[]): 'shift' | 'activity' | 'other' {
  const t = cs.filter((c): c is 'shift' | 'activity' | 'other' => c !== 'school');
  return t.length === 1 ? t[0] : 'shift';
}
/** The slot a tap lands in: its half hour, an hour long. m: minutes after midnight. It ends by `last`, 11:30 PM unless the grid stops sooner. */
export function slotAt(m: number, last = 1410): { a: number; b: number } {
  const a = Math.max(0, Math.min(Math.floor(m / 30) * 30, last - 60));
  return { a, b: a + 60 };
}
/** Opens Add on that date. With a slot it's filled in with those times, just this day. */
export function addHref(iso: string, type: ItemType, slot?: { a: number; b: number }) {
  const q = `/edit?type=${type}&iso=${iso}`;
  return slot ? `${q}&start=${encodeURIComponent(fromKey(slot.a))}&end=${encodeURIComponent(fromKey(slot.b))}` : q;
}

/** "23–25 Nov", or "30 Nov–2 Dec" */
function span(a: string, b: string) { return mon3(a) === mon3(b) ? `${dNum(a)}–${dNum(b)} ${mon3(b)}` : `${dNum(a)} ${mon3(a)}–${dNum(b)} ${mon3(b)}`; }
/** The 3 days view starts today, moves 3 days at a time and reaches as far as the week arrows do */
export function threeDays(ti: string, fm: string, off: number) {
  const start = addDays(ti, off * 3), days = [0, 1, 2].map((n) => addDays(start, n));
  return {
    days, title: span(days[0], days[2]), sub: off ? wkLabel(Math.floor(dayDiff(fm, start) / 7)) : 'From today',
    back: addDays(start, -3) >= addDays(fm, -7 * WEEK_BACK), ahead: addDays(start, 5) <= addDays(fm, 7 * WEEK_AHEAD + 6),
  };
}

/* ---------- month ---------- */
/** A dot in the Month view: a group, a holiday, or a class's own colour */
export type DotKey = Cat | 'hol' | ClassColor;
/** A day's dots in the Month view, holiday first, then in time order, once each. A class with a colour shows it. Everything else shows its group, deadlines too. */
export function dotsOn(s: State, iso: string, cs: readonly Cat[]): DotKey[] {
  const out: DotKey[] = HOL[iso] ? ['hol'] : [];
  itemsOn(s, iso).filter((i) => inFilter(cs, i)).forEach((i) => { const k = (isClass(i) && colorOf(s, i)) || catOf(i); if (!out.includes(k)) out.push(k); });
  return out;
}
/** For the Month legend: the first few course colours on classes in these days. [] when none has a colour or school is filtered out. */
export function classColors(s: State, isos: readonly string[], cs: readonly Cat[], max = 3): ClassColor[] {
  const out: ClassColor[] = [];
  if (!inCats(cs, 'school')) return out;
  for (const iso of isos) for (const i of itemsOn(s, iso)) {
    const c = isClass(i) ? colorOf(s, i) : undefined;
    if (c && !out.includes(c)) { out.push(c); if (out.length >= max) return out; }
  }
  return out;
}

/* ---------- saved on this device ---------- */
export interface WeekPrefs { view: CalView; cats: Cat[] }
/** Its own key, apart from your data, so it needs no data version change */
export const PREFS_KEY = 'somaway:week-view';
export const PREFS0: WeekPrefs = { view: 'list', cats: [] };
/** The saved view and filter. A filter saved when you could pick only one group comes back as that group. Anything missing or unknown falls back to the list with everything. */
export function readPrefs(raw: string | null): WeekPrefs {
  let o: { view?: unknown; cats?: unknown; filter?: unknown } = {};
  try { o = JSON.parse(raw || '{}') || {}; } catch { /* keep the defaults */ }
  const cats = Array.isArray(o.cats) ? o.cats : typeof o.filter === 'string' ? [o.filter] : [];
  return { view: VIEWS.find((v) => v.k === o.view)?.k || 'list', cats: normCats(cats) };
}

