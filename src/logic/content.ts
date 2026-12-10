// Learn articles and how-to tips shown on Today ("Picked for your week").
import { andJ, FULL, fmtR, wdOf, weekIsos } from './dates';
import { focusMon, stormDay, shiftOn } from './forecast';
import { lwk } from './body';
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
  { id: 'missed', t: 'Missed a day? Add it', ic: 'cal',
    steps: [['Tap the button below.', 'Or tap +, then Check in for another day.'], ['Pick your energy for that day.', 'Add tags if something was going on.'], ['Tap Save.', 'It shows up in your Body tab.']], btn: 'Add a missed day', go: '/checkin?pick=1' },
  { id: 'times', t: 'Pick your reminder times', ic: 'clock', intro: 'Reminders work best at times that fit your day.',
    steps: [['Open Settings.', 'Reminders are near the top.'], ['Tap a time.', 'Your Sunday planning time or your check-in time.'], ['Pick any time.', 'Use the quick times or set your own.']], btn: 'Open Settings', go: '/settings' },
  { id: 'theme', t: 'Make SomaWay yours', ic: 'palette', intro: 'Pick colours you like, or switch to dark mode.',
    steps: [['Open Settings.', 'Appearance is near the top.'], ['Pick a mode.', 'Light, dark, or match your phone.'], ['Pick a theme.', 'Every theme works in light and dark mode.']], btn: 'Open Settings', go: '/settings' },
  { id: 'share', t: 'Share a moment with friends', ic: 'cam', intro: 'Send a photo and a caption. Friends never see your sleep or energy unless you add it.',
    steps: [['Take a photo.', 'Or pick one you already have.'], ['Pick who sees it.', 'A friend or a group.'], ['Tap Send.', 'Your phone opens the share sheet.']], btn: 'Share a moment', go: '/share' },
  { id: 'body', t: 'Meet your Body tab', ic: 'heart', intro: 'Your sleep, energy and busy hours side by side. More unlocks as you check in.',
    steps: [['Open the Body tab.', 'It sits next to Friends at the bottom.'], ['Check in for a few days.', 'Averages unlock after 3 days.'], ['Read what we noticed.', 'Patterns, not causes.']], btn: 'Open Body', go: '/home?tab=body' },
];

// feat/checkin-v7: the earlier-days tip follows the day pill on the check-in card
const ADD_DAY: Partial<Tip> = {
  t: 'Add an earlier day', intro: 'Forgot to check in yesterday? You can still add it. Any day you add helps your patterns.',
  steps: [['Tap the Today pill on the check-in card.', "You'll find it on Today and in the + menu."], ['Pick Yesterday or Other day.', 'You can also open a past day in Week.'], ['Tap your energy for that day.', 'That saves it. Add sleep or tags if you want.']],
  btn: 'Add yesterday', go: '/home?tab=today&ci=y',
};
Object.assign(TIPS.find((x) => x.id === 'missed') || {}, ADD_DAY);
// ---------- feat/buddy: tips picked for the week, and one tip on Today ----------
// (imports kept here so the lines above stay untouched for merging)
import { addDays, fmtSl, fromKey, tkey } from './dates';
import { checkedIn, hasClass, isFirstWeek, itemsOn, todayIso } from './forecast';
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
      return { t: 'Forgot a day? Add it', ic: 'cal', intro: `Forgot to check in on ${d}? You can still add it. Your patterns get clearer with every day.`, steps: stepsOf('missed'), btn: `Add ${d}`, go: `/checkin?iso=${yIso(s)}`, w: isFirstWeek(s) ? 8 : 3 }; } },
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
    v: () => ({ t: 'Pick your reminder times', ic: 'clock', intro: introOf('times'), steps: stepsOf('times'), btn: 'Open Settings', go: '/settings', w: 3 }) },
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
export interface TodayTip { k: string; kind: TipKind; ic: string; t: string; sub: string; ev: 'night' | 'class' | 'day'; at: number }
export function todayTips(s: State, iso: string): TodayTip[] {
  const ce = dayBlocks(s, iso).find((b) => b.k === 'class'), n = addDays(iso, 1), lo = lightsOut(s, n);
  return [
    { k: 'night-' + n, kind: 'night', ic: 'moon', t: `Lights out by ${fromKey(lo.t)} tonight`, sub: `That's ${fmtSl(lo.need)} before ${lo.why}.`, ev: 'night', at: lo.t },
    { k: 'rest-' + iso, kind: 'rest', ic: 'sun', t: 'Step outside after class', sub: 'Daylight and a short walk help you feel more awake. Go easy on yourself today.', ev: ce ? 'class' : 'day', at: ce ? ce.e : 12 * 60 },
  ];
}
/** The first tip she has not turned down */
export function todayTip(s: State, iso: string) { return todayTips(s, iso).find((x) => !(s.tipNo || {})[x.k]) || null; }

const EVK = {
  night: { h: 'Lights out', o: [60, 30, 0], l: ['1 hour before', '30 minutes before', 'At lights out'], s: (t: string) => `Lights out is at ${t}.` },
  class: { h: 'After class', o: [0, -30, -60], l: ['When class ends', '30 minutes after', '1 hour after'], s: (t: string) => `Class ends at ${t}.` },
  day: { h: 'Today', o: [0, -60, -180], l: ['Around midday', 'Early afternoon', 'Later this afternoon'], s: () => 'Pick a time that suits your day.' },
};
/** Remind me: three quick times around the tip, she picks one (or any time) */
export function remOpts(tip: TodayTip) {
  const e = EVK[tip.ev], at = fromKey(tip.at);
  return { h: e.h, sub: e.s(at), opts: e.o.map((o, i) => ({ l: e.l[i], t: fromKey(((tip.at - o) % 1440 + 1440) % 1440) })) };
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
