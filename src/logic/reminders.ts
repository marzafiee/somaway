// Which reminders SomaWay sets on this phone, worked out from your plans and settings.
// Pure, so notify.ts and the Reminders page share the same list and the rules can be tested.
import { addDays, dLabel, dObj, FULL, fmtH, fmtR, fmtT, fromKey, localIso, partOfDay, tkey, wdOf } from './dates';
import { hours, itemsOn, live, stormDay } from './forecast';
import { DEMO_CLOCK, DEMO_TODAY } from './demo';
import { remAt, remsOf } from './rems';
import type { Item, Rem, State } from './types';

export { REMC } from './rems';
/** The timing a new item starts with */
export function defRem(type: Item['type'], s: Pick<State, 'notifOK'>): Rem {
  if (!s.notifOK) return 'none';
  return ({ deadline: '1d', shift: '1h', activity: '1h' } as Record<string, Rem>)[type] || 'none';
}
/** Will this item remind you? */
export function remOn(i: Item, s: Pick<State, 'notifOK' | 'remind'>) { return !!(remsOf(i).length && s.notifOK && s.remind.items && live(i)); }

export type RemKind = 'sun' | 'mon' | 'pm' | 'storm' | 'fc' | 'item';
/** One reminder. Repeating ones have `repeat`; the rest happen once, at `date`. */
export interface Plan {
  key: string; kind: RemKind; title: string; body: string; url: string;
  repeat?: 'daily' | 'weekly';
  weekday?: number;          // weekly reminders: 1 is Sunday (the way expo-notifications counts)
  hour: number; minute: number;
  date?: Date;
}
/** One-time reminders closer than this aren't set, since they could go off late. Ones already set stay. */
export const LEAD_MS = 5_000;

function hm(t: string) { const k = tkey(t) ?? 0; return { hour: Math.floor(k / 60) % 24, minute: k % 60 }; }
/** A local date and time on a day */
export function at(iso: string, k: number) { const d = dObj(iso); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(k / 60), k % 60, 0); }
/** "Now" for the reminders: the demo week runs on its own clock */
export function remNow(s: State) { if (!s.demo) return new Date(); return at(DEMO_TODAY[s.demoDay], tkey(DEMO_CLOCK[s.demoDay]) ?? 0); }

/** When the first reminder on an item goes off on one date. Saving keeps `rem` the same as the first of `rems`. */
export function itemWhen(i: Item, iso: string): Date | null { return remWhen(i, iso, i.rem ?? remsOf(i)[0] ?? 'none'); }
/** When one reminder on an item goes off on one date. Without a time, "before the start" means 7 AM that day. */
export function remWhen(i: Item, iso: string, r: Rem): Date | null {
  if (r === 'none') return null;
  const c = remAt(r);
  if (c) { const k = tkey(c.t); return k == null ? null : at(addDays(iso, -c.back), k); }
  const st = tkey(i.type === 'deadline' ? i.due : i.start);
  if (r === 'morning') return at(iso, 7 * 60);
  if (r === '1d') return at(addDays(iso, -1), st ?? 18 * 60);
  if (r === '2d') return at(addDays(iso, -2), st ?? 18 * 60);
  if (st == null) return at(iso, 7 * 60);
  return at(iso, st - (r === '10m' ? 10 : r === '30m' ? 30 : r === '1h' ? 60 : 0));
}
export function itemText(i: Item, iso: string, today: string) {
  const day = FULL[wdOf(iso)], when = iso === today ? 'Today' : day;
  if (i.type === 'deadline') return { title: `${when}: ${i.title}`, body: `${i.due ? 'Due ' + fmtT(i.due) : 'Due that day'}. Tap to see your ${day}.` };
  if (i.type === 'shift') return { title: `${when}: ${i.title} shift`, body: `${fmtR(i.start, i.end)}. Tap to see your ${day}.` };
  return { title: `${when}: ${i.title}`, body: `${i.start ? fmtR(i.start, i.end) + '. ' : ''}Tap to see your ${day}.` };
}

/** Every reminder SomaWay would set now. Items look 14 days ahead, up to `max` of them. */
export function planReminders(s: State, now: Date = new Date(), max = 45): Plan[] {
  const out: Plan[] = [], t0 = localIso(now), soon = now.getTime() + LEAD_MS;
  const once = (key: string, kind: RemKind, title: string, body: string, url: string, date: Date) => { if (date.getTime() > soon) out.push({ key, kind, title, body, url, date, hour: date.getHours(), minute: date.getMinutes() }); };
  if (s.remind.sun) out.push({ key: 'sun', kind: 'sun', title: 'Plan your week', body: 'Two minutes to see your forecast for the week ahead.', url: '/plan', repeat: 'weekly', weekday: 1, ...hm(s.times.sun) });
  if (s.remind.mon) { const t = hm(s.times.mon); out.push({ key: 'mon', kind: 'mon', title: `${partOfDay(t.hour * 60 + t.minute)}${s.name ? ', ' + s.name : ''}`, body: "How's your body doing? Tap to check in.", url: '/checkin', repeat: 'daily', ...t }); }
  if (s.remind.pm) out.push({ key: 'pm', kind: 'pm', title: 'Energy changed?', body: 'Check in again. It takes a few seconds.', url: '/checkin?again=1', repeat: 'daily', ...hm(s.times.pm) });
  // the night before a Stormy day
  const sd = stormDay(s);
  if (sd) once('storm:' + sd, 'storm', `Your ${FULL[wdOf(sd)]} looks Stormy`, `${fmtH(hours(s, sd))} busy. A good night's sleep helps more than late prep.`, `/day/${sd}`, at(addDays(sd, -1), 20 * 60));
  if (s.remind.fc && s.fcSug && s.fcSug.status === 'pending') {
    // the morning before that day, so it never interrupts you now
    const g = s.fcSug;
    once('fc:' + g.iso, 'fc', `${FULL[wdOf(g.iso)]} might feel ${g.dir}`, `It looks like last ${FULL[wdOf(g.iso)]}. Open SomaWay to review a forecast change.`, '/home?sug=1', at(addDays(g.iso, -1), tkey(s.times.mon) ?? 450));
  }
  if (s.remind.items) {
    let c = 0;
    for (let k = 0; k < 14 && c < max; k++) {
      const iso = addDays(t0, k);
      for (const i of itemsOn(s, iso)) {
        if (c >= max) break;
        if (i.type === 'rest' || !live(i)) continue;
        const tx = itemText(i, iso, t0), seen: number[] = [];
        remsOf(i).forEach((r, n) => {
          const w = remWhen(i, iso, r);
          if (c >= max || !w || w.getTime() <= soon || seen.includes(w.getTime())) return;
          seen.push(w.getTime());
          // the first reminder keeps the 1.1.0 key, so nothing set before the update is doubled
          out.push({ key: n ? `item:${i.id}:${iso}:${n}` : `item:${i.id}:${iso}`, kind: 'item', ...tx, url: `/day/${iso}`, date: w, hour: w.getHours(), minute: w.getMinutes() }); c++;
        });
      }
    }
  }
  return out;
}

/** The next time a reminder goes off */
export function nextAt(p: Plan, now: Date): Date {
  if (p.date) return p.date;
  const t0 = localIso(now);
  for (let k = 0; k < 8; k++) {
    const iso = addDays(t0, k), d = at(iso, p.hour * 60 + p.minute);
    if (p.repeat === 'weekly' && dObj(iso).getUTCDay() + 1 !== (p.weekday || 1)) continue;
    if (d.getTime() > now.getTime()) return d;
  }
  return at(addDays(t0, 7), p.hour * 60 + p.minute);
}
/** "Today · 7:30 PM", "Tomorrow · 7:30 AM" or "Thu 26 Nov · 6:00 PM" */
export function whenLabel(d: Date, now: Date) {
  const iso = localIso(d), t0 = localIso(now), tm = fromKey(d.getHours() * 60 + d.getMinutes());
  return `${iso === t0 ? 'Today' : iso === addDays(t0, 1) ? 'Tomorrow' : dLabel(iso)} · ${tm}`;
}
/** How often a reminder repeats, for the Reminders page */
export function repeatLabel(p: Plan) { return p.repeat === 'weekly' ? 'Sundays' : p.repeat === 'daily' ? 'Every day' : ''; }
/** The next few reminders, soonest first */
export function comingUp(s: State, now: Date, n = 6) {
  return planReminders(s, now).map((p) => ({ p, d: nextAt(p, now) })).sort((a, b) => a.d.getTime() - b.d.getTime()).slice(0, n)
    .map(({ p, d }) => ({ key: p.key, kind: p.kind, title: p.title, body: p.body, url: p.url, when: whenLabel(d, now), repeat: repeatLabel(p) }));
}

