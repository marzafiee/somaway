// Pieces that know about SomaWay: weather tiles, the week strip, avatars.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { F, useColors } from '../theme';
import { Battery, Icon, WxIcon } from './icons';
import { Txt } from './kit';
import { dNum, wdOf, weekIsos } from '../logic/dates';
import { fc } from '../logic/forecast';
import { BL } from '../logic/body';
import type { State, Weather } from '../logic/types';
import { MyAvatar } from './buddies';

export function WxTile({ w, size = 40, radius }: { w: Weather; size?: number; radius?: number }) {
  const C = useColors();
  return <View style={{ width: size, height: size, borderRadius: radius ?? size * 0.3, backgroundColor: C.wx[w], alignItems: 'center', justifyContent: 'center' }}><WxIcon w={w} size={size * 0.56} color={C.wxInk[w]} /></View>;
}
export function Avatar({ name, size = 40, onPress, bg }: { name: string; size?: number; onPress?: () => void; bg?: string }) {
  const C = useColors();
  if (!bg) return <MyAvatar name={name} size={size} onPress={onPress} />; // feat/menu-v7: your picked picture
  const t = (name || 'S').trim().slice(0, 1).toUpperCase() || 'S';
  const v = <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg || C.primary, alignItems: 'center', justifyContent: 'center' }}><Txt v="med" color="#FFFFFF" style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}>{t}</Txt></View>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={onPress} hitSlop={6}>{v}</Pressable> : v;
}
export function Initials({ text, size = 40 }: { text: string; size?: number }) {
  const C = useColors();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Txt v="med" color={C.tintText} style={{ fontSize: size * 0.36 }}>{text}</Txt></View>;
}

/** Seven days in a row, each with its weather. Tap a day to open it. */
export function WeekStrip({ s, mon, today }: { s: State; mon: string; today: string }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 4, paddingVertical: 4 }}>
      {weekIsos(mon).map((iso) => {
        const w = fc(s, iso), on = iso === today, ink = C.wxInk[w];
        const t = { fontFamily: F.med, color: ink, textAlign: 'center' as const };
        return (
          <Pressable key={iso} accessibilityRole="button" accessibilityLabel={`${wdOf(iso)} ${dNum(iso)}, ${w}${on ? ', today' : ''}`} onPress={() => router.push(`/day/${iso}`)}
            style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 1, gap: 2, borderRadius: 12, backgroundColor: C.wx[w], borderWidth: 1, borderColor: C.wx[w], opacity: pressed ? 0.8 : 1 })}>
            {on ? <View pointerEvents="none" style={{ position: 'absolute', top: -3.5, left: -3.5, right: -3.5, bottom: -3.5, borderRadius: 15.5, borderWidth: 1.5, borderColor: C.tabOnIcon }} /> : null}
            <Text style={[t, { fontSize: 9.5, color: w === 'Stormy' ? 'rgba(255,255,255,0.85)' : ink }]}>{wdOf(iso)}</Text>
            <Text style={[t, { fontSize: 16, lineHeight: 16 }]}>{dNum(iso)}</Text>
            <WxIcon w={w} size={16} color={ink} />
            <Text style={[t, { fontSize: 9 }]} numberOfLines={1}>{w}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Energy row for a week: battery per day, with a count when you checked in more than once */
export function EnergyRow({ rows, today }: { rows: { d: string; iso: string; fut: boolean; en: number | null; n: number }[]; today?: string }) {
  const C = useColors();
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {rows.map((x) => (
          <View key={x.iso} style={{ alignItems: 'center', flex: 1, gap: 2 }}>
            <Txt v="small" style={{ fontSize: 12 }} color={x.iso === today ? C.text : C.muted}>{x.d}</Txt>
            <View style={{ height: 30, justifyContent: 'center' }}>
              {x.fut ? null : <Battery n={x.en} size={28} color={C.text} />}
              {x.n > 1 ? <View style={{ position: 'absolute', right: -6, top: -2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Txt v="small" color="#FFFFFF" style={{ fontSize: 10, lineHeight: 13 }}>{String(x.n)}</Txt></View> : null}
            </View>
            <Txt v="small" fit style={{ fontSize: 11, alignSelf: 'stretch', textAlign: 'center' }} numberOfLines={1}>{x.fut ? ' ' : x.en == null ? (x.iso === today ? 'Not yet' : '–') : BL[x.en]}</Txt>
          </View>
        ))}
      </View>
      {rows.some((x) => x.n > 1) ? <Txt v="small" style={{ marginTop: 10, fontSize: 12 }}>A number means you checked in more than once that day. The battery shows your latest.</Txt> : null}
    </View>
  );
}

/** Five batteries to pick energy */
export function EnergyPick({ value, onPick, compact }: { value: number | null; onPick: (n: number) => void; compact?: boolean }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {BL.map((l, i) => {
        const on = value === i;
        return (
          <Pressable key={l} accessibilityRole="button" accessibilityLabel={`Energy ${l}`} accessibilityState={{ selected: on }} onPress={() => onPick(i)}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', paddingVertical: compact ? 8 : 12, borderRadius: 16, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, opacity: pressed ? 0.8 : 1 })}>
            <Battery n={i} size={compact ? 30 : 34} color={on ? '#FFFFFF' : C.text} />
            <Txt v="small" color={on ? '#FFFFFF' : C.text} style={{ fontSize: 12.5 }}>{l}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Horizontal cards, e.g. "Picked for your week" */
export function HScroll({ children }: { children: React.ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>{children}</ScrollView>;
}
export function IconText({ icon, text, color }: { icon: string; text: string; color?: string }) {
  const C = useColors();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={icon} size={14} color={color || C.muted} /><Txt v="small" color={color}>{text}</Txt></View>;
}
