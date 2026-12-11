// Which notifications SomaWay keeps on this phone, worked out from your state.
// Pure, so it is easy to test. src/notify.ts puts them on the phone. How it fits together: docs/notifications.md
import { ARTS, tipRemNote, type Article } from './content';
import { addDays, localIso, tkey } from './dates';
import { at, LEAD_MS, planReminders, type RemKind } from './reminders';
import type { LearnRem, State } from './types';

/** Every notification SomaWay sets has an id that starts with one of these */
export const ID = {
  auto: 'sw:auto:',   // from your plans (planReminders)
  tip: 'sw:tip:',     // a tip reminder from Today (state.tipRem)
  learn: 'sw:learn:', // a reminder from a Learn article (state.learnRem)
  test: 'sw:test',    // the test notification
} as const;

/** Tip reminders open Today, where the tip lives */
export const TIP_URL = '/home?tab=today';

/** When a notification goes off. weekday: 1 is Sunday (the way expo-notifications counts). */
export type Trig =
  | { type: 'daily'; hour: number; minute: number }
  | { type: 'weekly'; weekday: number; hour: number; minute: number }
  | { type: 'date'; date: Date };

/** One notification SomaWay wants on the phone. url is the screen a tap opens. */
export interface Sched { id: string; kind: RemKind | 'tip' | 'learn'; title: string; body: string; url: string; trig: Trig }

/** What a reminder set from a Learn article says */
export function learnText(a: Article): { title: string; body: string } {
  return a.id === 'sleep'
    ? { title: 'Lights out soon', body: 'A good night before a full day helps more than late prep.' }
    : { title: a.t, body: a.tips[0][0] };
}

/** The day a Learn reminder at `time` goes off: on `keep` if that is still ahead, or else the next time `time` comes round */
export function learnRemAt(time: string, now: Date, keep?: string): LearnRem | null {
  const k = tkey(time); if (k == null) return null;
  if (keep && at(keep, k).getTime() > now.getTime()) return { iso: keep, time };
  const t0 = localIso(now);
  return { iso: at(t0, k).getTime() > now.getTime() ? t0 : addDays(t0, 1), time };
}

/** A Learn reminder still ahead, as the Reminders page shows it. id is the article's id. */
export interface LearnRemRow { id: string; title: string; body: string; time: string; date: Date }
/** The Learn reminders still ahead, soonest first */
export function learnRems(s: State, now: Date): LearnRemRow[] {
  const out: LearnRemRow[] = [];
  for (const [id, r] of Object.entries(s.learnRem || {})) {
    const a = ARTS.find((x) => x.id === id), k = tkey(r.time);
    if (!a || k == null) continue;
    const date = at(r.iso, k);
    if (date.getTime() > now.getTime()) out.push({ id, ...learnText(a), time: r.time, date });
  }
  return out.sort((x, y) => x.date.getTime() - y.date.getTime());
}
/** This article's Learn reminder, if it is still ahead. The same rule as learnRems(). */
export function learnRemFor(s: State, id: string, now: Date): LearnRemRow | null {
  return learnRems(s, now).find((r) => r.id === id) ?? null;
}

/** SomaWay 1.1 set Learn reminders on the phone with no id. The article one was for, from its words. */
export function oldLearnId(title: string | null, body: string | null): string | null {
  return ARTS.find((a) => { const x = learnText(a); return x.title === title && x.body === body; })?.id ?? null;
}

/** Every notification in your state, leaving out one-time ones that go off within `lead` ms */
function wanted(s: State, now: Date, lead: number): Sched[] {
  if (!s.onboarded || s.demo) return [];
  const out: Sched[] = [], soon = new Date(now.getTime() + lead);
  if (s.notifOK) {
    // planReminders() leaves out what goes off within LEAD_MS of the time it is given
    for (const p of planReminders(s, new Date(soon.getTime() - LEAD_MS))) {
      const trig: Trig | null = p.repeat === 'weekly' ? { type: 'weekly', weekday: p.weekday ?? 1, hour: p.hour, minute: p.minute }
        : p.repeat === 'daily' ? { type: 'daily', hour: p.hour, minute: p.minute }
        : p.date ? { type: 'date', date: p.date } : null;
      if (trig) out.push({ id: ID.auto + p.key, kind: p.kind, title: p.title, body: p.body, url: p.url, trig });
    }
  }
  for (const [k, t] of Object.entries(s.tipRem || {})) {
    const n = tipRemNote(s, k, t); if (!n) continue;
    const date = at(n.iso, n.min);
    if (date.getTime() > soon.getTime()) out.push({ id: ID.tip + k, kind: 'tip', title: n.title, body: n.body, url: TIP_URL, trig: { type: 'date', date } });
  }
  for (const r of learnRems(s, soon)) out.push({ id: ID.learn + r.id, kind: 'learn', title: r.title, body: r.body, url: `/learn/${r.id}`, trig: { type: 'date', date: r.date } });
  return out;
}

/**
 * Every notification SomaWay should put on the phone right now.
 * - Nothing before setup is done, and nothing in the demo (the demo never touches your phone).
 * - Plan reminders (Sunday, check-ins, Stormy days, forecast changes, shifts and deadlines)
 *   only once you allowed notifications in SomaWay (state.notifOK).
 * - Tip and Learn reminders whenever you set one.
 * - One-time reminders at least LEAD_MS away.
 */
export function schedule(s: State, now: Date = new Date()): Sched[] {
  return wanted(s, now, LEAD_MS);
}

/** One of SomaWay's notifications on the phone: its id and the signature it was set with */
export interface OnPhone { id: string; sig: unknown }
/**
 * What reschedule() changes on the phone.
 * - cancel: ours that are no longer in your state. Anything still in your state that hasn't gone off stays, however soon.
 * - put: what is new or changed and at least LEAD_MS away. `full` puts all of those again.
 */
export function changes(s: State, now: Date, have: OnPhone[], full = false): { cancel: string[]; put: Sched[] } {
  const want = schedule(s, now), keep = new Set([...wanted(s, now, 0), ...want].map((x) => x.id)), sigs = new Map(have.map((h) => [h.id, h.sig]));
  return {
    cancel: have.filter((h) => !keep.has(h.id)).map((h) => h.id),
    put: want.filter((x) => full || sigs.get(x.id) !== sig(x)),
  };
}

/** Changes whenever what she sees, where a tap goes, or when it goes off changes. Unchanged ones are left alone. */
export function sig(x: Sched): string {
  const t = x.trig;
  return JSON.stringify([x.title, x.body, x.url, t.type === 'date' ? t.date.getTime() : t]);
}
