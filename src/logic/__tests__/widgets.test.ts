import { describe, expect, it } from '@jest/globals';
import { bodyTiles, bothText, friendMoment, tapText, weekLine, weekWidget, WIDGETS } from '../widgets';
import { demoState } from '../state';

describe('the Your week widget', () => {
  it('asks you to plan on Sunday', () => {
    const w = weekWidget(demoState('sun'));
    expect(w.title).toBe("Your week isn't planned yet.");
    expect(w.act).toBe('Plan your week · 2 min');
    expect(w.strip).toBe(false);
    expect(w.date).toBe('Sun 22 Nov');
  });
  it('asks you to check in on Monday morning', () => {
    const w = weekWidget(demoState('mon'));
    expect(w.title).toBe('Morning, Efua.');
    expect(w.act).toBe('Check in');
    expect(w.strip).toBe(true);
  });
  it('asks if the supervisor replied on Tuesday', () => {
    expect(weekWidget(demoState('tue')).title).toBe('Did Mrs. Boateng reply about Wednesday?');
  });
  it('names the Stormy day once you are checked in', () => {
    const s = demoState('mon');
    s.bodyLog['2026-11-23'] = { sl: 6.5, en: 3, tg: [], fw: [], ent: [{ t: '7:40 AM', en: 3, tg: [], fw: [], note: '' }] };
    expect(weekWidget(s)).toMatchObject({ title: 'Your Wednesday looks Stormy.', sub: 'Energy Good · 6h 30m sleep', act: 'Plan it' });
  });
});

describe('the other widgets', () => {
  it('has five widgets in three sizes', () => {
    expect(WIDGETS.length).toBe(5);
    expect(WIDGETS.map((w) => w.sz).filter((x, i, a) => a.indexOf(x) === i)).toEqual(['Large', 'Medium', 'Small']);
  });
  it('puts one line about the week under the body widget', () => {
    expect(weekLine(demoState('mon'))).toMatchObject({ b: 'Your Wednesday looks Stormy.' });
    expect(weekLine(demoState('tue')).b).toBe('Did Mrs. Boateng reply?');
  });
  it('shows sleep, energy and words once you check in', () => {
    const t = bodyTiles(demoState('tue'));
    expect(t.sleep.v).toBe('6h 50m');
    expect(t.energy.v).toBe('Half');
    expect(t.body.v).toBe('Focused');
    expect(bodyTiles(demoState('mon')).energy.v).toBe('Not yet');
  });
  it('puts body and week in one sentence', () => {
    expect(bothText(demoState('sun'))[0]).toBe('Plan tonight, rest easier.');
    expect(bothText(demoState('mon'))[0]).toBe('Morning, Efua.');
    expect(bothText(demoState('tue'))).toEqual(['Save some energy.', "You're at Half after 6h 50m of sleep. Your Wednesday looks Stormy, so keep tonight light."]);
  });
  it('asks for a tap, then shows the check-in', () => {
    expect(tapText(demoState('mon'))[0]).toBe("Morning, Efua. How's your body?");
    expect(tapText(demoState('tue'))[0]).toBe('Checked in · Half');
  });
  it('shows the latest moment from a friend', () => {
    expect(friendMoment(demoState('sun'))).toMatchObject({ n: 'Ama', line: 'Good · 7:10 PM' });
  });
});
