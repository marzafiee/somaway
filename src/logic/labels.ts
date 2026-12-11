import { fmtR, fmtT } from './dates';
import { TYPE_LABEL } from './forecast';
import type { Item, State } from './types';

export const REML: Record<string, string> = { none: 'No reminder', start: 'Reminder at start', '30m': 'Reminder 30 min before', '1h': 'Reminder 1 hour before', morning: 'Reminder that morning', '1d': 'Reminder 1 day before', '2d': 'Reminder 2 days before' };
export const REMS: Record<string, string> = { none: 'No reminder', start: 'At start', '30m': '30 min before', '1h': '1 hour before', morning: 'Morning of', '1d': '1 day before', '2d': '2 days before' };
/** "Shift · 12:00–4:30 PM · Every week · Reminder 1 hour before" */
export function itemSub(i: Item) {
  const p: string[] = [TYPE_LABEL[i.type]];
  if (i.type === 'deadline') { if (i.course) p.push(i.course); p.push(i.due ? `Due ${fmtT(i.due)}` : 'No set time'); }
  else if (i.start) p.push(fmtR(i.start, i.end));
  if (i.repeat) p.push('Every week');
  if (i.rem && i.rem !== 'none') p.push(REML[i.rem]);
  return p.join(' · ');
}
export function supOf(s: State, i: Item) { return i.sup ? s.sups.find((x) => x.id === i.sup) : undefined; }
