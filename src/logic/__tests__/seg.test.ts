import { describe, expect, it } from '@jest/globals';
import { clearOf, SEG, segFit, segScrollTo, segSpan } from '../seg';
import { colorsFor, PALETTES } from '../../theme/build';

// Label widths at full size: Shift, Class, Deadline, Activity, Other (about 13.5pt Rubik Medium)
const W = [30, 34, 57, 53, 37];
/** Where the option that crosses the edge starts and ends */
function edge(w: number[], pad: number, room: number) {
  let a = 0;
  for (const x of w) { const b = a + x + 2 * pad; if (b > room) return { shows: room - a, cut: b - room }; a = b + SEG.gap; }
  return null;
}

describe('the segmented row', () => {
  it('keeps equal shares when every label fits one', () => {
    expect(segFit([30, 57, 53, 37], 312)).toEqual({ equal: true, scroll: false, pad: 14 });
    expect(segFit([], 312).equal).toBe(true);
    expect(segFit(W, 0).equal).toBe(true);
  });

  it('gives each option its own width when one label is too wide to share, and scrolls only when they still do not fit', () => {
    expect(segFit([30, 30, 120], 312)).toEqual({ equal: false, scroll: false, pad: 14 });
    expect(segFit(W, 312)).toMatchObject({ equal: false, scroll: true });
  });

  it('tightens the padding down to 10 before it scrolls', () => {
    // Repeats: Just these days, Every week, Until a date
    const r = [98, 68, 70];
    [14, 12, 10].forEach((p) => expect(segFit(r, segSpan(r, p))).toEqual({ equal: false, scroll: false, pad: p }));
    expect(segFit(r, segSpan(r, 10) - 1).scroll).toBe(true);
    expect(segFit(W, segSpan(W, 11))).toEqual({ equal: false, scroll: false, pad: 11 });
  });

  it('leaves the option at the edge peeking and cut whenever some padding can', () => {
    const ok = (pad: number, room: number) => { const e = edge(W, pad, room); return !!e && e.shows >= SEG.peek && e.cut >= SEG.cut; };
    for (let room = 200; room < segSpan(W, SEG.min); room++) {
      const f = segFit(W, room), can = Array.from({ length: SEG.max - SEG.min + 1 }, (_, i) => SEG.min + i).some((p) => ok(p, room));
      expect([room, ok(f.pad, room)]).toEqual([room, can]);
      expect(f.pad >= SEG.min && f.pad <= SEG.max).toBe(true);
    }
  });

  it('tightens the padding when an option would end right at the edge', () => {
    // at 14 each side, Deadline ends 6pt before the edge, so only 4pt of Activity would show
    const room = segSpan([30, 34, 57], 14) + 6;
    expect(edge(W, 14, room)?.shows).toBe(4);
    const f = segFit(W, room);
    expect(f.pad).toBeLessThan(14);
    expect(edge(W, f.pad, room)!.shows).toBeGreaterThanOrEqual(SEG.peek);
  });

  it('scrolls the picked option into view, with the next one peeking', () => {
    expect(segScrollTo(W, 14, 280, 1)).toBe(0);
    expect(segScrollTo(W, 14, 280, 3)).toBe(segSpan(W.slice(0, 4), 14) + SEG.gap + SEG.peek - 280);
    expect(segScrollTo(W, 14, 280, 4)).toBe(segSpan(W, 14) - 280);
    expect(segScrollTo(W, 14, 280, 9)).toBe(0);
  });
});

describe('the fade over the edge', () => {
  it('fades into the track colour on every theme, light and dark', () => {
    PALETTES.forEach((p) => [false, true].forEach((dark) => {
      const c = colorsFor(p.id, dark).seg;
      expect(clearOf(c)).toBe(c + '00');
    }));
    expect(PALETTES.length).toBe(21);
    expect(clearOf('rgba(0,0,0,0.1)')).toBe('transparent');
  });
});
