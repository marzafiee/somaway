// A summary for a counsellor or doctor. She picks what goes in, sees it first, and shares it herself.
import { addDays, andJ, cap, dLabel, dObj, FULL, fmtSl, fmtT, MON3, wdOf, type Day } from './dates';
import { clsH, hours, itemsOn, counts, todayIso } from './forecast';
import { BL, bodyOf, entsOf, FW, fwOf } from './body';
import { dayMove, dayWater, glasses, trackOf } from './track';
import type { State } from './types';

export type SumKey = 'sleep' | 'energy' | 'words' | 'busy' | 'helped' | 'move' | 'water' | 'notes';
/** What she can put in, with the line under each choice */
export const SUM_ROWS: [SumKey, string, string][] = [
  ['sleep', 'Sleep against your goal', 'Hours each day and your goal'],
  ['energy', 'Energy each day', 'From your check-ins'],
  ['words', 'How you felt', 'Your own words, like Stressed or Calm'],
  ['busy', 'Busy days', 'Shifts, classes and deadlines'],
  ['helped', 'What helped', 'From your check-ins'],
  ['move', 'Movement', 'Days you moved and for how long'],
  ['water', 'Water', 'Glasses a day, from your check-ins'],
  ['notes', 'Your notes', 'Private unless you tick this'],
];
/** Notes, movement and water stay out until she ticks them */
export const SUM_START: Record<SumKey, boolean> = { sleep: true, energy: true, words: true, busy: true, helped: true, move: false, water: false, notes: false };
/** The choices to show: movement and water only when she tracks them or has logged some */
export function sumRows(s: State) {
  const t = trackOf(s.track), B = Object.values(s.bodyLog || {});
  return SUM_ROWS.filter(([k]) => (k === 'move' ? t.move || B.some((b) => dayMove(b).moved) : k === 'water' ? t.water || B.some((b) => dayWater(b) != null) : true));
}

export interface SumBar { h: number | null; lo: boolean }
export interface SumRow { k: SumKey; l: string; t: string; bars?: SumBar[] }
export interface Summary { meta: string; title: string; rows: SumRow[]; foot: string }

/** The days in the summary: today and the days before it, oldest first */
export function sumDays(s: State, wk: 2 | 4) { const ti = todayIso(s); return Array.from({ length: wk * 7 }, (_, i) => addDays(ti, i - wk * 7 + 1)); }

function dm(iso: string) { const d = dObj(iso); return `${d.getUTCDate()} ${MON3[d.getUTCMonth()]}`; }
function span(a: string, b: string) { const ya = a.slice(0, 4), yb = b.slice(0, 4); return ya === yb ? `${dm(a)} to ${dm(b)} ${yb}` : `${dm(a)} ${ya} to ${dm(b)} ${yb}`; }
const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** What made a day busy, in words: "class, a shift and Essay due at 5:00 PM" */
export function busyBits(s: State, iso: string) {
  const it = itemsOn(s, iso).filter((i) => counts(s, i, iso)), sh = it.filter((i) => i.type === 'shift').length, out: string[] = [];
  if (clsH(s, iso) > 0) out.push('class');
  if (sh) out.push(sh === 1 ? 'a shift' : `${sh} shifts`);
  it.filter((i) => i.type === 'deadline').forEach((i) => out.push(i.due ? `${i.title} due at ${fmtT(i.due)}` : `${i.title} due`));
  return out;
}

export function summary(s: State, wk: 2 | 4, inc: Partial<Record<SumKey, boolean>>): Summary {
  const D = sumDays(s, wk), B = D.map((iso) => ({ iso, d: wdOf(iso), b: bodyOf(s, iso) })), g = s.sleepGoal, rows: SumRow[] = [];
  if (inc.sleep) {
    const sl = B.filter((x) => x.b && x.b.sl != null), v = (x: (typeof B)[number]) => (x.b as { sl: number }).sl;
    let t = 'No sleep logged in this time.';
    if (sl.length) {
      const a = sl.reduce((m, x) => m + v(x), 0) / sl.length, un = sl.filter((x) => v(x) < g), ush = un.filter((x) => itemsOn(s, x.iso).some((i) => i.type === 'shift')).length;
      t = `Average ${fmtSl(Math.round(a * 6) * 10)} a day, goal ${fmtSl(Math.round(g * 60))}. Under goal on ${un.length} of ${sl.length} days${un.length && ush >= un.length / 2 ? ', mostly shift days' : ''}.`;
    }
    rows.push({ k: 'sleep', l: 'Sleep', t, bars: B.map((x) => { const h = x.b && x.b.sl != null ? x.b.sl : null; return { h: h == null ? null : Math.min(h, 9) / 9, lo: h != null && h < g - 1 }; }) });
  }
  if (inc.energy) {
    const ci = B.filter((x) => x.b && x.b.en != null), lo = ci.filter((x) => (x.b as { en: number }).en <= 1), c: Partial<Record<Day, number>> = {};
    lo.forEach((x) => (c[x.d] = (c[x.d] || 0) + 1));
    const top = (Object.keys(c) as Day[]).filter((d) => (c[d] || 0) >= 2).sort((a, b) => (c[b] || 0) - (c[a] || 0)).slice(0, 2);
    rows.push({ k: 'energy', l: 'Energy', t: !ci.length ? 'No check-ins in this time.' : !lo.length ? `No Low or Empty days in ${ci.length} check-in ${ci.length === 1 ? 'day' : 'days'}.`
      : `${BL[1]} or ${BL[0]} on ${lo.length} of ${ci.length} check-in days${top.length ? `, most often on ${andJ(top.map((d) => FULL[d] + 's'))}` : ''}.` });
  }
  if (inc.words) {
    const c: Record<string, number> = {}, o = (w: string) => { const i = FW.indexOf(w); return i < 0 ? 99 : i; };
    B.forEach((x) => fwOf(x.b).forEach((w) => (c[w] = (c[w] || 0) + 1)));
    const w = Object.keys(c).sort((a, b) => c[b] - c[a] || o(a) - o(b)).slice(0, 5);
    rows.push({ k: 'words', l: 'Words used', t: w.length ? w.map((x) => `${x} ×${c[x]}`).join(', ') : 'No words picked in this time.' });
  }
  if (inc.busy) {
    let top = '', th = 0;
    D.forEach((iso) => { const h = hours(s, iso); if (h > th) { th = h; top = iso; } });
    const bits = top ? busyBits(s, top) : [], sl = top ? bodyOf(s, top)?.sl : null;
    rows.push({ k: 'busy', l: 'Busiest day', t: !top || !bits.length ? 'No shifts, classes or deadlines in this time.'
      : `${dLabel(top)}: ${andJ(bits)}.${sl != null ? ` Slept ${fmtSl(Math.round(sl * 60))} before it.` : ''}` });
  }
  if (inc.helped) rows.push({ k: 'helped', l: 'What helped', t: s.helped && s.helped.length ? cap(andJ(s.helped.map(lc))) + '.' : 'Nothing added in this time.' });
  if (inc.move) {
    const M = B.map((x) => dayMove(x.b)).filter((m) => m.moved), min = M.reduce((a, m) => a + m.min, 0);
    rows.push({ k: 'move', l: 'Movement', t: M.length ? `Moved on ${M.length} ${M.length === 1 ? 'day' : 'days'}${min ? `, ${min} min in all` : ''}.` : 'No movement logged in this time.' });
  }
  if (inc.water) {
    const W = B.map((x) => dayWater(x.b)).filter((n): n is number => n != null), a = W.length ? Math.round(W.reduce((x, y) => x + y, 0) / W.length) : 0;
    rows.push({ k: 'water', l: 'Water', t: W.length ? `About ${glasses(a)} a day, on ${W.length} ${W.length === 1 ? 'day' : 'days'} logged.` : 'No water logged in this time.' });
  }
  if (inc.notes) {
    const N: string[] = [];
    B.forEach((x) => entsOf(x.b).forEach((e) => { if (e.note && e.note.trim()) N.push(`"${e.note.trim()}" (${dLabel(x.iso)})`); }));
    rows.push({ k: 'notes', l: 'Notes', t: N.length ? N.join('\n') : 'No notes in this time.' });
  }
  const nm = (s.name || '').trim();
  return { meta: `SomaWay summary · ${span(D[0], D[D.length - 1])}`, title: `${nm ? nm + "'s" : 'Your'} last ${wk === 2 ? 'two' : 'four'} weeks`, rows, foot: "Self-reported in SomaWay. It isn't a medical record." };
}

/** The summary as plain text, for the share sheet */
export function summaryText(m: Summary) {
  return [m.meta, m.title, '', ...m.rows.map((r) => `${r.l}\n${r.t}`).join('\n\n').split('\n'), '', m.foot].join('\n');
}
