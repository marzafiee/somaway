// Which reminders go off on one day, and when. Pure, so the day screen and the tests share it.
// It follows the rules in schedule(), so what you see is what your phone gets.
import { addDays, DAYS, FULL, fromKey, localIso, wdOf } from './dates';
import { itemsOn, live } from './forecast';
import { at, LEAD_MS, planReminders, remWhen, type RemKind } from './reminders';
import { learnRems } from './schedule';
import { tipRemNote } from './content';
import { remLabel, remsOf } from './rems';
import type { Item, Rem, State } from './types';

export type DayRemKind = RemKind | 'tip' | 'learn';
/** One reminder on a day. Item reminders carry the item, its date and n (which of its reminders), tip reminders the tip key, Learn reminders the article id. */
export interface DayRem { key: string; kind: DayRemKind; title: string; sub: string; time: string; min: number; itemId?: number; on?: string; n?: number; tip?: string; learn?: string }

const NAME: Record<'sun' | 'mon' | 'pm', [string, string]> = {
  sun: ['Sunday planning', 'Every Sunday'],
  mon: ['Daily check-in', 'Every day'],
  pm: ['Afternoon check-in', 'Every day, if your energy changed'],
};
const mins = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** The timings an item can have, the same as in the add and edit form */
export function remChoices(i: Pick<Item, 'type'>): Rem[] {
  return i.type === 'deadline' ? ['morning', '1d', '2d', 'none'] : ['start', '30m', '1h', 'morning', 'none'];
}
export interface RemAt { date: Date; iso: string; time: string; label: string }
/** When one reminder on an item on `on` goes off, the first one if you leave rem out. label adds the day when that is another day: "Tue 6:00 PM". */
export function itemRemAt(i: Item, on: string, rem: Rem = remsOf(i)[0] || 'none'): RemAt | null {
  const w = remWhen(i, on, rem);
  if (!w) return null;
  const iso = localIso(w), time = fromKey(mins(w));
  return { date: w, iso, time, label: iso === on ? time : `${DAYS[(w.getDay() + 6) % 7]} ${time}` };
}

/** Every reminder that goes off on `iso` and is still to come, soonest first.
 *  Plan reminders need notifications allowed in SomaWay (or the demo). Tip and Learn reminders show whenever you set one. */
export function dayRems(s: State, iso: string, now: Date): DayRem[] {
  const out: DayRem[] = [], soon = now.getTime() + LEAD_MS, plans = s.notifOK || s.demo;
  for (const p of plans ? planReminders(s, now) : []) {
    if (p.repeat) {
      const d = at(iso, p.hour * 60 + p.minute), k = p.kind as keyof typeof NAME;
      if ((p.repeat === 'weekly' && wdOf(iso) !== 'Sun') || d.getTime() <= soon) continue;
      out.push({ key: p.key, kind: p.kind, title: NAME[k][0], sub: NAME[k][1], time: fromKey(mins(d)), min: mins(d) });
    } else if ((p.kind === 'storm' || p.kind === 'fc') && p.date && localIso(p.date) === iso) {
      out.push({ key: p.key, kind: p.kind, title: p.title, sub: p.kind === 'storm' ? 'Set for the night before a Stormy day' : 'Goes off at your check-in time', time: fromKey(mins(p.date)), min: mins(p.date) });
    }
  }
  // items on this day and the two after it, for "1 day before" and "2 days before"
  for (let k = 0; k < 3 && plans && s.remind.items; k++) {
    const on = addDays(iso, k);
    for (const i of itemsOn(s, on)) {
      if (i.type === 'rest' || !live(i)) continue;
      // every reminder on the item, with the keys planReminders gives them. Two at the same time show once.
      const seen: number[] = [];
      remsOf(i).forEach((rem, n) => {
        const w = itemRemAt(i, on, rem);
        if (!w || w.date.getTime() <= soon || seen.includes(w.date.getTime())) return;
        seen.push(w.date.getTime());
        if (w.iso !== iso) return;
        const r = remLabel(rem, i.type);
        out.push({ key: n ? `item:${i.id}:${on}:${n}` : `item:${i.id}:${on}`, kind: 'item', title: i.type === 'shift' ? `${i.title} shift` : i.title, sub: on === iso ? r : `${r} ${FULL[wdOf(on)]}`, time: w.time, min: mins(w.date), itemId: i.id, on, n });
      });
    }
  }
  for (const [k, t] of Object.entries(s.tipRem || {})) {
    const n = tipRemNote(s, k, t);
    if (n && n.iso === iso && at(n.iso, n.min).getTime() > soon) out.push({ key: 'tip:' + k, kind: 'tip', title: n.title, sub: 'From your tip on Today', time: fromKey(n.min), min: n.min, tip: k });
  }
  for (const r of learnRems(s, now)) {
    if (localIso(r.date) === iso && r.date.getTime() > soon) out.push({ key: 'learn:' + r.id, kind: 'learn', title: r.title, sub: 'From a Learn article', time: fromKey(mins(r.date)), min: mins(r.date), learn: r.id });
  }
  return out.sort((a, b) => a.min - b.min);
}
