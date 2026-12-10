import { describe, expect, it } from '@jest/globals';
import { applyMakeUp, applyMove, applyRest, applyShort, dayAct, feltAll, lastReq, mkDays, moveDays, rowLines, shortEndKey } from '../ask';
import { busyPct, fc, heroKicker, itemsOn, planSun, shiftOn, tooEarly, weekNote, wkLabel } from '../forecast';
import { demoState } from '../state';
import type { Req, State } from '../types';

const MON = '2026-11-23', WED = '2026-11-25', THU = '2026-11-26', FRI = '2026-11-27', SAT = '2026-11-28', SUN = '2026-11-29';
const req = (x: Partial<Req> = {}): Req => ({ id: 1, iso: WED, kind: 'request', ask: 'swap', askOther: '', offer: false, msg: 'Hi', to: 'mb', status: 'sent', at: 'Sun 7:40 PM', reply: null, ...x });
const withReq = (s: State, x: Partial<Req> = {}): State => ({ ...s, reqs: [req(x)] });

describe('week labels', () => {
  it('names weeks from the one you are planning', () => {
    expect([wkLabel(0), wkLabel(1), wkLabel(-1), wkLabel(-2), wkLabel(3)]).toEqual(['This week', 'Next week', 'Last week', '2 weeks ago', 'In 3 weeks']);
  });
  it('changes the card and the note for past and later weeks', () => {
    expect([heroKicker(-1), heroKicker(0), heroKicker(2)]).toEqual(['Looking back', 'Forecast', 'Forecast so far']);
    expect(weekNote(0)).toBe("It's only a forecast, to help you plan. Hours include classes, shifts, activities and deadline prep.");
    expect(weekNote(-1)).toBe('How the forecast looked, and your energy each day.');
    expect(weekNote(-1, true, '23 Nov')).toBe('Your history starts on 23 Nov, the week you joined. How the forecast looked, and your energy each day.');
    expect(weekNote(1)).toBe('Only what you have added so far. Repeating shifts and activities are already in.');
  });
  it('fills the busy bar at 11 hours', () => {
    expect([busyPct(0), busyPct(5.5), busyPct(11), busyPct(14)]).toEqual([0, 50, 100, 100]);
  });
  it('plans a later week on the Sunday before it', () => {
    const s = demoState('mon');
    expect(tooEarly(s, SUN)).toBe(false);
    expect(tooEarly(s, '2026-12-02')).toBe(true);
    expect(planSun('2026-12-02')).toBe('29 Nov');
  });
});

describe('lines under a day in the week', () => {
  it('shows a request waiting for a reply', () => {
    const s = withReq(demoState('tue'));
    expect(rowLines(s, WED)).toContain('Request sent Sun 7:40 PM · Waiting for reply');
  });
  it('says she said no, and shows the rest block', () => {
    const s = withReq(demoState('tue'), { reply: 'no' });
    applyRest(s, WED);
    expect(rowLines(s, WED)).toEqual(['Request sent Sun 7:40 PM · She said no', 'Rest block 7:00–9:00 PM']);
  });
  it('shows a draft and a heads-up', () => {
    expect(rowLines(withReq(demoState('mon'), { status: 'draft' }), WED)).toEqual(['Draft saved · Tap to finish']);
    expect(rowLines(withReq(demoState('mon'), { kind: 'headsup' }), WED)).toEqual(['Heads-up sent Sun 7:40 PM']);
  });
  it('explains a forecast she changed, without a "not"', () => {
    const s = { ...demoState('mon'), fcAdj: { [THU]: { from: 'Stormy' as const, to: 'Cloudy' as const, dir: 'lighter' as const, manual: true } } };
    expect(rowLines(s, THU)).toEqual(['Was Stormy, now Cloudy: you changed it']);
    expect(rowLines(s, THU).join(' ')).not.toMatch(/, not /);
  });
});

describe('the bottom of the day screen', () => {
  it('offers to plan a stormy day with a shift', () => {
    expect(dayAct(demoState('mon'), WED)).toEqual({ k: 'plan' });
  });
  it('has nothing to plan on a clear day', () => {
    expect(dayAct(demoState('mon'), SAT)).toEqual({ k: 'none' });
  });
  it('has no one to ask on a stormy day without a shift', () => {
    expect(dayAct(demoState('mon'), THU)).toEqual({ k: 'receipt', top: 'No shift that day', main: 'There is nothing to ask a supervisor.' });
  });
  it('shows the request receipt, and lets her say if they replied', () => {
    expect(dayAct(withReq(demoState('tue')), WED)).toEqual({ k: 'receipt', top: 'Request sent · Sun 7:40 PM', main: "Waiting for Mrs. Boateng's reply", reply: 1 });
    expect(dayAct(withReq(demoState('tue'), { reply: 'agreed' }), WED)).toEqual({ k: 'receipt', top: 'Request sent · Sun 7:40 PM', main: 'Mrs. Boateng agreed', reply: undefined });
  });
  it('lets her finish a draft', () => {
    expect(dayAct(withReq(demoState('mon'), { status: 'draft', id: 7 }), WED)).toEqual({ k: 'finish', id: 7 });
  });
  it('looks back on a day that has passed', () => {
    const a = dayAct(demoState('tue'), MON);
    expect(a).toEqual({ k: 'receipt', top: 'Mon 23 Nov has passed', main: 'The forecast said Clear. Your energy was Low. You felt Stressed.' });
  });
  it('lists energy through the day when there are two check-ins', () => {
    const s = demoState('tue');
    s.bodyLog[MON] = { sl: 6, en: 3, tg: [], fw: [], ent: [{ t: '7:30 AM', en: 1, tg: [], fw: [], note: '' }, { t: '2:00 PM', en: 3, tg: [], fw: [], note: '' }] };
    expect(feltAll(s, MON)).toBe('Low at 7:30 AM, then Good at 2:00 PM');
  });
});

describe('shift changes, only after her yes', () => {
  it('offers lighter days to move to, and to make up hours on', () => {
    const s = demoState('tue');
    expect(fc(s, THU)).toBe('Stormy');
    expect(moveDays(s, WED)).toEqual([FRI, SAT]);
    expect(mkDays(s, WED)).toEqual([FRI, SAT, SUN]);
  });
  it('moves just this week of a repeating shift', () => {
    const s = withReq(demoState('tue'));
    applyMove(s, 1, FRI);
    expect(shiftOn(s, WED)).toBe(undefined);
    expect(shiftOn(s, FRI)?.note).toBe('Wednesday shift moved here, this week only.');
    expect(shiftOn(s, '2026-12-02')?.start).toBe('12:00 PM');
    expect(lastReq(s, WED)).toMatchObject({ reply: 'agreed', swapTo: FRI });
    expect(rowLines(s, WED)[0]).toBe('Updated after your swap. Shift moved to Friday.');
  });
  it('ends a shorter shift two hours early, this week only', () => {
    const s = withReq(demoState('tue'), { ask: 'short' });
    expect(shortEndKey(shiftOn(s, WED))).toBe(14 * 60 + 30);
    applyShort(s, 1);
    expect(shiftOn(s, WED)).toMatchObject({ end: '2:30 PM', note: 'Shorter shift, this week only.' });
    expect(shiftOn(s, '2026-12-02')?.end).toBe('4:30 PM');
  });
  it('adds the make-up hours she offered', () => {
    const s = withReq(demoState('tue'), { ask: 'short', offer: true });
    applyMakeUp(s, 1, FRI);
    expect(shiftOn(s, FRI)).toMatchObject({ start: '12:00 PM', end: '2:00 PM', note: 'Make-up hours you offered Mrs. Boateng, for Wednesday.' });
    expect(lastReq(s, WED)?.makeUp).toBe(FRI);
  });
  it('adds one rest block, never two', () => {
    const s = demoState('tue');
    applyRest(s, WED); applyRest(s, WED);
    expect(itemsOn(s, WED).filter((i) => i.type === 'rest').length).toBe(1);
  });
});
