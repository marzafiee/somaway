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

/** Google Calendar's event colours by colorId, as its API sends them */
const GHEX: Record<string, string> = {
  '1': '#a4bdfc', '2': '#7ae7bf', '3': '#dbadff', '4': '#ff887c', '5': '#fbd75b', '6': '#ffb878',
  '7': '#46d6db', '8': '#e1e1e1', '9': '#5484ed', '10': '#51b749', '11': '#dc2127',
};
const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
/** The colour nearest a calendar's colour, like '#9fe1e7'. undefined when it isn't a hex colour. */
export function nearColor(hex: string): ClassColor | undefined {
  const h = /^#[0-9a-f]{3}$/i.test(hex) ? '#' + hex.slice(1).split('').map((x) => x + x).join('') : hex;
  if (!/^#[0-9a-f]{6}$/i.test(h)) return undefined;
  const [r, g, b] = rgb(h);
  let best: ClassColor | undefined, far = Infinity;
  for (const id of Object.keys(GHEX)) {
    const [x, y, z] = rgb(GHEX[id]), d = (r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2;
    if (d < far) { far = d; best = GCOLOR[id]; }
  }
  return best;
}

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
