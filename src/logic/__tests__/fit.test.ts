import { describe, expect, it } from '@jest/globals';
import { DRAWN_W, FIT_MIN, fitScale, READ_MAX, sizeFor, SLACK } from '../fit';

describe('big type on narrow phones', () => {
  it('keeps every size at the width the screens were drawn at, and on wider phones', () => {
    for (const w of [DRAWN_W, 393, 412, 430, 768]) expect(sizeFor(36, w)).toBe(36);
  });

  it('shrinks titles and big numbers with the width', () => {
    expect(sizeFor(36, 375)).toBe(34.5);
    expect(sizeFor(36, 360)).toBe(33);
    expect(sizeFor(21, 360)).toBe(19.5);
    expect(sizeFor(19, 360)).toBe(17.5);
  });

  it('stops shrinking on very narrow phones', () => {
    expect(sizeFor(36, 320)).toBe(31.5);
    expect(sizeFor(36, 280)).toBe(31.5);
  });

  it('never touches reading text, and never takes big type below it', () => {
    for (const size of [11, 12.5, 15, READ_MAX]) expect(sizeFor(size, 320)).toBe(size);
    expect(sizeFor(18, 360)).toBe(READ_MAX);
  });

  it('keeps the size when the width is unknown', () => {
    expect(sizeFor(36, 0)).toBe(36);
  });
});

describe('one line that almost fits', () => {
  it('keeps its size when it fits, or before it has been measured', () => {
    expect(fitScale(200, 276)).toBe(1);
    expect(fitScale(276, 276)).toBe(1);
    expect(fitScale(276 + SLACK, 276)).toBe(1);
    expect(fitScale(0, 276)).toBe(1);
    expect(fitScale(300, 0)).toBe(1);
  });

  it('shrinks just enough to fit, with a little spare', () => {
    expect(fitScale(100, 90)).toBe(0.88);
    const k = fitScale(290.9, 276);
    expect(k).toBe(0.92);
    expect(k * 290.9).toBeLessThan(276 * 0.99);
  });

  it('always ends up narrower than its box', () => {
    for (let full = 101; full <= 140; full += 0.7) {
      const k = fitScale(full, 100);
      if (k < 1) expect(k * full).toBeLessThan(100);
    }
  });

  it('shrinks when it broke onto a second line, even if the widths are close', () => {
    // All day in the 40pt hour column of the week grid, with the text size at 130%
    expect(fitScale(40.2, 40)).toBe(1);
    expect(fitScale(40.2, 40, true)).toBe(0.97);
    expect(fitScale(39.6, 40, true)).toBe(0.98);
  });

  it('keeps its size when it broke onto a second line for some other reason', () => {
    expect(fitScale(30, 40, true)).toBe(1);
  });

  it('keeps its size and wraps when it would have to shrink too far', () => {
    expect(fitScale(100, 72)).toBe(FIT_MIN);
    expect(fitScale(100, 71)).toBe(1);
    expect(fitScale(400, 276)).toBe(1);
  });
});
