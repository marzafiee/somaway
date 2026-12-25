// The segmented control (Seg in ui/kit): when its options are too wide to share the row, they scroll sideways.
// Pure, so the rule can be tested without React Native.

/** pad: space each side of a label, tightened down to min or widened up to max. gap: between options. peek: how much of the cut-off option always shows. */
export const SEG = { pad: 14, min: 10, max: 20, gap: 2, peek: 24, cut: 12 };
export interface SegFit { equal: boolean; scroll: boolean; pad: number }

/** The row with labels w wide, each with pad on both sides */
export const segSpan = (w: number[], pad: number) => w.reduce((a, x) => a + x + 2 * pad, 0) + SEG.gap * Math.max(0, w.length - 1);

/**
 * w: each label's width at full size. room: the inside width of the track.
 * equal: every label fits an equal share, so the row looks like it always has.
 * Otherwise each option takes its own width, with the padding tightened from 14 down to 10 if that makes them fit. When they still don't fit, the row scrolls, and the padding moves a little
 * so the option at the edge shows at least `peek` and is cut by at least `cut`. That way it always reads as more to scroll.
 */
export function segFit(w: number[], room: number): SegFit {
  if (!w.length || room <= 0 || Math.max(...w) + 2 * SEG.min <= room / w.length) return { equal: true, scroll: false, pad: SEG.pad };
  for (let p = SEG.pad; p >= SEG.min; p--) if (segSpan(w, p) <= room) return { equal: false, scroll: false, pad: p };
  const steps = [SEG.pad, ...Array.from({ length: SEG.pad - SEG.min }, (_, i) => SEG.pad - 1 - i), ...Array.from({ length: SEG.max - SEG.pad }, (_, i) => SEG.pad + 1 + i)];
  const good = (p: number) => {
    let a = 0;
    for (const x of w) { const b = a + x + 2 * p; if (b > room) return room - a >= SEG.peek && b - room >= SEG.cut; a = b + SEG.gap; }
    return false;
  };
  return { equal: false, scroll: true, pad: steps.find(good) ?? SEG.pad };
}

/** How far to scroll so option i shows in full, with the next one peeking. 0 when it already does. */
export function segScrollTo(w: number[], pad: number, room: number, i: number) {
  if (i < 0 || i >= w.length) return 0;
  const end = segSpan(w.slice(0, i + 1), pad), want = i < w.length - 1 ? end + SEG.gap + SEG.peek : end;
  return Math.max(0, Math.min(segSpan(w, pad) - room, want - room));
}

/** The see-through end of the fade over the row's edge, so it fades into the track colour itself */
export const clearOf = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c + '00' : 'transparent');
