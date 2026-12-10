// The SomaWay buddies: app icon art and picture art, drawn in the colours of your theme.
import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { THEMES, type Art, type Theme as Pal } from '../theme';
import { GradBox, Txt } from './kit';
import { useStore } from '../store';
import { avLook } from '../logic/profile';

/* Drawn on a 200 x 200 square. #A0000n are stand-ins for the theme colours below. */
const ART: Record<string, string> = {
  sunny: "<g transform=\"translate(136 64) scale(0.74)\"><path d=\"M31.0 0.0L40.0 0.0M25.1 18.2L32.4 23.5M9.6 29.5L12.4 38.0M-9.6 29.5L-12.4 38.0M-25.1 18.2L-32.4 23.5M-31.0 0.0L-40.0 0.0M-25.1 -18.2L-32.4 -23.5M-9.6 -29.5L-12.4 -38.0M9.6 -29.5L12.4 -38.0M25.1 -18.2L32.4 -23.5\" stroke=\"#A00006\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><circle r=\"25\" fill=\"#A00006\"/><circle cx=\"-7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-5 4q5 5 10 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"-14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/><circle cx=\"14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/></g><g transform=\"translate(94 106) scale(1.32)\"><path d=\"M-12 26l-6 17h-6M10 26l7 16h6\" stroke=\"#A00002\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M-40 10q-14 2-18 -14M40 8q14-2 18-16\" stroke=\"#A00002\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g fill=\"#A00003\"><circle cx=\"-24\" cy=\"6\" r=\"17\"/><circle cx=\"-2\" cy=\"-8\" r=\"24\"/><circle cx=\"24\" cy=\"3\" r=\"18\"/><rect x=\"-41\" y=\"4\" width=\"83\" height=\"23\" rx=\"11.5\"/></g><circle cx=\"-9\" cy=\"4\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"5\" cy=\"4\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-7 10q5 5 10 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"-17\" cy=\"11\" r=\"3.2\" fill=\"#A00002\"/><circle cx=\"13\" cy=\"11\" r=\"3.2\" fill=\"#A00002\"/></g><path transform=\"translate(38 42) scale(0.72)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/><path transform=\"translate(170 150) scale(0.5)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/>",
  cloud: "<g transform=\"translate(100 100) scale(1.75)\"><path d=\"M-11 26l-2 17h-6M11 26l2 17h6\" stroke=\"#A00002\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g fill=\"#A00003\"><circle cx=\"-24\" cy=\"6\" r=\"17\"/><circle cx=\"-2\" cy=\"-8\" r=\"24\"/><circle cx=\"24\" cy=\"3\" r=\"18\"/><rect x=\"-41\" y=\"4\" width=\"83\" height=\"23\" rx=\"11.5\"/></g><circle cx=\"-9\" cy=\"4\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"5\" cy=\"4\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-7 10q5 5 10 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"-17\" cy=\"11\" r=\"3.2\" fill=\"#A00002\"/><circle cx=\"13\" cy=\"11\" r=\"3.2\" fill=\"#A00002\"/></g><path transform=\"translate(42 44) scale(0.7)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/><path transform=\"translate(162 162) scale(0.5)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/>",
  storm: "<g transform=\"translate(140 64) scale(0.7)\"><path d=\"M31.0 0.0L40.0 0.0M25.1 18.2L32.4 23.5M9.6 29.5L12.4 38.0M-9.6 29.5L-12.4 38.0M-25.1 18.2L-32.4 23.5M-31.0 0.0L-40.0 0.0M-25.1 -18.2L-32.4 -23.5M-9.6 -29.5L-12.4 -38.0M9.6 -29.5L12.4 -38.0M25.1 -18.2L32.4 -23.5\" stroke=\"#A00006\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><circle r=\"25\" fill=\"#A00006\"/><circle cx=\"-7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-5 4q5 5 10 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"-14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/><circle cx=\"14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/></g><g transform=\"translate(88 96) scale(1.2)\"><path transform=\"translate(-6 24) scale(1)\" d=\"M2 0L-9 18h8L-6 34L10 12H2L8 0z\" fill=\"#A00007\"/><path d=\"M10 32l-3 8M22 36l-3 8M34 32l-3 8\" stroke=\"#A00008\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g fill=\"#A00004\"><circle cx=\"-24\" cy=\"6\" r=\"17\"/><circle cx=\"-2\" cy=\"-8\" r=\"24\"/><circle cx=\"24\" cy=\"3\" r=\"18\"/><rect x=\"-41\" y=\"4\" width=\"83\" height=\"23\" rx=\"11.5\"/></g><circle cx=\"-9\" cy=\"4\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"5\" cy=\"4\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-14 -1l6-2.6M10 -1l-6-2.6M-7 13q2.5-2.5 5 0t5 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/></g><path transform=\"translate(160 152) scale(0.55)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/>",
  moon: "<g transform=\"translate(92 110) scale(2.1)\"><path d=\"M24.72 8.06A26 26 0 1 1 0.40 -26.00A21 21 0 1 0 24.72 8.06Z\" fill=\"#A00009\"/><path d=\"M-14 -2q3 3.5 6.5 0M-4 6q3 3.5 6.5 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><circle cx=\"-12\" cy=\"11\" r=\"3\" fill=\"#A00002\"/><path d=\"M18 -26h8l-8 9h8M30 -40h6l-6 7h6\" stroke=\"#A00002\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><path transform=\"translate(150 156) scale(0.62)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/><path transform=\"translate(40 52) scale(0.5)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/>",
  sun: "<g transform=\"translate(100 100) scale(1.85)\"><path d=\"M31.0 0.0L40.0 0.0M25.1 18.2L32.4 23.5M9.6 29.5L12.4 38.0M-9.6 29.5L-12.4 38.0M-25.1 18.2L-32.4 23.5M-31.0 0.0L-40.0 0.0M-25.1 -18.2L-32.4 -23.5M-9.6 -29.5L-12.4 -38.0M9.6 -29.5L12.4 -38.0M25.1 -18.2L32.4 -23.5\" stroke=\"#A00006\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><circle r=\"25\" fill=\"#A00006\"/><circle cx=\"-7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-5 4q5 5 10 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"-14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/><circle cx=\"14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/></g><path transform=\"translate(36 40) scale(0.55)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/><path transform=\"translate(168 166) scale(0.5)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/>",
  cool: "<g transform=\"translate(100 100) scale(1.85)\"><path d=\"M31.0 0.0L40.0 0.0M25.1 18.2L32.4 23.5M9.6 29.5L12.4 38.0M-9.6 29.5L-12.4 38.0M-25.1 18.2L-32.4 23.5M-31.0 0.0L-40.0 0.0M-25.1 -18.2L-32.4 -23.5M-9.6 -29.5L-12.4 -38.0M9.6 -29.5L12.4 -38.0M25.1 -18.2L32.4 -23.5\" stroke=\"#A00006\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><circle r=\"25\" fill=\"#A00006\"/><circle cx=\"-7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><circle cx=\"7\" cy=\"-2\" r=\"2.5\" fill=\"#A00001\"/><path d=\"M-5 4q5 5 10 0\" stroke=\"#A00001\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"-14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/><circle cx=\"14\" cy=\"6\" r=\"3.2\" fill=\"#A00003\"/><path d=\"M-21.5 -9l6 1.4M21.5 -9l-6 1.4M-2.4 -6.4q2.4-1.6 4.8 0\" stroke=\"#A00001\" stroke-width=\"2.2\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M-16.5 -8.5h13.2q1.6 0 1.3 1.7l-.9 4.6q-.7 3.6-4.4 3.6h-4.2q-3.7 0-4.8-3.6l-1.3-4.6q-.4-1.7 1.1-1.7zM3.3 -8.5h13.2q1.5 0 1.1 1.7l-1.3 4.6q-1.1 3.6-4.8 3.6h-4.2q-3.7 0-4.4-3.6l-.9-4.6q-.3-1.7 1.3-1.7z\" fill=\"#A00001\"/><path d=\"M-13.6 -6.4l3.2 3.4M6.2 -6.4l3.2 3.4\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></g><path transform=\"translate(36 40) scale(0.55)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/><path transform=\"translate(168 166) scale(0.5)\" d=\"M0-10C1.2-2.6 2.6-1.2 10 0 2.6 1.2 1.2 2.6 0 10-1.2 2.6-2.6 1.2-10 0-2.6-1.2-1.2-2.6 0-10z\" fill=\"#A0000A\"/>",
};
const SLOTS: [string, keyof Art][] = [['#A00001', 'k'], ['#A00002', 'w'], ['#A00003', 'l'], ['#A00004', 'm'], ['#A00005', 'g'], ['#A00006', 'sun'], ['#A00007', 'bolt'], ['#A00008', 'rain'], ['#A00009', 'moon'], ['#A0000A', 'spark']];

/** The SVG for one buddy in a theme's colours, on a solid colour if `bg` is given */
export function artXml(id: string, a: Art, bg?: string) {
  let x = ART[id] || ART.sunny;
  for (const [c, k] of SLOTS) x = x.split(c).join(a[k]);
  return `<svg viewBox="0 0 200 200" fill="none">${bg ? `<rect width="200" height="200" fill="${bg}"/>` : ''}${x}</svg>`;
}
/** The theme you picked, with its raw colours */
export function usePal(): Pal { const s = useStore(); return THEMES.find((t) => t.id === s.pal) || THEMES[0]; }

/** One buddy in a circle (or a rounded square with `radius`) */
export function BuddyArt({ id, size = 44, bg, radius }: { id: string; size?: number; bg?: string; radius?: number }) {
  const t = usePal();
  return (
    <View style={{ width: size, height: size, borderRadius: radius ?? size / 2, overflow: 'hidden', backgroundColor: bg }}>
      <SvgXml xml={artXml(id, t.art, bg)} width={size} height={size} />
    </View>
  );
}

/** The app icon: a buddy on your theme's sky */
export function AppIcon({ id, size = 64 }: { id?: string; size?: number }) {
  const s = useStore(), t = usePal();
  return (
    <GradBox g={t.wel} style={{ width: size, height: size, borderRadius: size * 0.225 }}>
      <SvgXml xml={artXml(id || s.aic || 'sunny', t.art)} width={size} height={size} />
    </GradBox>
  );
}

/** Your picture: your photo, a buddy, or your initial */
export function MyAvatar({ name, size = 40, onPress, label = 'Open menu' }: { name?: string; size?: number; onPress?: () => void; label?: string }) {
  const s = useStore(), t = usePal(), [bad, setBad] = useState('');
  let L = avLook(s.avatar, name ?? s.name, t.pv);
  if (L.k === 'photo' && L.uri === bad) L = avLook(null, name ?? s.name, t.pv);
  const r = size / 2;
  const v = L.k === 'photo' ? <Image source={{ uri: L.uri }} onError={() => setBad(L.k === 'photo' ? L.uri : '')} style={{ width: size, height: size, borderRadius: r }} accessibilityIgnoresInvertColors />
    : L.k === 'art' ? <BuddyArt id={L.id} size={size} bg={L.bg} />
    : <View style={{ width: size, height: size, borderRadius: r, backgroundColor: L.bg, alignItems: 'center', justifyContent: 'center' }}><Txt v="med" color={L.ink} style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}>{L.text}</Txt></View>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}>{v}</Pressable> : v;
}
