import { describe, expect, it } from '@jest/globals';
import { serial } from '../serial';

/** A promise the test lets go of */
function gate() { let open = () => {}; const p = new Promise<void>((r) => { open = r; }); return { p, open }; }
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('one reschedule at a time', () => {
  it('runs once more, however often it is asked while running', async () => {
    const g = gate(); let n = 0;
    const q = serial(async () => { n++; if (n === 1) await g.p; });
    const done = q.run(); q.run(); q.run();
    g.open(); await done;
    expect(n).toBe(2);
  });
  it('keeps going after a run fails', async () => {
    let n = 0;
    const q = serial(async () => { n++; if (n === 1) throw new Error('no'); });
    await q.run(); await q.run();
    expect(n).toBe(2);
  });
  it('cancels only after the running reschedule, and drops the one queued behind it', async () => {
    const g = gate(), log: string[] = []; let n = 0;
    const q = serial(async () => { const k = ++n; log.push(`run ${k}`); if (k === 1) await g.p; log.push(`done ${k}`); });
    q.run(); q.run();
    const cancel = q.halt(async () => { log.push('cancel'); });
    await tick();
    expect(log).toEqual(['run 1']);
    g.open(); await cancel; await tick();
    expect(log).toEqual(['run 1', 'done 1', 'cancel']);
  });
  it('runs a reschedule asked for during the cancel after the caller carries on', async () => {
    const g = gate(), log: string[] = [];
    const q = serial(async () => { log.push('run'); });
    const cancel = q.halt(async () => { log.push('cancel'); q.run(); await g.p; log.push('cancelled'); });
    await tick();
    expect(log).toEqual(['cancel']);
    g.open(); await cancel; log.push('logged out');
    await tick();
    expect(log).toEqual(['cancel', 'cancelled', 'logged out', 'run']);
  });
});
