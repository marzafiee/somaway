// Classes are items of type 'class': one per weekday, repeating every week. Pure, so the rules can be tested.
import { addDays, DAYS, durM, fmtR, fmtT, FULL, tkey, wdOf, weekIsos, type Day } from './dates';
import { isClass, itemsOn, nowKey, todayIso } from './forecast';
import type { ClassColor, Item, State } from './types';

/** Classes with the same name are one course, whatever the case or spacing */
export const courseKey = (title: string) => title.trim().replace(/\s+/g, ' ').toLowerCase();
/** A day's classes, earliest first */
export function classesOn(s: State, iso: string) { return itemsOn(s, iso).filter(isClass); }

/** A course in Your classes: its name, colour, class items, days and the line under it */
export interface Course { key: string; title: string; color?: ClassColor; items: Item[]; days: Day[]; sub: string }
/** "Mon, Wed · 8:00–9:30 AM", or "Mon 8:00–9:30 AM, Thu 2:00–3:00 PM" when the times differ */
export function courseSub(items: Item[]) {
  const by = new Map<string, Day[]>();
  [...items].sort((a, b) => DAYS.indexOf(wdOf(a.date)) - DAYS.indexOf(wdOf(b.date)) || (tkey(a.start) ?? -1) - (tkey(b.start) ?? -1)).forEach((i) => {
    const r = fmtR(i.start, i.end) || 'All day', d = by.get(r) || [];
    if (!d.includes(wdOf(i.date))) d.push(wdOf(i.date));
    by.set(r, d);
  });
  const g = [...by].map(([r, d]) => [d.join(', '), r]);
  return g.length === 1 ? g[0].join(' · ') : g.map((x) => x.join(' ')).join(', ');
}
/** Every course, by name. The colour is the first one set on any of its classes. */
export function courses(s: State): Course[] {
  const by = new Map<string, Item[]>();
  s.items.filter(isClass).forEach((i) => { const k = courseKey(i.title); by.set(k, [...(by.get(k) || []), i]); });
  return [...by].map(([key, items]) => ({
    key, title: items[0].title.trim(), color: items.find((i) => i.color)?.color, items,
    days: DAYS.filter((d) => items.some((i) => wdOf(i.date) === d)), sub: courseSub(items),
  })).sort((a, b) => a.title.localeCompare(b.title));
}
/** Minutes of class in the week that starts on mon, for one course or for all of them */
export function weekMins(s: State, mon: string, key?: string) {
  return weekIsos(mon).reduce((m, iso) => classesOn(s, iso).filter((i) => !key || courseKey(i.title) === key).reduce((a, i) => a + (durM(i.start, i.end) || 0), m), 0);
}
/** Every class of a course takes the new colour. set: you picked it, so it stays when Google Calendar changes the event. */
export function recolor(items: Item[], title: string, color: ClassColor, set?: boolean): Item[] {
  const k = courseKey(title);
  return items.map((i) => (isClass(i) && courseKey(i.title) === k ? { ...i, color, ...(set ? { colorSet: true as const } : {}) } : i));
}

/** For Up next on Today: the class on now, or the next one in the coming week. A class a week away reads "next Monday". Classes with no start time are left out. */
export interface NextClass { item: Item; iso: string; now: boolean; t: string; sub: string }
export function nextClass(s: State): NextClass | null {
  const ti = todayIso(s), k = nowKey(s);
  for (let d = 0; d <= 7; d++) {
    const iso = addDays(ti, d);
    for (const i of classesOn(s, iso)) {
      const a = tkey(i.start), b = a == null ? null : a + (durM(i.start, i.end) || 0);
      if (a == null || b == null || (d === 0 && b <= k)) continue;
      const now = d === 0 && a <= k, when = d === 0 ? '' : d === 1 ? ' tomorrow' : d === 7 ? ` next ${FULL[wdOf(iso)]}` : ` on ${FULL[wdOf(iso)]}`;
      return { item: i, iso, now, t: now ? `${i.title} now` : `${i.title}${when} at ${fmtT(i.start)}`, sub: now && i.end ? `Class until ${fmtT(i.end)}` : `Class · ${fmtR(i.start, i.end)}` };
    }
  }
  return null;
}
