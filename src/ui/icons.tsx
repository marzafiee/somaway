// Line icons (24 grid, 1.7 stroke), weather glyphs and the energy battery. Drawn with react-native-svg.
import React from 'react';
import { SvgXml } from 'react-native-svg';
import type { Weather } from '../logic/types';

const P: Record<string, string> = {
  "chevL": "<path d=\"M15 5l-7 7 7 7\"/>",
  "home": "<path d=\"M4 11.5L12 5l8 6.5\"/><path d=\"M6.5 10v9.5h4v-5h3v5h4V10\"/>",
  "chevR": "<path d=\"M9 5l7 7-7 7\"/>",
  "arrow": "<path d=\"M5 12h14M13 6l6 6-6 6\"/>",
  "check": "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>",
  "lock": "<rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/>",
  "eye": "<path d=\"M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "people": "<circle cx=\"9\" cy=\"8.5\" r=\"3.2\"/><path d=\"M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5\"/><circle cx=\"16.5\" cy=\"9.5\" r=\"2.6\"/><path d=\"M15.5 14.2c2.6-.3 4.6 1.4 5 4.3\"/>",
  "shift": "<rect x=\"3.5\" y=\"7.5\" width=\"17\" height=\"12\" rx=\"2\"/><path d=\"M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17\"/>",
  "flag": "<path d=\"M5 21V4M5 4h11l-2 4 2 4H5\"/>",
  "moon": "<path d=\"M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z\"/>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/>",
  "swap": "<path d=\"M4 8h13l-3-3M20 16H7l3 3\"/>",
  "cal": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15\" rx=\"2\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/>",
  "plus": "<path d=\"M12 5v14M5 12h14\"/>",
  "x": "<path d=\"M6 6l12 12M18 6L6 18\"/>",
  "msg": "<path d=\"M4 5h16v11H9l-5 4z\"/>",
  "phone": "<rect x=\"7\" y=\"3\" width=\"10\" height=\"18\" rx=\"2.5\"/><path d=\"M11 17.5h2\"/>",
  "copy": "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3\"/>",
  "send": "<path d=\"M4 12l16-8-6 16-2.5-6.5z\"/>",
  "cam": "<rect x=\"3\" y=\"7\" width=\"18\" height=\"13\" rx=\"3\"/><circle cx=\"12\" cy=\"13.5\" r=\"3.5\"/><path d=\"M9 7l1.5-3h3L15 7\"/>",
  "torch": "<path d=\"M8 3h8l-1 6H9z\"/><path d=\"M9 9h6v12H9z\"/>",
  "info": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 11v5M12 8h.01\"/>",
  "edit": "<path d=\"M4 20h4l10-10-4-4L4 16z\"/>",
  "star": "<path d=\"M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z\"/>",
  "grid": "<rect x=\"4\" y=\"4\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"13\" y=\"4\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"4\" y=\"13\" width=\"7\" height=\"7\" rx=\"2\"/><rect x=\"13\" y=\"13\" width=\"7\" height=\"7\" rx=\"2\"/>",
  "sliders": "<path d=\"M4 7h10M18 7h2M4 17h4M12 17h8\"/><circle cx=\"16\" cy=\"7\" r=\"2\"/><circle cx=\"10\" cy=\"17\" r=\"2\"/>",
  "filter": "<path d=\"M4 5.5h16l-6.2 7.4v5.3l-3.6 1.8v-7.1z\"/>",
  "list": "<path d=\"M9.5 7h10M9.5 12h10M9.5 17h10M4.5 7h.01M4.5 12h.01M4.5 17h.01\"/>",
  "wk": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15\" rx=\"2\"/><path d=\"M3.5 9.5h17M7.7 9.5V20M12 9.5V20M16.3 9.5V20\"/>",
  "days3": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15\" rx=\"2\"/><path d=\"M3.5 9.5h17M9.2 9.5V20M14.8 9.5V20\"/>",
  "reset": "<path d=\"M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.8h3.8\"/>",
  "user": "<circle cx=\"12\" cy=\"8.5\" r=\"3.5\"/><path d=\"M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6\"/>",
  "menu": "<path d=\"M4 7h16M4 12h16M4 17h16\"/>",
  "minus": "<path d=\"M6 12h12\"/>",
  "bell": "<path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z\"/><path d=\"M10 20.5a2 2 0 0 0 4 0\"/>",
  "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6\"/>",
  "search": "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M16 16l4.5 4.5\"/>",
  "link": "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1\"/><path d=\"M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"/>",
  "qr": "<rect x=\"4\" y=\"4\" width=\"6\" height=\"6\" rx=\"1.5\"/><rect x=\"14\" y=\"4\" width=\"6\" height=\"6\" rx=\"1.5\"/><rect x=\"4\" y=\"14\" width=\"6\" height=\"6\" rx=\"1.5\"/><path d=\"M14 14h2.5v2.5M20 14v.01M14 20h.01M17 20h3v-3\"/>",
  "scan": "<path d=\"M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5M4 12h16\"/>",
  "userplus": "<circle cx=\"10\" cy=\"8.5\" r=\"3.5\"/><path d=\"M3 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6M19 8v6M16 11h6\"/>",
  "book": "<rect x=\"5\" y=\"3.5\" width=\"14\" height=\"17\" rx=\"2\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/><path d=\"M8.5 16c.6-1.8 1.9-2.8 3.5-2.8s2.9 1 3.5 2.8\"/>",
  "flash": "<path d=\"M13 3L6 13.5h5L10 21l7-10.5h-5z\"/>",
  "flip": "<path d=\"M4.5 11a7.5 7.5 0 0 1 13-4.2L19.5 9M19.5 4.5V9H15M19.5 13a7.5 7.5 0 0 1-13 4.2L4.5 15M4.5 19.5V15H9\"/>",
  "hol": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15\" rx=\"2\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/><path d=\"M12 12.2l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z\"/>",
  "power": "<path d=\"M12 3.5v8\"/><path d=\"M7 6.3a7.5 7.5 0 1 0 10 0\"/>",
  "logout": "<path d=\"M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10\"/><path d=\"M14.5 8l4 4-4 4M18.5 12h-9\"/>",
  "palette": "<path d=\"M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.9-.8 1.9-1.8 0-1.1-.9-1.5-.9-2.6 0-1 .8-1.8 1.8-1.8h2.3a3.4 3.4 0 0 0 3.4-3.4c0-4-3.8-7.4-8.5-7.4z\"/><circle cx=\"7.6\" cy=\"11.2\" r=\"1.15\"/><circle cx=\"10.2\" cy=\"7.5\" r=\"1.15\"/><circle cx=\"14.6\" cy=\"7.5\" r=\"1.15\"/>",
  "kbd": "<rect x=\"2.5\" y=\"6\" width=\"19\" height=\"12\" rx=\"2.5\"/><path d=\"M6.5 10h1M10.5 10h1M14.5 10h1M8 14h8\"/>",
  "heart": "<path d=\"M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z\"/>",
  "meal": "<path d=\"M7 3v7M5 3v4.5a2 2 0 0 0 4 0V3M7 10v11M17 3c-2.2 1.8-2.6 6.5 0 8.2V21\"/>",
  "pulse": "<path d=\"M3 12h4l2.2-5 4.2 10 2.2-5H21\"/>",
  "leaf": "<path d=\"M5 19c0-8 5-13 14-14 0 9-5 14-13 14z\"/><path d=\"M5 19l7-7\"/>",
  "drop": "<path d=\"M12 3.5S6 10 6 14.2a6 6 0 0 0 12 0C18 10 12 3.5 12 3.5z\"/>",
  "route": "<circle cx=\"6\" cy=\"18\" r=\"2.2\"/><circle cx=\"18\" cy=\"6\" r=\"2.2\"/><path d=\"M8.2 18h6.3a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7h6.3\"/>"
};
export type IconName = keyof typeof P | string;

const open = (fill = 'none') => `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">`;

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  const p = P[name] || P.info;
  return <SvgXml xml={open() + p + '</svg>'} width={size} height={size} color={color} />;
}

const WX: Record<Weather, string> = {
  Clear: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  Cloudy: '<path d="M7 18.5h10.2a3.9 3.9 0 0 0 .5-7.8A5.4 5.4 0 0 0 7.3 9.8a4.35 4.35 0 0 0-.3 8.7z" fill="currentColor" fill-opacity=".18"/>',
  Stormy: '<path d="M7 14h10.2a3.6 3.6 0 0 0 .4-7.2A5 5 0 0 0 7.9 6 3.95 3.95 0 0 0 7 14z" fill="currentColor" fill-opacity=".85"/><path d="M12.8 15.5l-2.3 3.6h3l-2.3 3.4"/>',
  Clearing: '<circle cx="8.5" cy="8" r="3.2"/><path d="M8.5 2.3v1.3M2.8 8h1.3M4.5 4l.9.9M12.5 4l-.9.9"/><path d="M10 20.5h8a3.2 3.2 0 0 0 .4-6.4 4.3 4.3 0 0 0-8.2.3 3.1 3.1 0 0 0-.2 6.1z" fill="currentColor" fill-opacity=".18"/>',
};
export function WxIcon({ w, size = 22, color }: { w: Weather; size?: number; color: string }) {
  return <SvgXml xml={open() + WX[w] + '</svg>'} width={size} height={size} color={color} />;
}

/** Energy battery: 0 Empty to 4 Full. null draws a dashed outline. */
export function Battery({ n, size = 30, color }: { n: number | null; size?: number; color: string }) {
  const on = n != null && n >= 0;
  const bars = on ? [0, 1, 2, 3].slice(0, n as number).map((i) => `<rect x="${(7.9 + i * 4.3).toFixed(1)}" y="12" width="3.2" height="10" rx="1" fill="currentColor"/>`).join('') : '';
  const xml = `<svg viewBox="0 0 34 34"><rect x="5" y="9" width="22" height="16" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"${on ? '' : ' stroke-dasharray="3 2.6" opacity=".55"'}/><rect x="28" y="14" width="2.5" height="6" rx="1" fill="currentColor"${on ? '' : ' opacity=".55"'}/>${bars}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
}

export const WELCOME_ART = "<svg viewBox=\"0 0 342 310\" fill=\"none\"><path transform=\"translate(28 40) scale(0.9)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#E4F3B8\"></path><path transform=\"translate(318 150) scale(0.7)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#E4F3B8\"></path><path transform=\"translate(176 22) scale(0.55)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#E4F3B8\"></path><circle cx=\"150\" cy=\"290\" r=\"4\" fill=\"#6656AE\"></circle><circle cx=\"306\" cy=\"276\" r=\"3\" fill=\"#FFFFFF\"></circle><circle cx=\"40\" cy=\"150\" r=\"3\" fill=\"#FFFFFF\"></circle><g transform=\"translate(92 92) scale(1.25)\"><path transform=\"translate(-6 24) scale(1)\" d=\"M2 0L-9 18h8L-6 34L10 12H2L8 0z\" fill=\"#F2C14E\"></path><path d=\"M10 32l-3 8M22 36l-3 8M34 32l-3 8\" stroke=\"#9FD3F2\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><path d=\"M-40 6q-16 4-18 18M40 4q14-2 18 10\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><g fill=\"#B4A8E3\"><circle cx=\"-24\" cy=\"6\" r=\"17\"></circle><circle cx=\"-2\" cy=\"-8\" r=\"24\"></circle><circle cx=\"24\" cy=\"3\" r=\"18\"></circle><rect x=\"-41\" y=\"4\" width=\"83\" height=\"23\" rx=\"11.5\"></rect></g><circle cx=\"-9\" cy=\"4\" r=\"2.5\" fill=\"#162540\"></circle><circle cx=\"5\" cy=\"4\" r=\"2.5\" fill=\"#162540\"></circle><path d=\"M-14 -1l6-2.6M10 -1l-6-2.6M-7 13q2.5-2.5 5 0t5 0\" stroke=\"#162540\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"></path></g><g transform=\"translate(262 76) scale(1.05)\"><path d=\"M30.7 4.6L39.6 6.0M22.1 21.8L28.5 28.1M5.1 30.6L6.5 39.5M-13.9 27.7L-17.9 35.8M-27.5 14.3L-35.5 18.4M-30.7 -4.6L-39.6 -6.0M-22.1 -21.8L-28.5 -28.1M-5.1 -30.6L-6.5 -39.5M13.9 -27.7L17.9 -35.8M27.5 -14.3L35.5 -18.4\" stroke=\"#F2C14E\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><circle r=\"25\" fill=\"#F2C14E\"></circle><circle cx=\"-7\" cy=\"-2\" r=\"2.5\" fill=\"#162540\"></circle><circle cx=\"7\" cy=\"-2\" r=\"2.5\" fill=\"#162540\"></circle><path d=\"M-5 4q5 5 10 0\" stroke=\"#162540\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"></path><circle cx=\"-14\" cy=\"6\" r=\"3.2\" fill=\"#FFFFFF\"></circle><circle cx=\"14\" cy=\"6\" r=\"3.2\" fill=\"#FFFFFF\"></circle></g><g transform=\"translate(30 186) scale(1.05) rotate(-8)\"><rect width=\"72\" height=\"66\" rx=\"10\" fill=\"#FFFFFF\"></rect><path d=\"M0 10A10 10 0 0 1 10 0h52a10 10 0 0 1 10 10v8H0z\" fill=\"#6656AE\"></path><rect x=\"17\" y=\"-6\" width=\"5\" height=\"13\" rx=\"2.5\" fill=\"#FFFFFF\"></rect><rect x=\"50\" y=\"-6\" width=\"5\" height=\"13\" rx=\"2.5\" fill=\"#FFFFFF\"></rect><rect x=\"9\" y=\"27\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"24\" y=\"27\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"39\" y=\"27\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"54\" y=\"27\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"9\" y=\"39\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#6656AE\"></rect><rect x=\"24\" y=\"39\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"39\" y=\"39\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"54\" y=\"39\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#162540\"></rect><path d=\"M60 40.5l-2 3h3l-2 3\" stroke=\"#FFFFFF\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><rect x=\"9\" y=\"51\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"24\" y=\"51\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"39\" y=\"51\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect><rect x=\"54\" y=\"51\" width=\"11\" height=\"8\" rx=\"2\" fill=\"#FFFFFF\"></rect></g><g transform=\"translate(206 214) scale(1.35)\"><path d=\"M-12 26l-6 17h-6M10 26l7 16h6\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><path d=\"M-38 12q-22 6-36 -4M40 8q14-6 16-20\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><g fill=\"#FFFFFF\"><circle cx=\"-24\" cy=\"6\" r=\"17\"></circle><circle cx=\"-2\" cy=\"-8\" r=\"24\"></circle><circle cx=\"24\" cy=\"3\" r=\"18\"></circle><rect x=\"-41\" y=\"4\" width=\"83\" height=\"23\" rx=\"11.5\"></rect></g><circle cx=\"-9\" cy=\"4\" r=\"2.5\" fill=\"#162540\"></circle><circle cx=\"5\" cy=\"4\" r=\"2.5\" fill=\"#162540\"></circle><path d=\"M-7 10q5 5 10 0\" stroke=\"#162540\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"></path><circle cx=\"-17\" cy=\"11\" r=\"3.2\" fill=\"#FFFFFF\"></circle><circle cx=\"13\" cy=\"11\" r=\"3.2\" fill=\"#FFFFFF\"></circle></g><g transform=\"translate(300 232) scale(0.62)\"><path d=\"M24.72 8.06A26 26 0 1 1 0.40 -26.00A21 21 0 1 0 24.72 8.06Z\" fill=\"#F5E2A8\"></path><path d=\"M-14 -2q3 3.5 6.5 0M-4 6q3 3.5 6.5 0\" stroke=\"#162540\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><circle cx=\"-12\" cy=\"11\" r=\"3\" fill=\"#FFFFFF\"></circle><path d=\"M18 -26h8l-8 9h8M30 -40h6l-6 7h6\" stroke=\"#B4A8E3\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path></g><g transform=\"translate(232 128) scale(0.62)\"><path d=\"M0 11A11 11 0 0 1 11 0h50a11 11 0 0 1 11 11v22a11 11 0 0 1-11 11H26l-13 11 2-11h-4A11 11 0 0 1 0 33z\" fill=\"#FFFFFF\"></path><g><path transform=\"translate(36 18) scale(0.75)\" d=\"M0 6C-7 0-12-3-12-8a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-5 8-12 14z\" fill=\"#162540\"></path></g></g></svg>";
export const HELLO_ART = "<svg viewBox=\"0 0 342 240\" fill=\"none\"><path transform=\"translate(46 36) scale(0.8)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#E4F3B8\"></path><path transform=\"translate(300 40) scale(0.6)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#E4F3B8\"></path><circle cx=\"170\" cy=\"30\" r=\"3.5\" fill=\"#FFFFFF\"></circle><circle cx=\"24\" cy=\"170\" r=\"3\" fill=\"#6656AE\"></circle><g transform=\"translate(104 96) scale(1.2)\"><path d=\"M31.0 0.0L40.0 0.0M25.1 18.2L32.4 23.5M9.6 29.5L12.4 38.0M-9.6 29.5L-12.4 38.0M-25.1 18.2L-32.4 23.5M-31.0 0.0L-40.0 0.0M-25.1 -18.2L-32.4 -23.5M-9.6 -29.5L-12.4 -38.0M9.6 -29.5L12.4 -38.0M25.1 -18.2L32.4 -23.5\" stroke=\"#F2C14E\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><circle r=\"25\" fill=\"#F2C14E\"></circle><circle cx=\"-7\" cy=\"-2\" r=\"2.5\" fill=\"#162540\"></circle><circle cx=\"7\" cy=\"-2\" r=\"2.5\" fill=\"#162540\"></circle><path d=\"M-5 4q5 5 10 0\" stroke=\"#162540\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"></path><circle cx=\"-14\" cy=\"6\" r=\"3.2\" fill=\"#FFFFFF\"></circle><circle cx=\"14\" cy=\"6\" r=\"3.2\" fill=\"#FFFFFF\"></circle></g><g transform=\"translate(232 150) scale(1.4)\"><path d=\"M-11 26l-2 17h-6M11 26l2 17h6\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><path d=\"M-40 12q-14 4-20-6M40 10q10 8 6 22\" stroke=\"#FFFFFF\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><g fill=\"#FFFFFF\"><circle cx=\"-24\" cy=\"6\" r=\"17\"></circle><circle cx=\"-2\" cy=\"-8\" r=\"24\"></circle><circle cx=\"24\" cy=\"3\" r=\"18\"></circle><rect x=\"-41\" y=\"4\" width=\"83\" height=\"23\" rx=\"11.5\"></rect></g><circle cx=\"-9\" cy=\"4\" r=\"2.5\" fill=\"#162540\"></circle><circle cx=\"5\" cy=\"4\" r=\"2.5\" fill=\"#162540\"></circle><path d=\"M-7 10q5 5 10 0\" stroke=\"#162540\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"></path><circle cx=\"-17\" cy=\"11\" r=\"3.2\" fill=\"#FFFFFF\"></circle><circle cx=\"13\" cy=\"11\" r=\"3.2\" fill=\"#FFFFFF\"></circle></g><g transform=\"translate(278 150) scale(0.9)\"><rect width=\"50\" height=\"62\" rx=\"7\" fill=\"#FFFFFF\"></rect><rect x=\"15\" y=\"-5\" width=\"20\" height=\"10\" rx=\"4\" fill=\"#6656AE\"></rect><path d=\"M7.199999999999999 20l3.2 3.2 6.4-7.2\" stroke=\"#162540\" stroke-width=\"2.08\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><path d=\"M22 20h18M22 33h18M22 46h12\" stroke=\"#B4A8E3\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><path d=\"M7.199999999999999 33l3.2 3.2 6.4-7.2\" stroke=\"#162540\" stroke-width=\"2.08\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"></path><rect x=\"8\" y=\"42\" width=\"8\" height=\"8\" rx=\"2\" stroke=\"#B4A8E3\" stroke-width=\"2\"></rect></g><path transform=\"translate(160 58) scale(0.9)\" d=\"M0 6C-7 0-12-3-12-8a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-5 8-12 14z\" fill=\"#FFFFFF\"></path></svg>";
export function Art({ xml, width, height }: { xml: string; width: number; height: number }) {
  return <SvgXml xml={xml} width={width} height={height} />;
}
