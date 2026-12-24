// How text sizes itself to the phone. Big type follows the screen width, and a line that almost fits shrinks to stay on one line.
// Pure, so the rules can be tested without React Native.

/** The phone width the screens were drawn at, in points. The README screenshots use it too. */
export const DRAWN_W = 390;
/** On a narrower phone, big type shrinks with the width, but never below this share of its size */
export const NARROW_MIN = 0.88;
/** Text up to this size is reading text. It keeps its size on every phone. */
export const READ_MAX = 17;
/** A line that almost fits may shrink to this share of its size. Past that it keeps its size and wraps, so it stays easy to read. */
export const FIT_MIN = 0.7;
/** A line up to this many points wider than its box counts as fitting. The phone rounds each box to its pixels, so the same words can measure a little wider in one place. */
export const SLACK = 1;

/** The size of a piece of text on a phone this wide. Titles and big numbers shrink on phones narrower than DRAWN_W, never below READ_MAX. */
export function sizeFor(size: number, width: number): number {
  if (size <= READ_MAX || !(width > 0) || width >= DRAWN_W) return size;
  return Math.max(READ_MAX, Math.round(size * Math.max(NARROW_MIN, width / DRAWN_W) * 2) / 2);
}

/**
 * How much a line shrinks to stay on one line. full: its width at full size. room: the width its box gives it.
 * wrapped: it broke onto a second line at full size. That settles it when the two widths are within SLACK of each other.
 * 1 when it fits, or when fitting would take it below FIT_MIN. It keeps 2% spare, so rounding on the phone
 * never pushes the last letter onto a new line.
 */
export function fitScale(full: number, room: number, wrapped = false): number {
  if (!(room > 0) || !(full > 0)) return 1;
  if (wrapped ? full <= room - SLACK : full <= room + SLACK) return 1;
  const k = Math.min(0.98, Math.floor((room / full) * 98) / 100);
  return k >= FIT_MIN ? k : 1;
}
