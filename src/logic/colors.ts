// Course colours. Keys follow Google Calendar's 11 event colours, so an imported class keeps its colour.
// Pure, so the picker, the week grid and the tests share one list.
import { mix } from '../theme/build';
import type { ClassColor, Item, State } from './types';

export interface Swatch { key: ClassColor; name: string; light: string; dark: string }

/** Every colour in the order the picker shows them. light and dark are the inks for each mode. */
export const COLORS: Swatch[] = [
  { key: 'peacock', name: 'Peacock', light: '#0277BD', dark: '#5CCFE6' },
  { key: 'sage', name: 'Sage', light: '#1F8A5B', dark: '#6FDDB0' },
  { key: 'tangerine', name: 'Tangerine', light: '#D9480F', dark: '#FFB36B' },
  { key: 'banana', name: 'Banana', light: '#A87A00', dark: '#F6CF4F' },
  { key: 'flamingo', name: 'Flamingo', light: '#C9544C', dark: '#FF9A8F' },
  { key: 'basil', name: 'Basil', light: '#0B8043', dark: '#7CCB7A' },
  { key: 'blueberry', name: 'Blueberry', light: '#3F51B5', dark: '#8FA6FF' },
  { key: 'tomato', name: 'Tomato', light: '#D50000', dark: '#FF7B72' },
  { key: 'lavender', name: 'Lavender', light: '#5C6BC0', dark: '#AEB8F5' },
  { key: 'grape', name: 'Grape', light: '#8E24AA', dark: '#D9A6FF' },
  { key: 'graphite', name: 'Graphite', light: '#616161', dark: '#BDBDBD' },
];

/** Google Calendar event colorId to our key */
export const GCOLOR: Record<string, ClassColor> = {
  '1': 'lavender', '2': 'sage', '3': 'grape', '4': 'flamingo', '5': 'banana', '6': 'tangerine',
  '7': 'peacock', '8': 'graphite', '9': 'blueberry', '10': 'basil', '11': 'tomato',
};

const BY_KEY = new Map(COLORS.map((c) => [c.key, c]));
/** The colours we pick for you, in order. Graphite is grey, so you only get it by choosing it. */
const AUTO = COLORS.filter((c) => c.key !== 'graphite').map((c) => c.key);

export const isColor = (k: unknown): k is ClassColor => typeof k === 'string' && BY_KEY.has(k as ClassColor);
const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * A colour for a new class called `title`. A class with the same name keeps its colour.
 * Otherwise the first colour no course uses yet. Once all 10 are taken, the one the fewest courses use.
 */
export function autoColor(items: Item[], title: string): ClassColor {
  const t = norm(title), seen = new Set<string>(), uses = new Map<ClassColor, number>();
  for (const i of items) {
    if (!isColor(i.color)) continue;
    const n = norm(i.title);
    if (t && n === t) return i.color;
    if (seen.has(n)) continue;
    seen.add(n);
    uses.set(i.color, (uses.get(i.color) || 0) + 1);
  }
  let best = AUTO[0];
  for (const k of AUTO) if ((uses.get(k) || 0) < (uses.get(best) || 0)) best = k;
  return best;
}

/**
 * The colour to draw an item in. undefined: use its category ink as before.
 * Takes the state so deadlines can borrow their course's colour later without changing callers.
 */
export function colorOf(_s: Pick<State, 'items'>, i: Item): ClassColor | undefined {
  return isColor(i.color) ? i.color : undefined;
}

/** How far the fill moves from the ink toward the card. Dark cards need less, or the fill turns muddy. */
export const FILL_LIGHT = 0.84, FILL_DARK = 0.72;

/** ink: edges, dots and swatches. fill: the block behind text. Text on the fill uses the theme's text colour. */
export function inkFor(key: ClassColor, C: { dark: boolean; surface: string }): { ink: string; fill: string } {
  const c = BY_KEY.get(key) ?? COLORS[COLORS.length - 1];
  const ink = C.dark ? c.dark : c.light;
  return { ink, fill: mix(ink, C.surface, C.dark ? FILL_DARK : FILL_LIGHT) };
}
