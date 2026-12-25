// The Body tab and the Sunday review: what your check-ins say about last week.
import { addDays, andJ, DAYS, dNum, FULL, fmtH, wdOf, weekIsos, wkOf, type Day } from './dates';
import { BETTER, fcBase, focusMon, hours, isFirstWeek, reviewMon, shiftOn, clsH, base, todayIso, WORSE } from './forecast';
import { dayMove, trackOf } from './track';
import type { BodyDay, Dir, Entry, FcSug, State, Weather } from './types';

export const BL = ['Empty', 'Low', 'Half', 'Good', 'Full'];
export const FW = ['Stressed', 'Worried', 'Nervous', 'Drained', 'Foggy', 'Calm', 'Relaxed', 'Happy', 'Focused', 'Rested'];
export const TAGS = ['Headache', 'Tired', 'Skipped a meal', 'Cramps', 'Sick', 'Exercised'];
export const WHY_H = ['Shift right after class', 'Short sleep', 'Skipped a meal', 'Long walk', 'Too much at once', 'Felt sick'];
export const WHY_L = ['Slept well', 'Ate properly', 'A proper break', 'Friends', 'Light shift', 'Quiet time'];
export const HELP = ['Slept in', 'Ate properly', 'Time outside', 'Moved my body', 'Friends', 'Quiet time'];
/** How many days of check-ins each Body section needs */
export const UNLOCK = { avg: 3, chart: 3, words: 4, tags: 5, noticed: 7, energy: 7, move: 6 };
/** The three steps on the Body hero, and what each one opens */
export const STEPS = [
  { n: 3, l: 'Averages', what: 'your averages and the sleep chart' },
  { n: 5, l: 'Tags', what: 'your most common tags' },
  { n: 7, l: 'Patterns', what: 'what we noticed and your energy by day' },
];
/** The line under the steps: what the next step opens, and how many days it needs */
export function heroLine(n: number) {
  const nx = STEPS.find((u) => n < u.n);
  if (!nx) return 'Your Body tab is all set. Keep checking in to see more patterns.';
  const k = nx.n - n;
  return `Check in ${k} more ${k === 1 ? 'day' : 'days'} to see ${nx.what}.`;
}
/** Body sections that wait for more check-ins: their title and what they will show */
export const SOON: Record<keyof typeof UNLOCK, [string, string]> = {
  avg: ['Your averages', 'to show your averages'], words: ['In your words', 'to show the words you use most'], chart: ['Sleep vs busy hours', 'to draw this chart'],
  tags: ['Most common tags', 'to show your most common tags'], noticed: ['What we noticed', 'to spot patterns'], energy: ['Energy by day', 'to show your energy by day'],
  move: ['Moving and energy', "to compare your energy on days you moved and days you didn't"],
};
export function soonLine(k: keyof typeof UNLOCK, n: number) {
  const left = Math.max(1, UNLOCK[k] - n);
  return `We need ${left} more ${left === 1 ? 'day' : 'days'} of check-ins ${SOON[k][1]}.`;
}
/** Days before today she can still add with one tap (the Body hero) */
export function earlierDays(s: State) { const ti = todayIso(s); return [1, 2, 3].map((k) => addDays(ti, -k)); }
export function dayChipLabel(s: State, iso: string) { return iso === addDays(todayIso(s), -1) ? 'Yesterday' : `${wdOf(iso)} ${dNum(iso)}`; }

export function union(E: Entry[] | undefined, k: 'tg' | 'fw') {
  const u: string[] = [];
  (E || []).forEach((e) => (e[k] || []).forEach((t) => { if (!u.includes(t)) u.push(t); }));
  return u;
}
export function bodyOf(s: State, iso: string): BodyDay | null { return s.bodyLog[iso] || null; }
export function fwOf(b: BodyDay | null) { return !b ? [] : b.fw && b.fw.length ? b.fw : union(b.ent, 'fw'); }
export function entsOf(b: BodyDay | null): Entry[] { if (!b) return []; return b.ent && b.ent.length ? b.ent : b.en != null ? [{ t: '', en: b.en, tg: b.tg || [], fw: b.fw || [], note: b.note || '' }] : []; }
/** Days with at least one check-in */
export function ciDays(s: State) { return Object.keys(s.bodyLog).filter((k) => s.bodyLog[k] && s.bodyLog[k].en != null).length; }
/** The Body tab's first-week layout: in your first week, or until 7 days of check-ins. The demo skips it. */
export function bodyEarly(s: State) { return isFirstWeek(s) || (!s.demo && ciDays(s) < UNLOCK.noticed); }
/** A Body section shows once it has enough days of check-ins. The demo shows them all. */
export function bodyOpen(s: State, k: keyof typeof UNLOCK) { return s.demo || ciDays(s) >= UNLOCK[k]; }
export function avg(a: (number | null | undefined)[]) { const v = a.filter((x): x is number => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0; }
/** Sleep for a day in hours: the night plus any naps. Your goal counts naps, so Body does too. null when the night isn't logged. */
export function daySleep(sl: number | null | undefined, napM: number | null | undefined) { return sl == null ? null : sl + (napM || 0) / 60; }

/** The week the Body tab and the Sunday review look at */
export function bodyMon(s: State) { return isFirstWeek(s) ? wkOf(todayIso(s)) : reviewMon(s); }

export interface LRow { d: Day; iso: string; fut: boolean; h: number; sh: boolean; cls: boolean; sl: number | null; en: number | null; tg: string[]; fw: string[]; ent: Entry[] | null }
export function lwk(s: State, mon = bodyMon(s)): LRow[] {
  const ti = todayIso(s);
  return weekIsos(mon).map((iso) => {
    const fut = iso > ti, b = fut ? null : bodyOf(s, iso);
    return { d: wdOf(iso), iso, fut, h: hours(s, iso), sh: !!shiftOn(s, iso), cls: clsH(s, iso) > 0, sl: b ? daySleep(b.sl, s.naps && s.naps[iso]) : null, en: b && b.en != null ? b.en : null, tg: (b && b.tg) || [], fw: fwOf(b), ent: (b && b.ent) || null };
  });
}

export function story(s: State) {
  const L = lwk(s).filter((x) => !x.fut), low = L.filter((x) => x.en != null && x.en <= 1);
  if (!low.length) return { t: 'A steady week for your body.', s: `Sleep averaged ${fmtH(avg(L.map((x) => x.sl)))}. No Low or Empty days.` };
  const mid = low.every((x) => ['Tue', 'Wed', 'Thu'].includes(x.d));
  return {
    t: mid ? 'Your body ran low midweek.' : `Your body ran low on ${andJ(low.map((x) => FULL[x.d]))}.`,
    s: `${andJ(low.map((x) => x.d))}: about ${fmtH(Math.round(avg(low.map((x) => x.sl))))} sleep a night, energy ${andJ(low.map((x) => BL[x.en as number]))}, ${fmtH(low.reduce((a, x) => a + x.h, 0))} busy${low.length === 2 ? ' across both days' : low.length > 2 ? ' across those days' : ''}.`,
  };
}

/** Three tiles: average sleep, Low days, days with a check-in. No "missed" days: a day without a check-in just isn't counted. */
export function tiles(s: State) {
  const L = lwk(s).filter((x) => !x.fut), low = L.filter((x) => x.en != null && x.en <= 1), ci = L.filter((x) => x.en != null), sl = L.filter((x) => x.sl != null);
  return [
    { ic: 'moon', l: 'Avg sleep', v: sl.length ? fmtH(Math.round(avg(sl.map((x) => x.sl)) * 60) / 60) : '–', s: `Your goal: ${fmtH(s.sleepGoal)}` },
    { ic: 'bat', l: 'Low days', v: String(low.length), s: low.length ? andJ(low.map((x) => x.d)) : 'None' },
    { ic: 'check', l: 'Check-ins', v: String(ci.length), s: `${ci.length === 1 ? 'day' : 'days'} with a check-in` },
  ];
}

export interface Note { k: 'goal' | 'sleep' | 'head' | 'bounce' | 'move'; ic: string; src: string; t: string; s: string }
export function noticed(s: State): Note[] {
  const L = lwk(s), sh = L.filter((x) => x.sh && x.sl != null), ot = L.filter((x) => !x.sh && x.sl != null), out: Note[] = [];
  const S7 = 'From your sleep logs · last 7 days', sl = L.filter((x) => !x.fut && x.sl != null), g = s.sleepGoal;
  if (sl.length && g > 0) {
    const un = sl.filter((x) => (x.sl as number) < g), ov = sl.filter((x) => (x.sl as number) >= g), shd = sl.filter((x) => x.sh), allSh = shd.length > 0 && shd.every((x) => (x.sl as number) < g);
    const R: Record<string, number> = s.rested || {}, rs = sl.filter((x) => R[x.iso] != null), ry = rs.filter((x) => R[x.iso] === 2).length;
    out.push({ k: 'goal', ic: 'moon', src: S7, t: `Under your ${fmtH(g)} goal on ${un.length} of ${sl.length} days.`,
      s: `${allSh ? 'Every shift day was under. ' : ''}${ov.length ? andJ(ov.map((x) => x.d)) + (ov.length > 1 ? ' were' : ' was') + ' over.' : 'None were over.'}${rs.length ? ` You woke up rested on ${ry} of ${rs.length} days.` : ''}` });
  }
  if (sh.length && ot.length) {
    const df = avg(ot.map((x) => x.sl)) - avg(sh.map((x) => x.sl));
    if (df > 0.25) out.push({ k: 'sleep', ic: 'shift', src: S7, t: `On shift days you slept ${fmtH(Math.round(df * 6) / 6)} less.`, s: `${andJ(sh.map((x) => x.d))}, compared with your other days.` });
  }
  const hd = L.filter((x) => x.tg.includes('Headache')), HS = 'From your check-in tags';
  if (hd.length) {
    const lg = hd.filter((x) => { const k = DAYS.indexOf(x.d); return x.h >= 8 || (k > 0 && L[k - 1].h >= 8); });
    out.push(lg.length
      ? { k: 'head', ic: 'pulse', src: HS, t: lg.length === hd.length ? 'Headaches came on or after long days.' : 'Some headaches came after long days.', s: `${lg.length} of ${hd.length} headaches came on or after a day over 8h. Worth keeping an eye on.` }
      : { k: 'head', ic: 'pulse', src: HS, t: `Headaches came up ${hd.length === 1 ? 'once' : hd.length + ' times'}.`, s: 'None came on or after your long days.' });
  }
  let mi = -1;
  L.forEach((x, i) => { if (x.en != null && (mi < 0 || x.en < (L[mi].en as number))) mi = i; });
  if (mi >= 0) {
    const up = L.slice(mi + 1).find((x) => x.en != null && x.en >= 3);
    if (up) {
      const ui = L.indexOf(up), lt = L.slice(mi + 1, ui + 1).some((x) => x.h < L[mi].h);
      out.push({ k: 'bounce', ic: 'sun', src: 'From your energy check-ins', t: lt ? 'Your energy bounced back after a lighter day.' : 'Your energy bounced back.', s: `${BL[L[mi].en as number]} on ${L[mi].d}, ${BL[up.en as number]} by ${up.d}.` });
    }
  }
  const me = moveEnergy(s);
  if (me.ready) {
    const a = avg(me.on), b = avg(me.off), A = BL[Math.round(a)], B = BL[Math.round(b)];
    out.push({ k: 'move', ic: 'route', src: 'From your check-ins · last 14 days', t: a - b >= 0.5 ? 'Your energy was higher on days you moved.' : b - a >= 0.5 ? 'Your energy was lower on days you moved.' : 'Your energy was about the same on days you moved.',
      s: `${A} on average on the ${me.on.length} days you moved. ${B} on the ${me.off.length} days you didn't.` });
  }
  return out;
}
/** Energy on days she moved and didn't, last 14 days. n: days with both known. Ready at UNLOCK.move days, two with movement and two without. */
export function moveEnergy(s: State) {
  const ti = todayIso(s), on: number[] = [], off: number[] = [];
  for (let i = 0; i < 14; i++) {
    const b = bodyOf(s, addDays(ti, -i)), m = dayMove(b).moved;
    if (b && b.en != null && m != null) (m ? on : off).push(b.en);
  }
  const n = on.length + off.length;
  return { n, on, off, ready: trackOf(s.track).move && n >= UNLOCK.move && on.length >= 2 && off.length >= 2 };
}
/** The line under movement on the Body tab while the pattern waits. null when it's ready or movement is off. */
export function moveSoon(s: State) {
  const me = moveEnergy(s);
  return !trackOf(s.track).move || me.ready ? null : me.n < UNLOCK.move ? soonLine('move', me.n) : "We'll compare your energy once you have a few days with movement and a few without.";
}
/** Headaches last week that came on or after a long day (feeds the day's Why list) */
export function headacheCount(s: State) { return noticed(s).some((n) => n.k === 'head' && n.t.includes('long days')) ? lwk(s).filter((x) => x.tg.includes('Headache')).length : 0; }

type Cnt = [string, number][];
function count(rows: LRow[], k: 'fw' | 'tg'): Cnt {
  const c: Record<string, number> = {};
  rows.forEach((x) => x[k].forEach((w) => (c[w] = (c[w] || 0) + 1)));
  const o = (w: string) => { const i = FW.indexOf(w); return i < 0 ? 99 : i; };
  return Object.keys(c).sort((a, b) => c[b] - c[a] || o(a) - o(b)).map((w) => [w, c[w]]);
}
export function words(s: State) {
  const L = lwk(s).filter((x) => !x.fut), sh = L.filter((x) => x.sh), of = L.filter((x) => !x.sh);
  const a = count(sh, 'fw'), b = count(of, 'fw'), all = count(L, 'fw');
  if (!all.length) return null;
  if (sh.length && a.length) {
    const top = a[0], on = sh.filter((x) => x.fw.includes(top[0])).length;
    let ins = on === sh.length && sh.length > 1 ? `You said ${top[0]} on ${sh.length === 2 ? 'both' : 'all'} shift days.` : `${top[0]} came up most on shift days.`;
    const off = b.find(([w]) => !a.some(([x]) => x === w));
    if (off) ins += ` ${off[0]} only came on days off.`;
    return { groups: [{ label: `Shift days · ${sh.map((x) => x.d).join(', ')}`, chips: a }, ...(b.length ? [{ label: 'Days off', chips: b }] : [])], ins };
  }
  return { groups: [{ label: isFirstWeek(s) ? 'This week' : 'Last week', chips: all }], ins: `${all[0][0]} came up most.` };
}
export function commonTags(s: State) { return count(lwk(s).filter((x) => !x.fut), 'tg'); }

export function shiftVsOff(s: State) {
  const L = lwk(s).filter((x) => !x.fut), sh = L.filter((x) => x.sh && x.en != null), off = L.filter((x) => !x.sh && x.en != null);
  if (!sh.length || !off.length) return null;
  return `On shift days your energy was ${BL[Math.round(avg(sh.map((x) => x.en)))].toLowerCase()}. On days off it was ${BL[Math.round(avg(off.map((x) => x.en)))].toLowerCase()}.`;
}

/* ---------- forecast vs how you felt ---------- */
const LV: Record<Weather, number> = { Clear: 0, Clearing: 0, Cloudy: 1, Stormy: 2 };
const TO: Weather[] = ['Clear', 'Cloudy', 'Stormy'];
export const enLv = (e: number | null) => (e == null ? null : e <= 1 ? 2 : e === 2 ? 1 : 0);
export interface LwRow extends LRow { fc: Weather; dir: Dir | null }
export function lwRows(s: State, mon = bodyMon(s)): LwRow[] {
  return lwk(s, mon).map((x) => {
    const fc = base(s, x.iso), fl = enLv(x.en);
    return { ...x, fc, dir: fl == null ? null : fl > LV[fc] ? 'heavier' : fl < LV[fc] ? 'lighter' : null };
  });
}
export function gridSummary(R: LwRow[]) {
  const done = R.filter((x) => x.en != null), m = R.filter((x) => x.dir);
  return `${done.length - m.length} of ${done.length} days felt like the forecast.${m.length ? ` ${andJ(m.map((x) => FULL[x.d]))} felt ${m.length === 1 ? m[0].dir : 'different'}. Tap ${m.length === 1 ? 'it' : 'one'} to tell us more.` : ''}`;
}
/** After you explain a day that felt different, suggest the same change for that weekday this week. Never applied without a yes. */
export function makeSug(s: State, srcIso: string): FcSug | null {
  const m = s.mm[srcIso], src = lwRows(s).find((r) => r.iso === srcIso);
  if (!m || !src || src.en == null) return null;
  const iso = addDays(focusMon(s), (DAYS as readonly string[]).indexOf(src.d));
  if (iso <= todayIso(s) || s.fcAdj[iso] || !!shiftOn(s, iso) !== src.sh) return null;
  const from = base(s, iso), to = TO[enLv(src.en) as number];
  if ((m.dir === 'heavier' && LV[to] > LV[from]) || (m.dir === 'lighter' && LV[to] < LV[from])) return { iso, from, to, src: srcIso, dir: m.dir, status: 'pending', shown: false };
  return null;
}
/** "Look right?" Lighter / Heavier on a day */
export function fitTo(s: State, iso: string, dir: Dir) { const cur = fcBase(s, iso); return dir === 'heavier' ? WORSE[cur] : BETTER[cur]; }

export function thanks(s: State) {
  const L = lwk(s).filter((x) => !x.fut), low = L.filter((x) => x.en != null && x.en <= 1);
  if (!low.length) return { t: 'A steady week for your body.', s: 'No Low or Empty days.', q: 'What helped you feel good?' };
  const last = low[low.length - 1], rec = L.slice(L.indexOf(last) + 1).find((x) => x.en != null && x.en >= 3), mid = low.every((x) => ['Tue', 'Wed', 'Thu'].includes(x.d));
  return {
    t: mid ? 'Your body carried you through a heavy midweek.' : `Your body carried you through ${andJ(low.map((x) => FULL[x.d]))}.`,
    s: `${BL[last.en as number]} on ${FULL[last.d]}.${rec ? ` ${BL[rec.en as number]} by ${FULL[rec.d]}.` : ''}`,
    q: 'What helped it bounce back?',
  };
}

/* ---------- Today's body card ---------- */
export function sleepSub(s: State, min: number) { const d = Math.round(s.sleepGoal * 60 - min); return d > 0 ? `${d < 60 ? d + 'm' : fmtH(d / 60)} under your ${fmtH(s.sleepGoal)} goal` : `Above your ${fmtH(s.sleepGoal)} goal`; }
export function enSub(s: State, iso: string) {
  const b = bodyOf(s, iso), E = entsOf(b);
  if (!b || b.en == null) return '';
  if (E.length >= 2) { const a = E[E.length - 2], c = E[E.length - 1]; return a.en === c.en ? (a.t ? `Same as your ${a.t} check-in` : 'Same as your earlier check-in') : `${c.en > a.en ? 'Up' : 'Down'} from ${BL[a.en]}${a.t ? ` at ${a.t}` : ''}`; }
  const y = bodyOf(s, addDays(iso, -1));
  if (!y || y.en == null) return '';
  if (y.en === b.en) return 'Same as yesterday';
  return `${b.en > y.en ? 'Up' : 'Down'} from ${BL[y.en]} yesterday`;
}
/** Make a body day from its check-ins: latest energy, all tags and words */
export function rollUp(sl: number | null, ent: Entry[]): BodyDay {
  const E = ent.slice().sort((a, b) => (a.t && b.t ? tk(a.t) - tk(b.t) : 0));
  return { sl, en: E.length ? E[E.length - 1].en : null, tg: union(E, 'tg'), fw: union(E, 'fw'), ent: E };
}
function tk(t: string) { const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i); if (!m) return 0; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2]; }

/** One tap on the sleep goal: 15 minutes up or down. Any goal from 15 minutes to 24 hours is fine. */
export function stepSleepGoal(h: number, dir: 1 | -1) { return Math.min(24, Math.max(0.25, Math.round((h + dir * 0.25) * 4) / 4)); }
