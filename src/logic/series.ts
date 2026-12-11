// A plan on more than one day, like a shift on Monday and Wednesday: one item per day, sharing a series id.
// Pure, so the edit form and the tests share it.
import { addDays, DAYS, wdOf, wkOf } from './dates';
import type { Item, State } from './types';

export type Repeat = 'once' | 'weekly' | 'until';
export interface SeriesDay { iso: string; start?: string; end?: string }
export interface SeriesSave { base: Item; days: SeriesDay[]; repeat: Repeat; until?: string; from: string; ids: number[] }

/** The first date on the same weekday as `iso` that isn't before `from` */
export function nextOn(iso: string, from: string) { let d = iso; while (d < from) d = addDays(d, 7); return d; }
const same = (a: Item, b: Item) => a.type === b.type && a.title === b.title && a.start === b.start && a.end === b.end && a.sup === b.sup;

/** A one-day copy of a weekly item, for Just this day and the ask flow's changes for one week.
 *  It leaves the series and the weekly fields behind, so it never edits together with the weekly days. */
export function oneOff(it: Item, id: number, date: string, x: Partial<Item> = {}): Item {
  const c: Item = { ...it, id, date, repeat: false, skip: [], ...x };
  delete c.series; delete c.until;
  return c;
}

/** The days planned together with `it`, Monday first. Weekly days that ended before `from` are left out.
 *  Items saved before 1.2.0 have no series id, so weekly ones with the same name, times and supervisor go together. */
export function seriesOf(items: Item[], it: Item, from: string): Item[] {
  const goes = (i: Item) => i.id === it.id || (!!i.repeat === !!it.repeat
    && (it.repeat ? !i.until || i.until >= from : wkOf(i.date) === wkOf(it.date))
    && (it.series ? i.series === it.series : !!it.repeat && !i.series && same(i, it)));
  const out: Item[] = [];
  for (const i of [it, ...items.filter(goes)]) if (!out.some((o) => wdOf(o.date) === wdOf(i.date))) out.push(i);
  return out.sort((a, b) => DAYS.indexOf(wdOf(a.date)) - DAYS.indexOf(wdOf(b.date)));
}

/** Saves a plan on one or more days and returns the days saved, earliest first.
 *  Days you keep change in place. New weekly days start on or after `from`.
 *  Weekly days you drop end the day before `from`, so earlier weeks stay as they were. */
export function applySeries(d: Pick<State, 'items' | 'nextId'>, x: SeriesSave): Item[] {
  const olds = d.items.filter((i) => x.ids.includes(i.id)), used: number[] = [], out: Item[] = [];
  const rep = x.repeat !== 'once', until = x.repeat === 'until' ? x.until : undefined;
  const series = olds.find((o) => o.series)?.series ?? (x.days.length > 1 ? d.nextId++ : undefined);
  const b = { type: x.base.type, title: x.base.title, sup: x.base.sup, rem: x.base.rem, rems: x.base.rems, series, repeat: rep, until };
  for (const day of x.days) {
    let o = olds.find((i) => wdOf(i.date) === wdOf(day.iso) && !used.includes(i.id));
    if (o && o.repeat && !rep && o.date < x.from) {
      // weekly to one day: earlier weeks stay as they were, and so does a day that already passed
      o.until = addDays(x.from, -1); used.push(o.id); o = undefined;
      if (day.iso < x.from) continue;
    }
    if (o) {
      const keep = !!o.repeat && rep;
      Object.assign(o, b, { start: day.start, end: day.end, date: keep ? o.date : day.iso, skip: keep ? o.skip : [] });
      used.push(o.id); out.push(o);
      continue;
    }
    const date = rep ? nextOn(day.iso, x.from) : day.iso;
    if (until && date > until) continue;
    const n: Item = { ...b, id: d.nextId++, date, start: day.start, end: day.end, skip: [] };
    d.items.push(n); out.push(n);
  }
  for (const o of olds) {
    if (used.includes(o.id)) continue;
    if (o.repeat && o.date < x.from) o.until = addDays(x.from, -1);
    else d.items = d.items.filter((i) => i.id !== o.id);
  }
  return out.sort((p, q) => (p.date < q.date ? -1 : 1));
}
