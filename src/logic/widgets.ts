// What each home screen widget says. Pure text, so the Widget page and a native widget can share it.
import { dayDiff, dLabel, FULL, fmtH, fmtSl, fmtT, wdOf } from './dates';
import { checkedIn, energyNow, fc, focusMon, hours, itemsOn, nowKey, sleepMin, stormDay, todayIso, todayBody } from './forecast';
import { BL, entsOf, sleepSub } from './body';
import type { Req, State, Weather } from './types';

/** The five widgets, in the order the gallery shows them */
export const WIDGETS: { k: string; t: string; d: string; sz: 'Large' | 'Medium' | 'Small'; ic: string }[] = [
  { k: 'soma', t: 'Your week', d: 'Your forecast for the week. Plan a Stormy day from your home screen.', sz: 'Large', ic: 'sun' },
  { k: 'body', t: 'Your body today', d: 'Sleep, energy and how you feel, plus one line for your week.', sz: 'Large', ic: 'heart' },
  { k: 'both', t: 'Body and week', d: 'One sentence that puts your body and your week together.', sz: 'Medium', ic: 'grid' },
  { k: 'tap', t: 'Tap to check in', d: 'Tap a battery and you are checked in. No need to open the app.', sz: 'Medium', ic: 'pulse' },
  { k: 'friends', t: 'Friends', d: 'The latest moment from your people. Tap it to react or reply.', sz: 'Small', ic: 'people' },
];

const day = (iso: string) => FULL[wdOf(iso)];
export function greet(s: State) { return (nowKey(s) < 12 * 60 ? 'Morning' : 'Evening') + (s.name ? ', ' + s.name : ''); }
/** Sunday, and next week has no plan yet */
export function unplanned(s: State) { return wdOf(todayIso(s)) === 'Sun' && !s.planned[focusMon(s)]; }
function supName(s: State, r: Req) { return s.sups.find((x) => x.id === r.to)?.name || 'your supervisor'; }
/** A request that was sent a day or more ago with no answer yet */
export function waitingReply(s: State) {
  const ti = todayIso(s);
  return s.reqs.find((r) => r.status === 'sent' && !r.reply && (r.sentIso ? ti > r.sentIso : true)) || null;
}
function lastReq(s: State) { return s.reqs[s.reqs.length - 1] || null; }
/** Checked in today, with an energy */
function ci(s: State) { return checkedIn(s) && energyNow(s) != null; }
function slTxt(s: State) { const m = sleepMin(s); return m != null ? fmtSl(m) : null; }
/** Today's words and tags, no repeats */
export function todayWords(s: State) { const b = todayBody(s); if (!b) return []; const E = entsOf(b); return [...b.fw, ...b.tg, ...E.flatMap((e) => [...e.fw, ...e.tg])].filter((w, i, a) => a.indexOf(w) === i); }

/** "A shift and your Stats essay. 9h busy." */
export function dayLineW(s: State, iso: string) {
  const it = itemsOn(s, iso), sh = it.find((i) => i.type === 'shift'), dl = it.filter((i) => i.type === 'deadline' && !i.done), p: string[] = [];
  if (sh) p.push('a shift');
  if (dl.length) p.push(dl.length === 1 ? 'your ' + dl[0].title : dl.length + ' deadlines');
  const t = p.join(' and ');
  return (t ? t[0].toUpperCase() + t.slice(1) + '. ' : '') + fmtH(hours(s, iso)) + ' busy.';
}

/** The big "Your week" widget */
export function weekWidget(s: State): { date: string; title: string; sub: string; act: string; strip: boolean } {
  const date = dLabel(todayIso(s)), sun = wdOf(todayIso(s)) === 'Sun', strip = !unplanned(s);
  const w = (title: string, sub = '', act = '') => ({ date, title, sub, act, strip });
  if (unplanned(s)) return w("Your week isn't planned yet.", 'Add shifts and deadlines to see your forecast.', 'Plan your week · 2 min');
  const wr = waitingReply(s);
  if (wr && !sun) return w(`Did ${supName(s, wr)} reply about ${day(wr.iso)}?`, 'Only you see this.', 'Answer');
  if (!checkedIn(s) && !sun) return w(`${greet(s)}.`, "How's your body doing? 20 seconds.", 'Check in');
  const en = energyNow(s), sl = slTxt(s);
  const sub = checkedIn(s) && !sun ? [`Energy ${en != null ? BL[en] : 'Good'}`, sl ? `${sl} sleep` : ''].filter(Boolean).join(' · ') : '';
  const r = lastReq(s);
  if (r && r.reply === 'agreed') return w(`Your ${day(r.iso)} is lighter now.`, sub);
  if (r && r.status === 'sent' && !r.reply) return w(`Request sent to ${supName(s, r)}.`, sub || `Waiting for a reply · ${r.at}`);
  if (r && r.status === 'draft') return w(`Your message for ${day(r.iso)} is a draft.`, sub, 'Finish it');
  const sd = stormDay(s);
  return sd ? w(`Your ${day(sd)} looks Stormy.`, sub, 'Plan it') : w('A steady week ahead.', sub);
}

/** One line about your week, under the body and check-in widgets */
export function weekLine(s: State): { ic: string; wx?: Weather; b: string; s: string } {
  if (unplanned(s)) return { ic: 'wx', wx: 'Cloudy', b: "Your week isn't planned yet.", s: 'Add shifts and deadlines. 2 min.' };
  const wr = waitingReply(s);
  if (wr) return { ic: 'msg', b: `Did ${supName(s, wr)} reply?`, s: `About your ${day(wr.iso)} shift. Only you see this.` };
  const r = lastReq(s);
  if (r && r.reply === 'agreed') return { ic: 'wx', wx: fc(s, r.iso), b: r.ask === 'short' && !r.swapTo ? `Your ${day(r.iso)} shift is shorter now.` : `Your ${day(r.iso)} is lighter now.`, s: r.swapTo ? `Your shift moved to ${day(r.swapTo)}, this week only.` : `${supName(s, r)} said yes.` };
  if (r && r.status === 'sent' && !r.reply) return { ic: 'send', b: `Request sent to ${supName(s, r)}.`, s: `Waiting for a reply · ${r.at}` };
  if (r && r.status === 'draft') return { ic: 'edit', b: `Your message for ${day(r.iso)} is a draft.`, s: 'Finish it when you are ready.' };
  const sd = stormDay(s);
  if (sd) return { ic: 'wx', wx: 'Stormy', b: `Your ${day(sd)} looks Stormy.`, s: dayLineW(s, sd) };
  return { ic: 'wx', wx: 'Clear', b: 'A steady week ahead.', s: 'No Stormy days this week.' };
}

/** "Your body today": sleep, energy and body tiles */
export function bodyTiles(s: State) {
  const c = ci(s), m = sleepMin(s), E = entsOf(todayBody(s)), L = E[E.length - 1], en = energyNow(s), ws = todayWords(s);
  const pct = m == null ? 6 : Math.max(6, Math.min(100, Math.round((m / (s.sleepGoal * 60)) * 100)));
  return {
    sleep: { v: m != null ? fmtSl(m) : 'Not yet', note: m != null ? sleepSub(s, m).replace(/ your \S+( \S+)? goal/, ' goal') : 'After you check in', pct },
    energy: { en: c ? en : null, v: c && en != null ? BL[en] : 'Not yet', note: c ? (L && L.t ? 'Checked in ' + fmtT(L.t) : 'Checked in') : 'Tap to check in' },
    body: { v: ws.length ? ws[0] : c ? 'All good' : 'Not yet', note: `${ws.length > 1 ? '+' + (ws.length - 1) + ' more · ' : ''}${c && L && L.t ? 'Added ' + fmtT(L.t) : 'After you check in'}` },
  };
}

/** "Body and week": a title and one sentence */
export function bothText(s: State): [string, string] {
  const c = ci(s), sl = slTxt(s), e = energyNow(s), en = e != null ? BL[e] : '', sd = stormDay(s), ti = todayIso(s);
  const ahead = sd ? dayDiff(ti, sd) : 9, m = sleepMin(s);
  const low = c && ((m != null && m < 360) || (e != null && e <= 1));
  const slept = sl ? `You slept ${sl} and your energy is ${en}.` : `Your energy is ${en}.`;
  const after = sl ? ` after ${sl} of sleep` : '';
  if (unplanned(s)) return ['Plan tonight, rest easier.', `${sl ? `You slept ${sl} last night. ` : ''}Add your shifts and deadlines to see your week.`];
  if (!c) return [`${greet(s)}.`, `${sl ? `About ${sl} of sleep. ` : ''}${sd ? `Your ${day(sd)} looks Stormy. ` : ''}Check in to see what that means for today.`];
  if (sd && ahead === 0) return ['Pace yourself today.', `Today looks Stormy and your energy is ${en}. Take breaks where you can.`];
  if (low && sd && ahead > 0 && ahead <= 2) return ['Go easy tonight.', `${slept} Your ${day(sd)} looks Stormy, so rest up before it.`];
  if (low) return ['Take it slow today.', `${slept}${sd ? ` Your ${day(sd)} looks Stormy, but you have time to rest first.` : ' The rest of your week looks calm.'}`];
  if (sd && ahead > 0 && ahead <= 2) return ['Save some energy.', `You're at ${en}${after}. Your ${day(sd)} looks Stormy, so keep tonight light.`];
  return ["You're good to go.", `${en} energy${after}${sd ? `. Your ${day(sd)} looks Stormy later.` : ', and a steady week ahead.'}`];
}

/** "Tap to check in": a title and a line */
export function tapText(s: State): [string, string] {
  const E = entsOf(todayBody(s)), L = E[E.length - 1], sl = slTxt(s);
  if (L && L.en != null) return [`Checked in · ${BL[L.en]}`, `${sl ? sl + ' sleep · ' : ''}${L.t ? fmtT(L.t) + '. ' : ''}Tap again if it changes.`];
  return [`${greet(s)}. How's your body?`, `${sl ? `About ${sl} of sleep. ` : ''}Tap your energy to check in.`];
}

/** "Friends": the latest moment from your people */
export function friendMoment(s: State) {
  const f = s.friends.find((x) => x.cap && x.t);
  return f ? { n: f.n, u: f.u, line: `${f.en != null ? BL[f.en] + ' · ' : ''}${f.t}`, cap: f.cap || '', pic: f.pic } : null;
}
