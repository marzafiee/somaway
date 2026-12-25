// Learn articles and how-to tips shown on Today ("Picked for your week").
import { andJ, FULL, fmtH, fmtR, wdOf, weekIsos } from './dates';
import { focusMon, stormDay, shiftOn } from './forecast';
import { lwk } from './body';
import { courses, weekMins } from './classes';
import type { State } from './types';

export interface Article { id: string; t: string; r: string; c: string; ic: string; intro: (s: State) => string; tips: [string, string][] }
export const ARTS: Article[] = [
  { id: 'sleep', t: 'Sleep before a stormy day', r: '2 min read', c: '#DCE6FF', ic: 'moon',
    intro: (s) => { const sd = stormDay(s); return sd ? `Your ${FULL[wdOf(sd)]} looks Stormy. A good night before helps more than a late night of prep.` : 'A good night before a full day helps more than a late night of prep.'; },
    tips: [['Pick a lights-out time tonight.', 'Set a reminder for a time that suits you.'], ['Do the hard prep earlier.', 'Your focus drops after midnight anyway.'], ['Phone across the room.', 'Start 30 minutes before bed.']] },
  { id: 'eat', t: 'Eating on shift days', r: '2 min read', c: '#FFE9C7', ic: 'meal',
    intro: (s) => { const sd = weekIsos(focusMon(s)).filter((i) => shiftOn(s, i)); const f = sd[0] && shiftOn(s, sd[0]); return f ? `You work ${fmtR(f.start, f.end)} on ${andJ(sd.map((i) => FULL[wdOf(i)]))}, right through lunch.` : 'Long shifts make it easy to skip a meal.'; },
    tips: [['Eat before you go in.', 'Something small beats nothing until evening.'], ['Pack one thing you can eat in two minutes.', 'Groundnuts, a banana or bread.'], ['Plan dinner before the shift.', 'So you are not deciding when you are tired.']] },
  { id: 'reset', t: 'A 5-minute reset between class and work', r: '1 min read', c: '#D9F2E3', ic: 'leaf',
    intro: () => 'Going straight from class to a shift leaves no room to switch. Five minutes is enough.',
    tips: [['Step outside.', 'Light and fresh air help more than scrolling.'], ['Breathe slowly.', 'In for 4, out for 6, five times.'], ['Name one thing.', 'Pick the one thing that matters most at work today.']] },
  { id: 'empty', t: "Signs you're running on empty", r: '3 min read', c: '#FBE0DD', ic: 'pulse',
    intro: (s) => { const n = lwk(s).filter((x) => !x.fut && x.en != null && x.en <= 1).length; return n ? `Your energy was Low or Empty on ${n} days last week. Here is what to watch for.` : 'Running low often shows up before you feel exhausted.'; },
    tips: [['Watch for early signs.', 'Headaches, snapping at people and losing focus often come first.'], ['Two Low days close together is your cue.', 'Drop or move one thing that week.'], ['If it keeps happening, talk to someone.', 'A friend, a supervisor or a health professional.']] },
];

export interface Tip { id: string; t: string; ic: string; intro?: string; steps: [string, string][]; btn?: string; go?: string }
export const TIPS: Tip[] = [
  { id: 'again', t: 'Energy changed? Check in again', ic: 'reset', intro: 'Your energy can change a lot in one day. Add a check-in whenever it does, so you can see how your day really went.',
    steps: [['Tap Check in again on Today.', 'Or tap +, then tap how you feel now.'], ['Pick how your energy is now.', 'Adding it later? Change the time.'], ['See your whole day.', 'Today lists each check-in. Your week shows your latest.']], btn: 'Check in again', go: '/checkin?again=1' },
  { id: 'missed', t: 'Add an earlier day', ic: 'cal', intro: 'Forgot to check in yesterday? You can still add it. Any day you add helps your patterns.',
    steps: [['Tap the Today pill on the check-in card.', "You'll find it on Today and in the + menu."], ['Pick Yesterday or Other day.', 'You can also open a past day in Week.'], ['Tap your energy for that day.', 'That saves it. Add sleep or tags if you want.']],
    btn: 'Add yesterday', go: '/home?tab=today&ci=y' },
  { id: 'times', t: 'Pick your reminder times', ic: 'clock', intro: 'Reminders work best at times that fit your day.',
    steps: [['Tap a time below.', 'You can also find every reminder in Settings.'], ['Pick any time.', 'Use the quick times or the clock.'], ['Use the switch.', 'It turns that reminder on or off.']], btn: 'See all reminders', go: '/reminders' },
  { id: 'theme', t: 'Make SomaWay yours', ic: 'palette', intro: 'Pick colours you like, or switch to dark mode.',
    steps: [['Open Settings.', 'Appearance is near the top.'], ['Pick a mode.', 'Light, dark, or match your phone.'], ['Pick a theme.', 'Every theme works in light and dark mode.']], btn: 'Open Settings', go: '/settings' },
  { id: 'share', t: 'Share a moment with friends', ic: 'cam', intro: 'Send a photo and a caption. Friends never see your sleep or energy unless you add it.',
    steps: [['Take a photo.', 'Or pick one you already have.'], ['Pick who sees it.', 'A friend or a group.'], ['Tap Send.', 'Your phone opens the share sheet.']], btn: 'Share a moment', go: '/share' },
  { id: 'body', t: 'Meet your Body tab', ic: 'heart', intro: 'Your sleep, energy and busy hours side by side. More unlocks as you check in.',
    steps: [['Open the Body tab.', 'It sits next to Friends at the bottom.'], ['Check in for a few days.', 'Averages unlock after 3 days.'], ['Read what we noticed.', 'Patterns, not causes.']], btn: 'Open Body', go: '/home?tab=body' },
];

// ---------- feat/buddy: tips picked for the week, and one tip on Today ----------
// (imports kept here so the lines above stay untouched for merging)
import { addDays, fmtSl, fromKey, tkey } from './dates';
import { checkedIn, hasClass, isFirstWeek, itemsOn, nowKey, todayIso } from './forecast';
import { bodyOf, entsOf } from './body';

/** A tip with its words filled in for this week. go is a route, 'tour' to start the tour, or 'tab:<tab>' to open a tab. */
export interface TipV { id: string; t: string; ic: string; intro: string; steps: [string, string][]; btn: string; go: string; w: number }
interface TipRule { id: string; show?: (s: State) => boolean; done?: (s: State) => boolean; v: (s: State) => Omit<TipV, 'id'> }

const stepsOf = (id: string): [string, string][] => TIPS.find((x) => x.id === id)?.steps || [];
const introOf = (id: string) => TIPS.find((x) => x.id === id)?.intro || '';
const logged = (s: State, iso: string) => { const b = bodyOf(s, iso); return !!(b && (b.en != null || (b.ent && b.ent.length))); };
const yIso = (s: State) => addDays(todayIso(s), -1);
const stormOpen = (s: State) => { const sd = stormDay(s); return sd && !s.planned[focusMon(s)] && !s.reqs.some((r) => r.iso === sd) ? sd : null; };

const RULES: TipRule[] = [
  { id: 'tour', done: (s) => !!s.tourDone,
    v: (s) => ({ t: 'Take the 1-minute tour', ic: 'route', intro: 'A quick walk through Today, your week, the Body tab and Friends. We show one thing at a time.',
      steps: [['Tap Show me around.', 'We highlight one part of the app at a time.'], ['Tap Next to keep going.', 'Back goes one step back. Skip ends the tour.'], ['Watch it again any time.', 'Open your menu, then Take the tour.']],
      btn: 'Show me around', go: 'tour', w: isFirstWeek(s) ? 9 : 4 }) },
  // only for days she already had the app
  { id: 'missed', show: (s) => yIso(s) >= (s.firstUse || ''), done: (s) => logged(s, yIso(s)),
    v: (s) => { const d = FULL[wdOf(yIso(s))];
      return { t: 'Add an earlier day', ic: 'cal', intro: `Forgot to check in on ${d}? You can still add it. Any day you add helps your patterns.`, steps: stepsOf('missed'), btn: `Add ${d}`, go: '/home?tab=today&ci=y', w: isFirstWeek(s) ? 8 : 3 }; } },
  { id: 'again', show: (s) => checkedIn(s), done: (s) => entsOf(bodyOf(s, todayIso(s))).length > 1,
    v: () => ({ t: 'Energy changed? Check in again', ic: 'reset', intro: introOf('again'), steps: stepsOf('again'), btn: 'Check in again', go: '/checkin?again=1', w: 7 }) },
  { id: 'storm', show: (s) => !!stormOpen(s),
    v: (s) => { const sd = stormOpen(s) || stormDay(s) || '', d = sd ? FULL[wdOf(sd)] : '';
      return { t: `Plan your stormy ${d || 'day'}`, ic: 'flash', intro: `${d || 'Your day'} looks Stormy. Planning it now takes two minutes and saves a hard day.`,
        steps: [['Open the day.', 'See why it looks Stormy and what is planned.'], ['Pick a plan.', 'Ask for a shorter shift, a swap, or send a heads-up.'], ['Check the message, then send it.', 'SomaWay never sends anything on its own.']],
        btn: 'Open the day', go: `/day/${sd}`, w: 6 }; } },
  { id: 'theme', done: (s) => s.pal !== 'midnight',
    v: () => ({ t: 'Make SomaWay yours', ic: 'palette', intro: introOf('theme'),
      steps: [['Open Theme.', 'It is in your menu too.'], ['Pick a theme.', 'Every theme works in light and dark mode.'], ['Pick a mode.', 'Light, dark, or match your phone.']], btn: 'Open Theme', go: '/themes', w: 4 }) },
  { id: 'times', done: (s) => s.times.mon !== '7:30 AM' || s.times.sun !== '7:00 PM',
    v: () => ({ t: 'Pick your reminder times', ic: 'clock', intro: introOf('times'), steps: stepsOf('times'), btn: 'See all reminders', go: '/reminders', w: 3 }) },
  { id: 'share', done: (s) => s.moments.length > 0,
    v: () => ({ t: 'Share a moment with friends', ic: 'cam', intro: introOf('share'), steps: stepsOf('share'), btn: 'Share a moment', go: '/share', w: 2 }) },
  { id: 'body', done: (s) => !!s.bodySeen,
    v: (s) => ({ t: 'Meet your Body tab', ic: 'heart', intro: 'Your sleep, energy and busy hours side by side. More shows up as you check in.',
      steps: [['Open the Body tab.', 'It sits next to Friends at the bottom.'], ['Check in for a few days.', 'Averages show up after 3 days.'], ['Read what we noticed.', 'Tell us if it sounds like you.']],
      btn: 'Open Body', go: 'tab:body', w: isFirstWeek(s) ? 6 : 2 }) },
];

/** One tip, even if it is done (the Try it page can still open it) */
export function tipView(s: State, id: string): TipV | null { const r = RULES.find((x) => x.id === id); return r ? { id: r.id, ...r.v(s) } : null; }
/** Tips still worth showing, most useful first */
export function tipList(s: State): TipV[] {
  return RULES.filter((r) => (!r.show || r.show(s)) && !(r.done && r.done(s))).map((r) => ({ id: r.id, ...r.v(s) }))
    .map((t, i) => ({ t, i })).sort((a, b) => b.t.w - a.t.w || a.i - b.i).map((x) => x.t);
}
export type PickV = { k: 'tip'; tip: TipV; n: number; of: number } | { k: 'art'; art: Article };
/** Picked for your week: the top 3 tips mixed with the reads. A very useful tip (7 or more) goes first. */
export function learnRow(s: State): PickV[] {
  const T = tipList(s).slice(0, 3), o: PickV[] = [], tf = !!T[0] && T[0].w >= 7;
  for (let i = 0; i < Math.max(ARTS.length, T.length); i++) {
    if (tf && T[i]) o.push({ k: 'tip', tip: T[i], n: i + 1, of: T.length });
    if (ARTS[i]) o.push({ k: 'art', art: ARTS[i] });
    if (!tf && T[i]) o.push({ k: 'tip', tip: T[i], n: i + 1, of: T.length });
  }
  return o;
}

/* one tip inside the "Keep today light" card */
export interface DayBlock { s: number; e: number; k: string; title: string }
/** Class and timed plans on a day, in order (deadlines have no length, so they are left out) */
export function dayBlocks(s: State, iso: string): DayBlock[] {
  const B: DayBlock[] = [], c = s.classes;
  if (c && hasClass(s, iso)) { const a = tkey(c.start), b = tkey(c.end); if (a != null && b != null && b > a) B.push({ s: a, e: b, k: 'class', title: 'class' }); }
  itemsOn(s, iso).forEach((i) => {
    if (i.type === 'deadline') return;
    const a = tkey(i.start); let b = tkey(i.end);
    if (a == null) return;
    if (b == null) b = a + 60;
    if (b <= a) b += 720;
    B.push({ s: a, e: b, k: i.type, title: i.title });
  });
  return B.sort((x, y) => x.s - y.s);
}
/** When to turn the lights out the night before a day, to get her sleep goal before the first thing on it */
export function lightsOut(s: State, iso: string) {
  const need = Math.round(s.sleepGoal * 60), f = dayBlocks(s, iso)[0], early = !!f && f.s < 12 * 60;
  const wake = early ? Math.max(300, f.s - 90) : 420;
  const t = ((Math.floor((wake - need) / 15) * 15) % 1440 + 1440) % 1440;
  const what = f ? (f.k === 'class' ? 'class' : f.k === 'shift' ? 'shift' : f.title.toLowerCase()) : '';
  const why = early ? `your ${fromKey(wake)} alarm for ${FULL[wdOf(iso)]}'s ${fromKey(f.s)} ${what}` : `your usual ${fromKey(wake)} wake-up on ${FULL[wdOf(iso)]}`;
  return { t, wake, need, why };
}
export type TipKind = 'night' | 'rest';
/** end: when a break ends, so the reminder times stay inside it */
export interface TodayTip { k: string; kind: TipKind; ic: string; t: string; sub: string; ev: 'night' | 'class' | 'break' | 'day'; at: number; end?: number }
/** A break counts from 2 hours unless she picks another length in Your classes */
export const BRK = 120;
export const brkOf = (s: State) => s.brk ?? BRK;
/** The break lengths she can pick in Your classes, in minutes. 0: breaks don't count. */
export const BRK_OPTS: [number, string][] = [[30, '30 minutes'], [60, '1 hour'], [90, '1½ hours'], [120, '2 hours'], [180, '3 hours'], [0, "Don't count breaks"]];
/** The courses in Your classes: classes that still happen, by course */
export function classesNow(s: State) {
  const ti = todayIso(s);
  return courses({ ...s, items: s.items.filter((i) => i.type === 'class' && (i.repeat ? !i.until || i.until >= ti : i.date >= ti)) });
}
/** The line under Your classes in Settings: "3 courses · 9h a week" in the week you are planning */
export function classesSub(s: State) {
  const n = classesNow(s).length;
  return n ? `${n} ${n === 1 ? 'course' : 'courses'} · ${fmtH(weekMins(s, focusMon(s)) / 60)} a week` : 'Not added';
}
/** The line under Breaks between classes */
export function brkSub(s: State) {
  const o = BRK_OPTS.find(([m]) => m === brkOf(s));
  return !brkOf(s) ? 'Off. Step outside tips come after class.' : `Step outside tip: breaks of ${o ? o[1] : fmtSl(brkOf(s))} or more`;
}
/** The free stretches between a day's classes that count as a break: at least her break length, with no shift or other timed plan in them */
export function breaksOn(s: State, iso: string): { s: number; e: number }[] {
  const min = brkOf(s), B = dayBlocks(s, iso), out: { s: number; e: number }[] = [];
  if (!(min > 0)) return out;
  let end = -1;
  B.filter((b) => b.k === 'class').forEach((c) => {
    if (end >= 0 && c.s - end >= min && !B.some((x) => x.k !== 'class' && x.s < c.s && x.e > end)) out.push({ s: end, e: c.s });
    end = Math.max(end, c.e);
  });
  return out;
}
/** The time on a day for the tip: now on today, the start of a day ahead, the end of a day gone */
const clockOn = (s: State, iso: string) => { const t = todayIso(s); return iso === t ? nowKey(s) : iso < t ? 1440 : 0; };
const AWAKE = 'Daylight and a short walk help you feel more awake.';
export function todayTips(s: State, iso: string, now = clockOn(s, iso)): TodayTip[] {
  const ce = dayBlocks(s, iso).filter((b) => b.k === 'class').pop(), n = addDays(iso, 1), lo = lightsOut(s, n);
  // the next break with 30 minutes left, or the one her reminder is in, so the card and the reminder match
  const k = 'rest-' + iso, set = tkey((s.tipRem || {})[k]), bs = breaksOn(s, iso);
  const br = set != null ? bs.find((b) => set >= b.s && set < b.e) : bs.find((b) => b.e - now >= 30);
  const rest = br ? { t: 'Step outside in your break', sub: `You're free ${fromKey(br.s)} to ${fromKey(br.e)}. ${AWAKE}`, ev: 'break' as const, at: br.s, end: br.e }
    : { t: ce ? 'Step outside after class' : 'Step outside for a bit', sub: `${AWAKE} Go easy on yourself today.`, ev: ce ? 'class' as const : 'day' as const, at: ce ? ce.e : 12 * 60 };
  return [
    { k: 'night-' + n, kind: 'night', ic: 'moon', t: `Lights out by ${fromKey(lo.t)} tonight`, sub: `That's ${fmtSl(lo.need)} before ${lo.why}.`, ev: 'night', at: lo.t },
    { k, kind: 'rest', ic: 'sun', ...rest },
  ];
}
/** The first tip she has not turned down */
export function todayTip(s: State, iso: string) { return todayTips(s, iso).find((x) => !(s.tipNo || {})[x.k]) || null; }

const EVK: Record<TodayTip['ev'], { h: string; o: number[]; l: string[]; s: (t: string, end: string) => string }> = {
  night: { h: 'Lights out', o: [60, 30, 0], l: ['1 hour before', '30 minutes before', 'At lights out'], s: (t) => `Lights out is at ${t}.` },
  class: { h: 'After class', o: [0, -30, -60], l: ['When class ends', '30 minutes after', '1 hour after'], s: (t) => `Class ends at ${t}.` },
  break: { h: 'In your break', o: [0, -30, -60], l: ['When class ends', '30 minutes after', '1 hour after'], s: (t, end) => `Class ends at ${t}. Your next one starts at ${end}.` },
  day: { h: 'Today', o: [0, -60, -180], l: ['Around midday', 'Early afternoon', 'Later this afternoon'], s: () => 'Pick a time that suits your day.' },
};
/** Time for the walk itself, so a reminder in a break still leaves room to get outside */
const WALK = 20;
/** Remind me: three quick times around the tip, she picks one (or any time). In a break, only the times that leave room for the walk (always the first). */
export function remOpts(tip: TodayTip) {
  const e = EVK[tip.ev], room = tip.end != null ? tip.end - tip.at : Infinity;
  return { h: e.h, sub: e.s(fromKey(tip.at), fromKey(tip.end ?? 0)), opts: e.o.flatMap((o, i) => (i && WALK - o > room ? [] : [{ l: e.l[i], t: fromKey(((tip.at - o) % 1440 + 1440) % 1440) }])) };
}
/* Not for me: ask why, so the next tip fits better */
export const NOT_FOR_ME: Record<TipKind, string[]> = {
  night: ["I can't sleep that early", 'Wrong time', 'Too much on tonight', 'Something else'],
  rest: ['Not today', "I don't have time", "It doesn't help me", 'Something else'],
};
const NF_ALONE: Record<TipKind, number[]> = { night: [], rest: [2] };
/** Pick any. A reason that makes the others moot clears them. */
export function nfmToggle(kind: TipKind, cur: number[], i: number) {
  const x = NF_ALONE[kind];
  if (cur.includes(i)) return cur.filter((v) => v !== i);
  return x.includes(i) ? [i] : cur.filter((v) => !x.includes(v)).concat(i);
}
export function nfmMsg(kind: TipKind, picked: string[]) {
  if (kind === 'night' && picked.includes("I can't sleep that early")) return "Got it. We'll suggest a later time, or a short rest in the day.";
  return "Thanks. We'll suggest something else next time.";
}
/** What a tip reminder says and when it goes off (day + minutes), from its key and the time she picked */
export function tipRemNote(s: State, k: string, time: string) {
  const m = tkey(time);
  if (m == null) return null;
  const night = k.startsWith('night-'), d = k.slice(k.indexOf('-') + 1);
  if (night) return { title: 'Lights out soon', body: `Lights out by ${fromKey(lightsOut(s, d).t)} tonight. Phone across the room helps.`, iso: m < 12 * 60 ? d : addDays(d, -1), min: m };
  return { title: 'Step outside for a bit', body: 'Daylight and a short walk help you feel more awake.', iso: d, min: m };
}
/** Every tip reminder she set, so they can be added back when reminders are rebuilt */
export function tipRems(s: State) {
  return Object.entries(s.tipRem || {}).map(([k, t]) => tipRemNote(s, k, t)).filter((x): x is NonNullable<ReturnType<typeof tipRemNote>> => !!x);
}
