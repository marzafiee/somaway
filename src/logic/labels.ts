import { fmtR, fmtT } from './dates';
import { TYPE_LABEL } from './forecast';
import { remLabel, remsOf } from './rems';
import type { Item, State } from './types';

export const REML: Record<string, string> = { none: 'No reminder', start: 'Reminder at start', '10m': 'Reminder 10 min before', '30m': 'Reminder 30 min before', '1h': 'Reminder 1 hour before', morning: 'Reminder that morning', '1d': 'Reminder 1 day before', '2d': 'Reminder 2 days before' };
/** Short labels for one preset. remLabel also covers times you pick. */
export const REMS: Record<string, string> = { none: 'No reminder', start: 'At start', '10m': '10 min before', '30m': '30 min before', '1h': '1 hour before', morning: 'Morning of', '1d': '1 day before', '2d': '2 days before' };
/** "1 hour before, 7:30 PM the day before". Empty with no reminders. */
export function remSum(i: Item) { return remsOf(i).map((r) => remLabel(r, i.type)).join(', '); }
/** "Shift · 12:00–4:30 PM · Every week · Reminder 1 hour before" */
export function itemSub(i: Item) {
  const p: string[] = [TYPE_LABEL[i.type]];
  if (i.type === 'deadline') { if (i.course) p.push(i.course); p.push(i.due ? `Due ${fmtT(i.due)}` : 'No set time'); }
  else if (i.start) p.push(fmtR(i.start, i.end));
  if (i.repeat) p.push('Every week');
  const rs = remsOf(i);
  if (rs.length) p.push(rs.length > 1 ? `Reminders ${remSum(i)}` : REML[rs[0]] || `Reminder ${remLabel(rs[0], i.type)}`);
  return p.join(' · ');
}
export function supOf(s: State, i: Item) { return i.sup ? s.sups.find((x) => x.id === i.sup) : undefined; }
