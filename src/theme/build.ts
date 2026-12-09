// Turns a v7 theme into the colours the screens use. Pure, so it can be tested without React Native.
import type { Weather } from '../logic/types';
import { GROUPS, THEMES, type Art, type Grad, type Preview, type Theme } from './palettes';

export { GROUPS, THEMES };
export type { Art, Grad, Preview, Theme };

export interface Colors {
  id: string; dark: boolean; fill: boolean;
  bg: string; bgGrad: Grad; grad: string[]; gradStops: number[];
  text: string; muted: string; quiet: string;
  surface: string; border: string; sheet: string;
  tint: string; tintText: string;
  /** "up next" style cards: gradient in soft themes, solid colour in bold ones */
  tcard: [string, string]; tcardG: Grad; tcardText: string; tcardMuted: string;
  /** big forecast cards and deep screens (welcome, onboarding) */
  hero: Grad; heroMuted: string; deep: Grad;
  primary: string; onPrimary: string; primaryOff: string; primaryOffText: string;
  tab: string; tabBorder: string; tabOn: string; tabOnIcon: string; tabOff: string; plusRing: string;
  seg: string; segOn: string; segText: string;
  danger: string; ok: string;
  wx: Record<Weather, string>; wxInk: Record<Weather, string>;
  art: { sun: string; rain: string; cloud: string; ink: string; spark: string; moon: string; bolt: string; g: string; w: string; l: string };
  pv: Preview;
  scrim: string;
}

const W: Weather[] = ['Clear', 'Clearing', 'Cloudy', 'Stormy'];
const rec = (a: string[]) => Object.fromEntries(W.map((w, i) => [w, a[i]])) as Record<Weather, string>;

function hex(c: string) { const n = parseInt(c.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function toHex(r: number[]) { return '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
/** mix(a, b, t): t=0 gives a, t=1 gives b */
export function mix(a: string, b: string, t: number) { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); }

/** WCAG contrast ratio between two #RRGGBB colours */
export function contrast(a: string, b: string) {
  const L = (h: string) => { const [r, g, bl] = hex(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const x = L(a), y = L(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** CSS angle (180 = top to bottom) to expo-linear-gradient props */
export function gradProps(g: Grad) {
  const r = (g.a * Math.PI) / 180, round = (n: number) => Math.round(n * 1000) / 1000;
  const dx = Math.sin(r) / 2, dy = -Math.cos(r) / 2;
  return {
    colors: g.c as [string, string, ...string[]],
    locations: g.s as [number, number, ...number[]],
    start: { x: round(0.5 - dx), y: round(0.5 - dy) },
    end: { x: round(0.5 + dx), y: round(0.5 + dy) },
  };
}

function build(t: Theme, dark: boolean): Colors {
  const k = dark ? t.dark : t.light, a = t.art;
  return {
    id: t.id, dark, fill: t.fill,
    bg: k.bg, bgGrad: k.grad, grad: k.grad.c, gradStops: k.grad.s,
    text: k.text, muted: k.muted, quiet: k.quiet,
    surface: k.surface, border: k.border, sheet: k.sheet,
    tint: k.tint, tintText: k.tintText,
    tcard: [k.tcard.c[0], k.tcard.c[k.tcard.c.length - 1]], tcardG: k.tcard, tcardText: k.tcardText, tcardMuted: k.tcardMuted,
    hero: k.hero, heroMuted: k.heroMuted, deep: k.deep,
    primary: k.primary, onPrimary: k.onPrimary,
    primaryOff: k.primaryOff || mix(k.primary, k.surface, 0.55), primaryOffText: k.primaryOffText || (dark ? k.muted : '#FFFFFF'),
    tab: k.tab, tabBorder: k.tabBorder, tabOn: k.tabOn, tabOnIcon: k.tabOnIcon, tabOff: k.tabOff, plusRing: k.plusRing,
    seg: k.seg, segOn: k.segOn, segText: k.segText,
    danger: dark ? '#F2867E' : '#B3261E', ok: dark ? '#7FD1A0' : '#2E7D4F',
    wx: rec(k.wx), wxInk: rec(k.wxInk),
    art: { sun: a.sun, rain: a.rain, cloud: a.m, ink: a.k, spark: a.spark, moon: a.moon, bolt: a.bolt, g: a.g, w: a.w, l: a.l },
    pv: t.pv,
    scrim: dark ? 'rgba(0,0,0,0.6)' : 'rgba(10,16,30,0.45)',
  };
}

export const DEFAULT_THEME = 'midnight';
/** id, name and button colour of every theme, in the order v7 shows them */
export const PALETTES: { id: string; name: string; group: string; btn: string }[] = THEMES.map((t) => ({ id: t.id, name: t.name, group: t.group, btn: t.pv.btn }));

const cache: Record<string, Colors> = {};
export function colorsFor(pal: string, dark: boolean): Colors {
  const key = pal + (dark ? ':d' : ':l');
  if (cache[key]) return cache[key];
  const t = THEMES.find((x) => x.id === pal) || THEMES.find((x) => x.id === DEFAULT_THEME) || THEMES[0];
  return (cache[key] = build(t, dark));
}
