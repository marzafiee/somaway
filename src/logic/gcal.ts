// Google Calendar events as SomaWay items. Pure, so it can be tested without a phone.
// Imported events are copies you can edit. A refresh only replaces your copy when the
// event changed in Google, and an event you deleted here stays deleted.
import { addDays, andJ, fromKey, localIso, wkOf } from './dates';
import { itemsOn, WEEK_AHEAD, WEEK_BACK } from './forecast';
import { GCOLOR, nearColor } from './colors';
import type { GcalCal, GcalKind, GcalRef, Item, State } from './types';

/** The event fields we ask Google for. Nothing else is read. */
export interface GEvent {
  id: string;
  status?: string;                   // confirmed, tentative or cancelled
  summary?: string;
  eventType?: string;                // default, birthday, outOfOffice, focusTime, workingLocation, fromGmail
  colorId?: string;                  // '1' to '11' when the event has its own colour. Missing: it takes the calendar's colour.
  updated?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
}
/** The calendar list fields we ask Google for */
export interface GCalEntry { id: string; summary?: string; summaryOverride?: string; backgroundColor?: string; primary?: boolean; accessRole?: string }
/** An item made from an event, before it gets an id */
export type GItem = Omit<Item, 'id'> & { gcal: GcalRef };
/** The days a refresh looks at. from is the first day, to is the day after the last. */
export interface GWin { from: string; to: string }

/** The weeks the Week tab can show, plus a spare week at the end */
export function gcalWindow(today: string): GWin {
  const mon = wkOf(today);
  return { from: addDays(mon, -7 * WEEK_BACK), to: addDays(mon, 7 * (WEEK_AHEAD + 2)) };
}

const isoOf = (k: string) => k.slice(-10);
const calOf = (k: string) => k.slice(0, k.indexOf('|'));
const inWin = (w: GWin, iso: string) => iso >= w.from && iso < w.to;

/** A first guess at what a calendar holds, from its name */
export function guessKind(name: string): GcalKind {
  if (/deadline|\bdue\b|assignment|exam|homework|coursework|canvas|moodle|blackboard/i.test(name)) return 'deadline';
  if (/\b(shifts?|work|job|rota|roster)\b/i.test(name)) return 'shift';
  if (/\b(class(es)?|lectures?|tutorials?|seminars?|labs?)\b/i.test(name)) return 'class';
  return 'activity';
}

/** Your calendars from Google, keeping what you picked before. The first time, only your main calendar is on. */
export function mergeCals(old: GcalCal[], list: GCalEntry[]): GcalCal[] {
  const first = !old.length;
  const out = list.filter((c) => c.id && c.accessRole !== 'freeBusyReader').map((c): GcalCal => {
    const o = old.find((x) => x.id === c.id);
    const name = (c.summaryOverride || c.summary || '').trim() || 'Calendar';
    return { id: c.id, name, color: c.backgroundColor || '', on: o ? o.on : first && !!c.primary, kind: o ? o.kind : guessKind(name), ...(c.primary ? { primary: true } : {}) };
  });
  return [...out.filter((c) => c.primary), ...out.filter((c) => !c.primary)];
}

const SKIP = ['workingLocation', 'birthday', 'outOfOffice'];
const clock = (d: Date) => fromKey(d.getHours() * 60 + d.getMinutes());

/** One event as items. Long events get one item per day, up to two weeks. All-day events only count on deadline calendars.
 *  Classes take the event's colour, or the course colour nearest the calendar's. */
export function toItems(ev: GEvent, cal: GcalCal): GItem[] {
  if (!ev.id || ev.status === 'cancelled' || SKIP.includes(ev.eventType || '')) return [];
  const title = (ev.summary || '').trim() || 'No title';
  const ref = (iso: string): GcalRef => ({ cal: cal.id, k: `${cal.id}|${ev.id}|${iso}`, up: ev.updated || '' });
  const color = cal.kind === 'class' ? GCOLOR[ev.colorId || ''] || nearColor(cal.color) : undefined;
  const base = { title, rem: 'none' as const, ...(color ? { color } : {}) };
  if (ev.start?.date) {
    if (cal.kind !== 'deadline') return [];
    const iso = ev.start.date.slice(0, 10);
    return [{ ...base, type: 'deadline', date: iso, due: '', gcal: ref(iso) }];
  }
  if (!ev.start?.dateTime || !ev.end?.dateTime) return [];
  const a = new Date(ev.start.dateTime), b0 = new Date(ev.end.dateTime);
  if (isNaN(a.getTime()) || isNaN(b0.getTime())) return [];
  const b = b0 > a ? b0 : a, d0 = localIso(a);
  if (cal.kind === 'deadline') return [{ ...base, type: 'deadline', date: d0, due: clock(a), gcal: ref(d0) }];
  // Under a day: one item, like a night shift you'd add yourself (10:00 PM to 6:00 AM)
  if (b.getTime() - a.getTime() < 864e5) return [{ ...base, type: cal.kind, date: d0, start: clock(a), end: clock(b), gcal: ref(d0) }];
  const out: GItem[] = [];
  const last = localIso(new Date(b.getTime() - 1));
  for (let iso = d0, n = 0; iso <= last && n < 14; iso = addDays(iso, 1), n++) {
    const start = iso === d0 ? clock(a) : '12:00 AM';
    const end = iso === localIso(b) ? clock(b) : '11:59 PM';
    out.push({ ...base, type: cal.kind, date: iso, start, end, gcal: ref(iso) });
  }
  return out;
}

/** Events from each calendar that loaded, as items with the calendar's current settings */
export function freshItems(cals: GcalCal[], got: { cal: string; evs: GEvent[] }[], win: GWin): GItem[] {
  const out: GItem[] = [];
  got.forEach((g) => {
    const cal = cals.find((c) => c.id === g.cal && c.on);
    if (cal) g.evs.forEach((e) => toItems(e, cal).forEach((x) => { if (inWin(win, x.date)) out.push(x); }));
  });
  return out;
}

/**
 * Bring a refresh into your week. fetched lists the calendars that loaded, so a calendar
 * that failed keeps what it had. Inside the window:
 * - an event gone from Google goes here too
 * - an event that didn't change in Google keeps your copy, edits and all
 * - an event that changed in Google takes Google's version, keeping your reminder, done tick and a colour you picked
 * - an event you deleted here stays deleted
 */
export function applyGcal(d: State, fresh: GItem[], win: GWin, fetched: string[]) {
  const g = d.gcal; if (!g) return;
  const on = new Set(g.cals.filter((c) => c.on).map((c) => c.id)), got = new Set(fetched);
  const mine = (k: string) => got.has(calOf(k)) && inWin(win, isoOf(k));
  d.items = d.items.filter((i) => !i.gcal || on.has(i.gcal.cal));
  const local = new Map<string, Item>();
  d.items.forEach((i) => { if (i.gcal && mine(i.gcal.k) && !local.has(i.gcal.k)) local.set(i.gcal.k, i); });
  const next = new Map<string, GItem>();
  fresh.forEach((f) => { if (on.has(f.gcal.cal) && mine(f.gcal.k) && !next.has(f.gcal.k)) next.set(f.gcal.k, f); });
  const gone = new Set(g.gone);
  g.keys.forEach((k) => { if (mine(k) && !local.has(k)) gone.add(k); });
  const out: Item[] = [];
  d.items.forEach((i) => {
    if (!i.gcal || local.get(i.gcal.k) !== i) { out.push(i); return; }
    const f = next.get(i.gcal.k);
    if (!f) return;
    if (f.gcal.up && f.gcal.up === i.gcal.up) { out.push(i); return; }
    const keep: Partial<Item> = { rem: i.rem || f.rem };
    if (i.done) keep.done = true;
    if (i.sup) keep.sup = i.sup;
    if (i.course) keep.course = i.course;
    if (i.colorSet) { keep.color = i.color; keep.colorSet = true; }
    out.push({ ...f, ...keep, id: i.id });
  });
  next.forEach((f, k) => { if (!local.has(k) && !gone.has(k)) out.push({ ...f, id: d.nextId++ }); });
  d.items = out;
  g.keys = out.filter((i) => i.gcal).map((i) => i.gcal!.k);
  g.gone = [...gone].filter((k) => on.has(calOf(k)) && (!mine(k) || next.has(k)));
}

/** Take one calendar's events out of your week, so it can come back fresh */
export function dropCal(d: State, id: string) {
  d.items = d.items.filter((i) => i.gcal?.cal !== id);
  if (!d.gcal) return;
  d.gcal.keys = d.gcal.keys.filter((k) => calOf(k) !== id);
  d.gcal.gone = d.gcal.gone.filter((k) => calOf(k) !== id);
}

/** Take every imported event out and forget the calendar settings */
export function removeGcal(d: State) {
  d.items = d.items.filter((i) => !i.gcal);
  d.gcal = null;
}

/** How many items came from one calendar (or all of them) */
export function gcalCount(s: State, cal?: string) {
  return s.items.filter((i) => i.gcal && (!cal || i.gcal.cal === cal)).length;
}

/** "From Google Calendar: Library and Lab" for the day screen. '' when nothing that day came from Google. */
export function gcalLine(s: State, iso: string) {
  const t = itemsOn(s, iso).filter((i) => i.gcal).map((i) => i.title);
  return t.length ? 'From Google Calendar: ' + andJ([...new Set(t)]) : '';
}
