// First run set up from the v7 prototype: one card per workplace, usual shifts,
// classes and reminders, then the plan they make. Also the workplace helpers
// Profile can use (rename, remove, make main). Pure, so it can be tested.
import { andJ, DAYS, weekIsos, wdOf, wkOf, type Day } from './dates';
import { rangeErr } from './time';
import { trackOf } from './track';
import type { State, Sup, Track } from './types';

export interface WpDraft { place: string; sup: string; role: string; days: Day[]; start: string; end: string }
export interface ClsDraft { days: Day[]; start: string; end: string }
export interface SetupDraft {
  name: string;
  wps: WpDraft[];
  cls: ClsDraft | null;
  remind: { sun: boolean; mon: boolean; items: boolean };
  times: { sun: string; mon: string };
  track?: Track;                      // what she wants to keep an eye on. Missing keeps what she had.
}

/** An empty workplace card. Times start empty so nothing is guessed for you. */
export const wp0 = (): WpDraft => ({ place: '', sup: '', role: '', days: [], start: '', end: '' });
export const hasPlace = (w: WpDraft) => !!w.place.trim();

/** Step 1. Asks for a first name, and a place for any supervisor. Empty extra cards are dropped. */
export function checkAbout(name: string, wps: WpDraft[]): { err: string } | { wps: WpDraft[] } {
  if (!name.trim()) return { err: 'Add your first name' };
  const many = wps.length > 1, out: WpDraft[] = [];
  for (let i = 0; i < wps.length; i++) {
    const w = wps[i];
    if (!hasPlace(w)) {
      if (!w.sup.trim() && !w.role.trim()) { if (!many) out.push(w); continue; }
      return { err: many ? `Add the place for workplace ${i + 1}` : 'Add where you work, or clear the supervisor' };
    }
    out.push(w);
  }
  return { wps: out.length ? out : [wp0()] };
}

/** Step 2. Some days at one place at least, and a start and end for each place with days. */
export function checkShifts(wps: WpDraft[]) {
  const act = wps.filter((w) => w.days.length);
  if (!act.length) return "Pick the days you work, or tap I don't have regular shifts";
  for (const w of act) {
    const e = rangeErr(w.start, w.end, wps.length > 1 ? 'your shift at ' + w.place.trim() : 'your shift');
    if (e) return e;
  }
  return '';
}

/** Step 3 */
export function checkClasses(c: ClsDraft) {
  if (!c.days.length) return 'Pick your class days, or tap Skip for now';
  return rangeErr(c.start, c.end, 'your classes');
}

/** Every workplace you have, your main one first */
export function workplaces(s: State) {
  const all = [...(s.places || []), ...s.items.filter((i) => i.type === 'shift').map((i) => i.title || ''), ...s.sups.map((x) => x.place || '')];
  return [...new Set(all.map((x) => x.trim()).filter(Boolean))];
}
export function supsAt(s: State, p: string) { return s.sups.filter((x) => (x.place || '').trim() === p); }
export function shiftsAt(s: State, p: string) { return s.items.filter((i) => i.type === 'shift' && (i.title || '').trim() === p); }
/** "Mrs. Boateng · 3 shifts a week" for a workplace row */
export function wpSub(s: State, p: string) {
  const sp = supsAt(s, p).map((x) => x.name), n = shiftsAt(s, p).filter((x) => x.repeat).length;
  return `${sp.length ? andJ(sp) : 'No supervisor yet'}${n ? ` · ${n} shift${n > 1 ? 's' : ''} a week` : ''}`;
}
/** Picking a workplace on a shift brings its supervisor, unless one from there is already picked */
export function supForPlace(s: State, p: string, cur?: string) {
  const at = supsAt(s, p);
  return at.length && !at.some((x) => x.id === cur) ? at[0].id : cur;
}

/** What stops a workplace name from saving. '' when it's fine. */
export function wpNameErr(s: State, orig: string, name: string) {
  const nm = name.trim();
  if (!nm) return 'Add a name for this workplace';
  if (nm !== orig && workplaces(s).includes(nm)) return 'You already have ' + nm;
  return '';
}
/** Rename a workplace everywhere: its shifts and its supervisors move with it */
export function renamePlace(d: State, from: string, to: string) {
  const nm = to.trim();
  d.places = workplaces(d).map((p) => (p === from ? nm : p));
  d.items.forEach((i) => { if (i.type === 'shift' && (i.title || '').trim() === from) i.title = nm; });
  d.sups.forEach((x) => { if ((x.place || '').trim() === from) x.place = nm; });
}
/** Your main workplace goes first. New shifts start with it. */
export function makeMain(d: State, p: string) { d.places = [p, ...workplaces(d).filter((x) => x !== p)]; }
/** Remove a workplace and its shifts. Its supervisors stay, with no workplace. */
export function removePlace(d: State, p: string) {
  d.items = d.items.filter((i) => !(i.type === 'shift' && (i.title || '').trim() === p));
  d.sups.forEach((x) => { if ((x.place || '').trim() === p) x.place = ''; });
  d.places = workplaces(d).filter((x) => x !== p);
}

function supId(d: State) { let i = d.sups.length + 1; while (d.sups.some((x) => x.id === 's' + i)) i++; return 's' + i; }

/** Turn the set up answers into your week. today is the date the plan starts from. */
export function applySetup(d: State, x: SetupDraft, today: string) {
  const wps = x.wps.filter(hasPlace).map((w) => ({ ...w, place: w.place.trim(), sup: w.sup.trim(), role: w.role.trim() }));
  d.onboarded = true;
  d.name = x.name.trim();
  d.firstUse = today;
  d.places = [...new Set(wps.map((w) => w.place))];
  const ids = wps.map((w) => {
    if (!w.sup) return undefined;
    const ex = d.sups.find((s) => s.name === w.sup);
    if (ex) return ex.id;
    const sup: Sup = { id: supId(d), name: w.sup, role: w.role || 'Supervisor', place: w.place, phone: '', pr: 'they', ob: 'them' };
    d.sups.push(sup);
    return sup.id;
  });
  d.items = d.items.filter((i) => i.type !== 'shift' || !!i.gcal);   // shifts from Google Calendar stay
  const week = weekIsos(wkOf(today));
  wps.forEach((w, k) => {
    week.forEach((iso) => {
      if (!w.days.includes(wdOf(iso))) return;
      d.items.push({ id: d.nextId++, type: 'shift', title: w.place, date: iso, start: w.start, end: w.end, repeat: true, sup: ids[k] || d.sups[0]?.id, rem: '1h' });
    });
  });
  d.classes = x.cls && x.cls.days.length ? { days: DAYS.filter((c) => x.cls!.days.includes(c)), start: x.cls.start, end: x.cls.end } : null;
  d.remind = { ...d.remind, sun: x.remind.sun, mon: x.remind.mon, items: x.remind.items, pm: false };
  d.times = { ...d.times, sun: x.times.sun, mon: x.times.mon };
  if (x.track) d.track = trackOf(x.track);
}

/** Skip set up: nothing added, reminders off */
export const EMPTY_SETUP: SetupDraft = { name: '', wps: [], cls: null, remind: { sun: false, mon: false, items: false }, times: { sun: '7:00 PM', mon: '7:30 AM' } };
