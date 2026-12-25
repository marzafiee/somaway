import { describe, expect, it } from '@jest/globals';
import { brkSub, classesSub, learnRow, lightsOut, nfmMsg, nfmToggle, remOpts, tipList, tipRems, tipView, todayTip, todayTips } from '../content';
import { defaults, demoState } from '../state';
import type { State } from '../types';

const ids = (s: State) => tipList(s).map((t) => t.id);
const row = (s: State) => learnRow(s).map((p) => (p.k === 'tip' ? 'tip:' + p.tip.id : 'read:' + p.art.id));
function fresh(): State { return { ...defaults(), onboarded: true }; }

describe('tips picked for the week', () => {
  it('puts the tour first in the first week, before any read', () => {
    const s = fresh();
    expect(ids(s)).toEqual(['tour', 'body', 'theme', 'times', 'share']);
    expect(row(s).slice(0, 3)).toEqual(['tip:tour', 'read:sleep', 'tip:body']);
  });

  it('leads with a read when no tip is very useful', () => {
    const s = demoState('mon');
    expect(row(s).slice(0, 4)).toEqual(['read:sleep', 'tip:tour', 'read:eat', 'tip:theme']);
    const t = learnRow(s).find((p) => p.k === 'tip');
    expect(t).toMatchObject({ n: 1, of: 3 });
  });

  it('drops a tip once it is done', () => {
    const s = demoState('mon');
    s.tourDone = true; s.pal = 'sunrise'; s.times = { ...s.times, mon: '8:00 AM' };
    expect(ids(s)).toEqual(['share', 'body']);
    s.bodySeen = true;
    expect(ids(s)).toEqual(['share']);
  });

  it('offers check in again only after a check-in, until there are two', () => {
    const s = demoState('sun');
    expect(ids(s)[0]).toBe('again');
    s.bodyLog['2026-11-22'] = { ...s.bodyLog['2026-11-22'], ent: [{ t: '9:00 AM', en: 3, tg: [], fw: [], note: '' }, { t: '2:00 PM', en: 2, tg: [], fw: [], note: '' }] };
    expect(ids(s).includes('again')).toBe(false);
  });

  it('asks to plan the stormy day until the week is planned', () => {
    const s = demoState('sun');
    expect(tipView(s, 'storm')).toMatchObject({ t: 'Plan your stormy Wednesday', go: '/day/2026-11-25', btn: 'Open the day' });
    expect(ids(s).includes('storm')).toBe(true);
    expect(ids(demoState('mon')).includes('storm')).toBe(false);
  });

  it('names yesterday when a day has no check-in, and only after she had the app', () => {
    const s = demoState('mon');
    delete s.bodyLog['2026-11-22'];
    expect(tipView(s, 'missed')).toMatchObject({ t: 'Add an earlier day', btn: 'Add Sunday', go: '/home?tab=today&ci=y' });
    expect(tipView(s, 'missed')?.intro).toBe('Forgot to check in on Sunday? You can still add it. Any day you add helps your patterns.');
    expect(ids(s).includes('missed')).toBe(true);
    expect(ids(fresh()).includes('missed')).toBe(false);
  });
});

describe('one tip on a heavy day', () => {
  it('works back from the first class to a lights-out time', () => {
    const s = demoState('mon');
    expect(lightsOut(s, '2026-11-24')).toEqual({ t: 23 * 60 + 30, wake: 390, need: 420, why: "your 6:30 AM alarm for Tuesday's 8:00 AM class" });
    expect(todayTips(s, '2026-11-23')[0]).toMatchObject({ t: 'Lights out by 11:30 PM tonight', sub: "That's 7h before your 6:30 AM alarm for Tuesday's 8:00 AM class." });
  });

  it('uses a 7 AM wake-up on a day with nothing early', () => {
    const s = { ...fresh(), sleepGoal: 7.5 };
    expect(lightsOut(s, '2026-11-28')).toMatchObject({ t: 23 * 60 + 30, why: 'your usual 7:00 AM wake-up on Saturday' });
  });

  it('moves to the next tip when she says it is not for her', () => {
    const s = demoState('mon');
    expect(todayTip(s, '2026-11-23')?.kind).toBe('night');
    s.tipNo = { 'night-2026-11-24': ['Wrong time'] };
    expect(todayTip(s, '2026-11-23')?.kind).toBe('rest');
  });

  it('offers reminder times around the tip', () => {
    const t = todayTips(demoState('mon'), '2026-11-23');
    expect(remOpts(t[0]).opts.map((o) => o.t)).toEqual(['10:30 PM', '11:00 PM', '11:30 PM']);
    expect(remOpts(t[1])).toMatchObject({ h: 'After class', sub: 'Class ends at 11:00 AM.' });
  });

  it('lets one reason clear the others', () => {
    expect(nfmToggle('rest', [0, 1], 2)).toEqual([2]);
    expect(nfmToggle('rest', [2], 0)).toEqual([0]);
    expect(nfmToggle('night', [0], 0)).toEqual([]);
    expect(nfmMsg('night', ["I can't sleep that early"])).toBe("Got it. We'll suggest a later time, or a short rest in the day.");
  });
});

describe('tip reminders', () => {
  it('goes off the night before for lights out, and stays on the phone', () => {
    const s = demoState('mon');
    s.tipRem = { 'night-2026-11-24': '10:30 PM', 'rest-2026-11-23': '11:30 AM' };
    expect(tipRems(s)).toEqual([
      { title: 'Lights out soon', body: 'Lights out by 11:30 PM tonight. Phone across the room helps.', iso: '2026-11-23', min: 22 * 60 + 30 },
      { title: 'Step outside for a bit', body: 'Daylight and a short walk help you feel more awake.', iso: '2026-11-23', min: 11 * 60 + 30 },
    ]);
  });
});

describe('Your classes in Settings', () => {
  it('counts courses that still happen and their hours in the week', () => {
    const d = demoState('mon'), ended = d.items.map((i) => (i.type === 'class' ? { ...i, until: '2026-11-01' } : i));
    expect([classesSub(d), classesSub(defaults()), classesSub({ ...d, items: ended })]).toEqual(['1 course · 15h a week', 'Not added', 'Not added']);
  });
});

describe('breaks between classes', () => {
  it('says how long a break has to be for the Step outside tip', () => {
    const d = defaults();
    expect([brkSub(d), brkSub({ ...d, brk: 90 }), brkSub({ ...d, brk: 30 }), brkSub({ ...d, brk: 0 })]).toEqual([
      'Step outside tip: breaks of 2 hours or more', 'Step outside tip: breaks of 1½ hours or more', 'Step outside tip: breaks of 30 minutes or more', 'Off. Step outside tips come after class.',
    ]);
  });
});
