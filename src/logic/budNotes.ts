// What the cloud buddy says on each tab. The notes follow your day, your week and your progress,
// most useful first. Each tap on the buddy shows the next one.
import { andJ, cap, FULL, wdOf, weekIsos } from './dates';
import { bodyBump, checkedIn, energyNow, fc, focusMon, hours, itemsOn, LEGEND, sleepMin, stormDay, todayIso } from './forecast';
import { BL, bodyEarly, bodyOpen, ciDays, noticed, STEPS, UNLOCK } from './body';
import { lastReq } from './ask';
import type { Friend, State, Weather } from './types';

export type TabK = 'today' | 'week' | 'body' | 'friends';

const LEG = Object.fromEntries(LEGEND) as Record<Weather, string>;
const day = (iso: string) => FULL[wdOf(iso)];

/** Where a heavy day stands: a message sent, a message still in drafts, a rest block, or nothing yet */
export type DayPlan = 'sent' | 'draft' | 'rest' | 'none';
export function dayPlan(s: State, iso: string): DayPlan {
  const r = lastReq(s, iso);
  if (r) return r.status;
  return itemsOn(s, iso).some((i) => i.type === 'rest') ? 'rest' : 'none';
}
/** One line about a heavy day ahead and its plan. On Week the day is right there to tap. */
function planNote(s: State, iso: string, onWeek: boolean) {
  const d = day(iso), p = dayPlan(s, iso);
  if (p === 'draft') return `Your message for ${d} is still a draft. Finish it when you are ready.`;
  if (p === 'sent') return onWeek ? `You planned for ${d}. Tap it any time to see where things stand.` : `You planned for ${d}. Try to sleep well the night before.`;
  if (p === 'rest') return onWeek ? `${d} has a rest block. Tap it to see what else could help.` : `${d} has a rest block in the evening. Keep it free.`;
  if (fc(s, iso) === 'Cloudy') return `${d} looks Cloudy. Tap it to see what makes it busy.`;
  return onWeek ? `${d} looks Stormy and has no plan yet. Tap it to see why, then plan it.` : `${d} looks Stormy and has no plan yet. A small plan now makes it easier.`;
}
/** Sunday, and the week ahead isn't planned */
const sundayNote = (s: State) => (wdOf(todayIso(s)) === 'Sun' && !s.planned[focusMon(s)] ? ["It's Sunday. Plan your week in about 2 minutes."] : []);

/* ---------- Today ---------- */
function todayLine(s: State) {
  const ti = todayIso(s), w = fc(s, ti);
  if (bodyBump(s, ti)) {
    const sl = sleepMin(s), en = energyNow(s), short = sl != null && sl < 360, low = en != null && en <= 1;
    const why = short && low ? 'a short night and a low start' : short ? 'a short night' : 'a low start';
    return `After ${why}, today looks ${w}. ${w === 'Stormy' ? 'Keep today light.' : 'Go easy tonight.'}`;
  }
  return `${w === 'Clearing' ? 'Today is Clearing' : `Today looks ${w}`}. ${LEG[w]}`;
}
function todayNotes(s: State) {
  const ti = todayIso(s), sd = stormDay(s), ahead = sd && sd !== ti ? [planNote(s, sd, false)] : [];
  if (!checkedIn(s)) return ['Tap a battery to check in. One tap is enough.', todayLine(s), ...sundayNote(s), ...ahead, 'Check in so the forecast knows about a short night or a low start.'];
  return [
    todayLine(s), ...sundayNote(s), ...ahead,
    ...(sleepMin(s) == null ? ["Tap Edit on Your body to add last night's sleep."] : []),
    'Energy changed? Tap Check in again. Every check-in counts.',
  ];
}

/* ---------- Week ---------- */
function weekNotes(s: State) {
  const ti = todayIso(s), isos = weekIsos(focusMon(s)), ahead = isos.filter((x) => x > ti);
  const storms = ahead.filter((x) => fc(s, x) === 'Stormy'), cloudy = ahead.find((x) => fc(s, x) === 'Cloudy');
  const heavy = [...storms, ...(cloudy ? [cloudy] : [])].map((x) => planNote(s, x, true));
  const quiet = !isos.some((x) => hours(s, x) > 0)
    ? ['Your week looks empty. Tap Edit week to add your shifts and deadlines.']
    : heavy.length ? [] : ['No Cloudy or Stormy days ahead this week. Room to breathe.'];
  return [...sundayNote(s), ...heavy, ...quiet, 'Tap a day to see why it looks that way.', 'Tap the arrows to look back or plan ahead.', 'Not sure what the weather means? Tap What do these mean?'];
}

/* ---------- Body ---------- */
const SECTIONS = Object.keys(UNLOCK) as (keyof typeof UNLOCK)[];
function bodyNotes(s: State) {
  if (SECTIONS.every((k) => bodyOpen(s, k))) {
    const N = noticed(s), open = N.filter((x) => s.nv[x.k] == null);
    return [
      open.length ? 'Look at What we noticed. Tell us if each one sounds like you.'
        : N.length ? 'Changed your mind? Tap your answer in What we noticed to clear it.'
        : 'Add your sleep when you check in. It helps us spot patterns.',
      ...(bodyEarly(s) ? [] : ['Make a summary for a counsellor at the top. You choose what goes in.']),
      "Feeling drained? Read Signs you're running on empty. It takes 3 minutes.",
      'Keep checking in. Each week makes your patterns clearer.',
    ];
  }
  const n = ciDays(s), nx = STEPS.find((u) => n < u.n), done = STEPS.filter((u) => n >= u.n).pop();
  const opens = (k: number, what: string) => `${k} more ${k === 1 ? 'day of check-ins opens' : 'days of check-ins open'} ${what}.`;
  return [
    ...(nx ? [opens(nx.n - n, nx.what)] : []),
    ...(done ? [`${cap(done.what)} are ready below.`] : ['The faded cards show what you will see as you check in.']),
    ...(checkedIn(s) ? [] : ['No check-in today yet. Tap Check in now to count today.']),
    'Missed a day? Add it at the top. Earlier days count too.',
    'Patterns unlock as your check-ins add up.',
  ];
}

/* ---------- Friends ---------- */
/** The friend to check in on: they shared Low or Empty, and you haven't written to them yet. Friends tab uses it too. */
export function checkOnFriend(s: State): Friend | null {
  const low = s.friends.find((f) => f.cap && (f.en === 0 || f.en === 1));
  return low && !(s.chats[low.u] || []).some((m) => m.me && !m.react) ? low : null;
}
function friendNotes(s: State) {
  const fr = s.freq.map((f) => f.n.split(' ')[0]);
  const reqs = fr.length === 1 ? [`${fr[0]} wants to be friends. Tap Accept to add them.`] : fr.length ? [`${fr.length} friend requests are waiting. Accept the ones you know.`] : [];
  if (!s.friends.length) {
    const sent = s.sent.map((f) => f.n.split(' ')[0]);
    return [
      ...reqs, ...(sent.length ? [`Waiting on ${andJ(sent)}. Their moments show up here once they say yes.`] : []),
      'Tap Search by username to find a friend.', 'Share My code. Friends scan it to add you.', 'Friends only see what you send them.',
    ];
  }
  const fresh = s.friends.filter((f) => f.cap && !s.react[f.u]), low = checkOnFriend(s);
  const unread = Object.values(s.unread).reduce((a, b) => a + b, 0);
  return [
    ...reqs,
    ...(fresh.length ? [`${andJ(fresh.map((f) => f.n))} shared ${fresh.length === 1 ? 'a moment' : 'moments'}. React or reply below.`] : []),
    ...(low ? [`${low.n} shared ${BL[low.en ?? 1]} ${low.t === 'Yesterday' ? 'yesterday' : 'today'}. Tap Say hi to check in.`] : []),
    ...(unread ? [`You have ${unread} new ${unread === 1 ? 'message' : 'messages'}. Tap a friend or group to read them.`] : []),
    ...(s.groups.length ? [] : ['Tap New group to chat with close friends or a study group.']),
    'Share a moment. Your sleep and energy stay with you.',
    'Friends only see what you send them.',
  ];
}

/** Every note for a tab right now, most useful first. Always at least two, so a tap can always show a new one. */
export function budNotes(s: State, tab: TabK): string[] {
  const all = tab === 'today' ? todayNotes(s) : tab === 'week' ? weekNotes(s) : tab === 'body' ? bodyNotes(s) : friendNotes(s);
  return all.filter((t, i) => all.indexOf(t) === i);
}
/** The note after the one shown last time. The first tap, or a list that changed, starts from the top. */
export function nextNote(notes: string[], last?: string | null): string {
  const i = last == null ? -1 : notes.indexOf(last);
  return notes[(i + 1) % notes.length];
}
