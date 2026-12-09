// Colours and type. Midnight is the default theme; the others are worked out from one main colour.
import { useColorScheme } from 'react-native';
import { useStore } from './store';
import type { Weather } from './logic/types';

export interface Colors {
  dark: boolean;
  bg: string; grad: string[]; gradStops: number[];
  text: string; muted: string;
  surface: string; border: string;
  tint: string; tintText: string;
  tcard: [string, string];
  primary: string; onPrimary: string; primaryOff: string;
  tab: string; seg: string; segOn: string;
  danger: string; ok: string;
  wx: Record<Weather, string>; wxInk: Record<Weather, string>;
  art: { sun: string; rain: string; cloud: string; ink: string; spark: string; moon: string };
  scrim: string; sheet: string;
}

const W: Weather[] = ['Clear', 'Clearing', 'Cloudy', 'Stormy'];
const rec = (a: string[]) => Object.fromEntries(W.map((w, i) => [w, a[i]])) as Record<Weather, string>;
const ART = { sun: '#F2C14E', rain: '#9FD3F2', cloud: '#B4A8E3', ink: '#162540', spark: '#E4F3B8', moon: '#F5E2A8' };

const MIDNIGHT_LIGHT: Colors = {
  dark: false, bg: '#E8EDF5', grad: ['#DCD6F2', '#E1E5F2', 'rgba(232,237,245,0)'], gradStops: [0, 0.48, 1],
  text: '#132139', muted: '#4F5D77', surface: '#FFFFFF', border: '#C9D3E2', tint: '#E4DDF7', tintText: '#162540',
  tcard: ['#DDD5F5', '#D6DFF5'], primary: '#6656AE', onPrimary: '#FFFFFF', primaryOff: '#B9C3D3',
  tab: '#FFFFFF', seg: '#DCE3ED', segOn: '#FFFFFF', danger: '#B3261E', ok: '#2E7D4F',
  wx: rec(['#E4F3B8', '#D5ECFA', '#E6E0F7', '#4A4380']), wxInk: rec(['#162540', '#162540', '#162540', '#FFFFFF']),
  art: ART, scrim: 'rgba(10,16,30,0.45)', sheet: '#FFFFFF',
};
const MIDNIGHT_DARK: Colors = {
  dark: true, bg: '#0D1421', grad: ['#1B2443', 'rgba(13,20,33,0)'], gradStops: [0, 1],
  text: '#F2F2F4', muted: '#98A3B8', surface: '#141F32', border: '#263A5C', tint: '#2E355D', tintText: '#F2F2F4',
  tcard: ['#332E62', '#232E52'], primary: '#6656AE', onPrimary: '#FFFFFF', primaryOff: '#3A4560',
  tab: '#141F32', seg: '#1E2E49', segOn: '#2A3B5C', danger: '#F2867E', ok: '#7FD1A0',
  wx: rec(['#BFE07E', '#8CC8EE', '#B4A8E3', '#58528A']), wxInk: rec(['#162540', '#162540', '#162540', '#FFFFFF']),
  art: ART, scrim: 'rgba(0,0,0,0.6)', sheet: '#141F32',
};

/* ---------- other themes, from one colour ---------- */
function hex(c: string) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function toHex(r: number[]) { return '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
/** mix(a, b, t): t=0 gives a, t=1 gives b */
export function mix(a: string, b: string, t: number) { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); }
function derive(btn: string, dark: boolean): Colors {
  if (!dark) return {
    ...MIDNIGHT_LIGHT, bg: mix(btn, '#FFFFFF', 0.9), grad: [mix(btn, '#FFFFFF', 0.78), mix(btn, '#FFFFFF', 0.86), 'rgba(255,255,255,0)'],
    text: mix(btn, '#000000', 0.78), muted: mix(btn, '#55606E', 0.84), surface: '#FFFFFF', border: mix(btn, '#FFFFFF', 0.72),
    tint: mix(btn, '#FFFFFF', 0.84), tintText: mix(btn, '#000000', 0.75), tcard: [mix(btn, '#FFFFFF', 0.78), mix(btn, '#FFFFFF', 0.85)],
    primary: btn, primaryOff: mix(btn, '#FFFFFF', 0.6), tab: '#FFFFFF', seg: mix(btn, '#FFFFFF', 0.84), sheet: '#FFFFFF',
  };
  const base = '#0B1016';
  return {
    ...MIDNIGHT_DARK, bg: mix(btn, base, 0.9), grad: [mix(btn, base, 0.7), 'rgba(0,0,0,0)'],
    surface: mix(btn, base, 0.84), border: mix(btn, base, 0.66), tint: mix(btn, base, 0.62), tcard: [mix(btn, base, 0.6), mix(btn, base, 0.72)],
    primary: btn, primaryOff: mix(btn, base, 0.6), tab: mix(btn, base, 0.84), seg: mix(btn, base, 0.76), segOn: mix(btn, base, 0.6), sheet: mix(btn, base, 0.84),
    muted: mix(btn, '#B8C0CC', 0.85),
  };
}
export const PALETTES: { id: string; name: string; btn: string }[] = [
  { id: 'midnight', name: 'Midnight', btn: '#6656AE' }, { id: 'sage', name: 'Sage', btn: '#3D7A62' }, { id: 'mist', name: 'Mist', btn: '#3C6797' },
  { id: 'lavender', name: 'Lavender', btn: '#6A5A9E' }, { id: 'breeze', name: 'Breeze', btn: '#2A6FAD' }, { id: 'opensky', name: 'Open sky', btn: '#2457F5' },
  { id: 'meadow', name: 'Meadow', btn: '#13804A' }, { id: 'dusk', name: 'Dusk', btn: '#6A3FE0' }, { id: 'clay', name: 'Clay', btn: '#B5472E' }, { id: 'sunset', name: 'Sunset', btn: '#C2475A' },
];
const cache: Record<string, Colors> = {};
export function colorsFor(pal: string, dark: boolean): Colors {
  const k = pal + (dark ? ':d' : ':l');
  if (cache[k]) return cache[k];
  const p = PALETTES.find((x) => x.id === pal);
  return (cache[k] = !p || p.id === 'midnight' ? (dark ? MIDNIGHT_DARK : MIDNIGHT_LIGHT) : derive(p.btn, dark));
}
export function useColors(): Colors {
  const sys = useColorScheme();
  const s = useStore();
  const dark = s.theme === 'auto' ? sys === 'dark' : s.theme === 'dark';
  return colorsFor(s.pal, dark);
}

export const F = { serif: 'Fraunces_500Medium', body: 'Rubik_400Regular', med: 'Rubik_500Medium' };
