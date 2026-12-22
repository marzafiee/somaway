import { describe, expect, it } from '@jest/globals';
import { budNotes, checkOnFriend, dayPlan, nextNote, type TabK } from '../budNotes';
import { applyRest } from '../ask';
import { addDays, localIso } from '../dates';
import { focusMon } from '../forecast';
import { defaults, demoState } from '../state';
import type { BodyDay, State } from '../types';

const TABS: TabK[] = ['today', 'week', 'body', 'friends'];
const day = (en: number, sl: number | null = 7): BodyDay => ({ sl, en, tg: [], fw: [] });
/** A real (not demo) student who started a month ago, with check-ins on the last n days before today */
function student(n: number, o: Partial<State> = {}): State {
  const s = { ...defaults(), onboarded: true, firstUse: addDays(localIso(), -30), ...o };
  for (let k = 1; k <= n; k++) s.bodyLog[addDays(localIso(), -k)] = day(3);
  return s;
}
const has = (notes: string[], bit: string) => notes.some((t) => t.includes(bit));

describe('every tab, every state', () => {
  const states: [string, State][] = [
    ['demo sun', demoState('sun')], ['demo mon', demoState('mon')], ['demo tue', demoState('tue')],
    ['new', defaults()], ['3 days', student(3)], ['8 days', student(8)],
  ];
  it('has at least two different notes, so a tap always shows a new one', () => {
    states.forEach(([, s]) => TABS.forEach((t) => {
      const n = budNotes(s, t);
      expect(n.length).toBeGreaterThanOrEqual(2);
      expect(new Set(n).size).toBe(n.length);
    }));
  });
  it('keeps the copy short and plain', () => {
    states.forEach(([, s]) => TABS.forEach((t) => budNotes(s, t).forEach((n) => {
      expect(n.length).toBeLessThanOrEqual(90);
      expect(n).toMatch(/[.?]$/);
      expect(n).not.toMatch(/[—–]|!!|, not /);
      expect(n).not.toMatch(/undefined|null|NaN/);
    })));
  });
});

describe('Body', () => {
  it('nothing open yet: how many days until the first step', () => {
    const n = budNotes(student(1), 'body');
    expect(n[0]).toBe('2 more days of check-ins open your averages and the sleep chart.');
    expect(has(n, 'faded cards')).toBe(true);
    expect(has(n, 'No check-in today yet')).toBe(true);
  });
  it('one day to go says day', () => {
    expect(budNotes(student(2), 'body')[0]).toBe('1 more day of check-ins opens your averages and the sleep chart.');
  });
  it('some open: the next step, and what is ready', () => {
    const n = budNotes(student(5), 'body');
    expect(n[0]).toBe('2 more days of check-ins open what we noticed and your energy by day.');
    expect(n).toContain('Your most common tags are ready below.');
    expect(has(n, 'faded cards')).toBe(false);
  });
  it('a check-in today drops the nudge to check in', () => {
    const s = student(4);
    s.bodyLog[localIso()] = day(3);
    expect(has(budNotes(s, 'body'), 'No check-in today yet')).toBe(false);
  });
  it('all open: points to what we noticed and the counsellor summary, never to unlocking', () => {
    [student(8), demoState('sun')].forEach((s) => {
      const n = budNotes(s, 'body');
      expect(has(n, 'What we noticed')).toBe(true);
      expect(has(n, 'summary for a counsellor')).toBe(true);
      expect(n.some((t) => /unlock|more days?|faded/i.test(t))).toBe(false);
    });
  });
  it('all open in the first week: no counsellor summary, as Body does not show it yet', () => {
    const s = student(8, { firstUse: localIso() });
    expect(has(budNotes(s, 'body'), 'counsellor')).toBe(false);
  });
  it('once every pattern has an answer, says how to change it', () => {
    const s = demoState('sun');
    ['goal', 'sleep', 'head', 'bounce'].forEach((k) => (s.nv[k] = 'yes'));
    expect(budNotes(s, 'body')[0]).toBe('Changed your mind? Tap your answer in What we noticed to clear it.');
  });
});

describe('Today', () => {
  it('not checked in: start with the battery', () => {
    const n = budNotes(demoState('mon'), 'today');
    expect(n[0]).toBe('Tap a battery to check in. One tap is enough.');
    expect(n[1]).toBe('Today looks Clear. Room to breathe.');
  });
  it('checked in: lead with today\'s forecast, and no battery note', () => {
    const n = budNotes(demoState('tue'), 'today');
    expect(n[0]).toBe('Today looks Cloudy. Busier than usual.');
    expect(has(n, 'Tap a battery')).toBe(false);
    expect(has(n, 'Check in again')).toBe(true);
  });
  it('a short night makes today heavier, and says so', () => {
    const s = student(3);
    s.bodyLog[localIso()] = day(3, 5);
    expect(budNotes(s, 'today')[0]).toBe('After a short night, today looks Cloudy. Go easy tonight.');
  });
  it('asks for sleep when it is missing', () => {
    const s = student(3);
    s.bodyLog[localIso()] = day(1, null);
    const n = budNotes(s, 'today');
    expect(n[0]).toBe('After a low start, today looks Cloudy. Go easy tonight.');
    expect(n).toContain("Tap Edit on Your body to add last night's sleep.");
  });
  it('on an unplanned Sunday, nudges to plan the week', () => {
    expect(budNotes(demoState('sun'), 'today')).toContain("It's Sunday. Plan your week in about 2 minutes.");
    expect(has(budNotes(demoState('tue'), 'today'), 'Sunday')).toBe(false);
  });
});

describe('Week', () => {
  it('a Stormy day with no plan comes first after the Sunday nudge', () => {
    const n = budNotes(demoState('sun'), 'week');
    expect(n[0]).toBe("It's Sunday. Plan your week in about 2 minutes.");
    expect(n[1]).toBe('Wednesday looks Stormy and has no plan yet. Tap it to see why, then plan it.');
  });
  it('a sent message counts as a plan', () => {
    expect(budNotes(demoState('tue'), 'week')[0]).toBe('You planned for Wednesday. Tap it any time to see where things stand.');
  });
  it('a draft and a rest block each count', () => {
    const s = demoState('mon');
    s.reqs.push({ ...demoState('tue').reqs[0], iso: '2026-11-26', status: 'draft' });
    applyRest(s, '2026-11-25');
    expect(dayPlan(s, '2026-11-25')).toBe('rest');
    expect(dayPlan(s, '2026-11-26')).toBe('draft');
    expect(dayPlan(s, '2026-11-27')).toBe('none');
    const n = budNotes(s, 'week');
    expect(n).toContain('Wednesday has a rest block. Tap it to see what else could help.');
    expect(n).toContain('Your message for Thursday is still a draft. Finish it when you are ready.');
  });
  it('a Cloudy day coming says so', () => {
    expect(budNotes(demoState('mon'), 'week')).toContain('Tuesday looks Cloudy. Tap it to see what makes it busy.');
  });
  it('an empty week asks for shifts and deadlines', () => {
    expect(budNotes(student(0), 'week')).toContain('Your week looks empty. Tap Edit week to add your shifts and deadlines.');
  });
  it('a light week says there is room to breathe', () => {
    const s = student(0), mon = focusMon(s);
    s.items.push({ id: 1, type: 'other', title: 'Call home', date: mon, repeat: true });
    expect(budNotes(s, 'week')).toContain('No Cloudy or Stormy days ahead this week. Room to breathe.');
  });
});

describe('Friends', () => {
  it('no friends yet: how to find them', () => {
    const n = budNotes(defaults(), 'friends');
    expect(n[0]).toBe('Tap Search by username to find a friend.');
    expect(n).toContain('Friends only see what you send them.');
  });
  it('requests you sent and requests waiting for you', () => {
    const n = budNotes({ ...defaults(), sent: [{ n: 'Abena Owusu', u: 'abena.o' }], freq: [{ n: 'Kojo Mensah', u: 'kojo.m' }] }, 'friends');
    expect(n[0]).toBe('Kojo wants to be friends. Tap Accept to add them.');
    expect(n[1]).toBe('Waiting on Abena. Their moments show up here once they say yes.');
    expect(budNotes({ ...demoState('sun'), freq: [{ n: 'A B', u: 'a' }, { n: 'C D', u: 'c' }] }, 'friends')[0]).toBe('2 friend requests are waiting. Accept the ones you know.');
  });
  it('new moments, a friend running low, and unread messages', () => {
    const n = budNotes(demoState('sun'), 'friends');
    expect(n).toContain('Ama, Kofi and Esi shared moments. React or reply below.');
    expect(n).toContain('Esi shared Low yesterday. Tap Say hi to check in.');
    expect(n).toContain('You have 4 new messages. Tap a friend or group to read them.');
  });
  it('moments you reacted to and friends you wrote to drop off', () => {
    const s = demoState('sun');
    s.react = { 'ama.k': '❤️', 'kofi.a': '❤️' };
    s.chats['esi.b'] = [{ id: 1, me: true, text: 'hey', at: 'now' }];
    expect(checkOnFriend(s)).toBeNull();
    const n = budNotes(s, 'friends');
    expect(n).toContain('Esi shared a moment. React or reply below.');
    expect(has(n, 'Say hi')).toBe(false);
  });
});

describe('nextNote', () => {
  const N = ['a', 'b', 'c'];
  it('starts at the top, then goes round', () => {
    expect(nextNote(N)).toBe('a');
    expect(nextNote(N, 'a')).toBe('b');
    expect(nextNote(N, 'c')).toBe('a');
  });
  it('starts at the top when the last note is gone', () => {
    expect(nextNote(N, 'z')).toBe('a');
  });
  it('shows every note before it repeats one', () => {
    const n = budNotes(demoState('sun'), 'week'), seen: string[] = [];
    let last: string | undefined;
    n.forEach(() => { last = nextNote(n, last); seen.push(last); });
    expect(new Set(seen).size).toBe(n.length);
  });
  it('never shows the same note twice in a row, even when the notes change between taps', () => {
    const said: Partial<Record<TabK, string>> = {};
    [demoState('mon'), demoState('mon'), demoState('tue'), demoState('tue'), demoState('sun'), student(2), student(8)].forEach((s) => TABS.forEach((t) => {
      const x = nextNote(budNotes(s, t), said[t]);
      expect(x).not.toBe(said[t]);
      said[t] = x;
    }));
  });
});
