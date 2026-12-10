// Earlier days, Daylio style. One day pill on the check-in card: Today, Yesterday, Other day.
// Nothing counts days in a row. Any day you add counts the same.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { F, mix, useColors } from '../theme';
import { Btn, Card, Sheet, Txt, toast } from './kit';
import { Battery, Icon } from './icons';
import { addDays, dLong, dNum, FULL, mon3, wdOf } from '../logic/dates';
import { todayIso } from '../logic/forecast';
import { BL, bodyOf } from '../logic/body';
import { dayName, dayWord, feelSub, pastSub, pillLabel, savedEn, whichDays } from '../logic/checkin';
import { setDayEnergy } from '../store';
import type { State, Weather } from '../logic/types';

/** Battery tint on Today: from Stormy for Empty to Clear for Full */
const TINT: (Weather | [Weather, Weather, number])[] = ['Stormy', 'Cloudy', 'Clearing', ['Clearing', 'Clear', 0.55], 'Clear'];

/** Five batteries. One tap is a check-in. */
export function BatRow({ value, onPick, size = 30, tint, label = 'Energy' }: { value: number | null; onPick: (n: number) => void; size?: number; tint?: boolean; label?: string }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {BL.map((l, i) => {
        const on = value === i, w = TINT[i], wx = !tint ? null : typeof w === 'string' ? C.wx[w] : mix(C.wx[w[0]], C.wx[w[1]], w[2]);
        const bg = on ? C.primary : wx ? mix(wx, C.surface, 0.8) : C.surface, bd = on ? C.primary : wx ? mix(wx, C.surface, 0.45) : C.border;
        return (
          <Pressable key={l} accessibilityRole="button" accessibilityLabel={`${label} ${l}`} accessibilityState={{ selected: on }} onPress={() => onPick(i)}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', paddingTop: size >= 30 ? 10 : 8, paddingBottom: size >= 30 ? 9 : 7, borderRadius: 14, borderWidth: 1, borderColor: bd, backgroundColor: bg, opacity: pressed ? 0.8 : 1 })}>
            <Battery n={i} size={size} color={on ? '#FFFFFF' : C.text} />
            <Txt v="small" color={on ? '#FFFFFF' : C.text} style={{ fontSize: 12.5 }}>{l}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** "Today ▾". Filled when an earlier day is picked. */
export function DayPill({ ti, iso, open, onPress }: { ti: string; iso: string | null; open: boolean; onPress: () => void }) {
  const C = useColors(), past = !!iso && iso !== ti;
  const fg = past ? '#FFFFFF' : C.dark ? C.text : C.primary;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Day: ${past ? dLong(iso as string) : 'Today'}. Change day`} accessibilityState={{ expanded: open }} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingLeft: 12, paddingRight: 10, borderRadius: 100, borderWidth: 1,
        borderColor: past ? C.primary : mix(C.primary, C.surface, C.dark ? 0.45 : 0.7), backgroundColor: past ? C.primary : mix(C.primary, C.surface, C.dark ? 0.75 : 0.92), opacity: pressed ? 0.85 : 1 })}>
      <Text style={{ fontFamily: F.med, fontSize: 13, color: fg }}>{pillLabel(ti, iso)}</Text>
      <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="chevR" size={14} color={fg} /></View>
    </Pressable>
  );
}

export type PdKey = 'today' | 'y' | 'other';
/** The small pop-up under the pill. A soft cover over the card closes it. `inset` is the card padding. */
export function DayPop({ ti, iso, onPick, onClose, inset = 16 }: { ti: string; iso: string | null; onPick: (k: PdKey) => void; onClose: () => void; inset?: number }) {
  const C = useColors(), y = addDays(ti, -1), cur: PdKey = !iso || iso === ti ? 'today' : iso === y ? 'y' : 'other';
  const opt = (k: PdKey, l: string, ic?: string) => {
    const on = cur === k, fg = on ? '#FFFFFF' : C.text;
    return (
      <Pressable key={k} accessibilityRole="menuitem" accessibilityState={{ selected: on }} onPress={() => onPick(k)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 36, paddingHorizontal: 13, borderRadius: 100, borderWidth: 1,
          borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.dark ? C.tint : C.sheet, opacity: pressed ? 0.85 : 1 })}>
        {ic ? <Icon name={ic} size={15} color={fg} /> : null}
        <Text style={{ fontFamily: F.med, fontSize: 13.5, color: fg }}>{l}</Text>
      </Pressable>
    );
  };
  return (
    <>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: -inset, left: -inset, right: -inset, bottom: -inset, borderRadius: 19, backgroundColor: C.dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.55)' }} />
      <View accessibilityRole="menu" accessibilityLabel="Check in for" style={{ position: 'absolute', top: 50 - inset, right: 12 - inset, flexDirection: 'row', gap: 6, padding: 8, borderRadius: 16,
        backgroundColor: C.dark ? C.seg : C.surface, shadowColor: '#14143C', shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 8 }}>
        {opt('today', 'Today')}{opt('y', 'Yesterday')}{opt('other', 'Other day', 'cal')}
      </View>
    </>
  );
}

/** Which day? Six days a page, starting the day before yesterday. */
export function WhichDay({ visible, ti, onPick, onClose }: { visible: boolean; ti: string; onPick: (iso: string) => void; onClose: () => void }) {
  const C = useColors(), [pg, setPg] = useState(0);
  useEffect(() => { if (visible) setPg(0); }, [visible]);
  const link = (l: string, f: () => void) => <Pressable accessibilityRole="button" onPress={f} hitSlop={8}><Txt v="med" style={{ fontSize: 14, textDecorationLine: 'underline' }}>{l}</Txt></Pressable>;
  return (
    <Sheet visible={visible} onClose={onClose} title="Which day?" sub="Pick the day you want to add.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
        {whichDays(ti, pg).map((iso) => (
          <Pressable key={iso} accessibilityRole="button" accessibilityLabel={dLong(iso)} onPress={() => onPick(iso)}
            style={({ pressed }) => ({ width: '31.6%', alignItems: 'center', paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, opacity: pressed ? 0.8 : 1 })}>
            <Txt v="med">{`${wdOf(iso)} ${dNum(iso)}`}</Txt>
            <Txt v="small" style={{ fontSize: 11.5, marginTop: 2 }}>{mon3(iso)}</Txt>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 4 }}>
        {link('Earlier days', () => setPg(pg + 1))}
        {pg ? link('Later days', () => setPg(pg - 1)) : null}
      </View>
    </Sheet>
  );
}

/** The check-in card for an earlier day. One tap saves it. */
export function PastDayBody({ s, iso, pill, size, onSaved, onFull }: { s: State; iso: string; pill: React.ReactNode; size?: number; onSaved: () => void; onFull: () => void }) {
  const ti = todayIso(s), b = bodyOf(s, iso);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt v="title" style={{ flex: 1, fontSize: 20 }}>{`How was ${dayWord(ti, iso)}?`}</Txt>
        {pill}
      </View>
      <Txt v="lead" style={{ marginTop: 4, marginBottom: 12 }}>{pastSub(iso, b)}</Txt>
      <BatRow value={savedEn(b)} size={size} tint={size == null} label={`Energy for ${dayName(ti, iso)}`} onPick={(en) => { toast(setDayEnergy(iso, en)); onSaved(); }} />
      <View style={{ marginTop: 12 }}><Btn small arrow kind="light" label="Add sleep, tags or a note" onPress={onFull} /></View>
    </View>
  );
}

/** Week: a past day asks how it felt */
export function PastDayFeel({ s, iso }: { s: State; iso: string }) {
  const ti = todayIso(s);
  if (!(iso < ti)) return null;
  const b = bodyOf(s, iso);
  return (
    <Card style={{ marginTop: 10, marginBottom: 10 }}>
      <Txt v="title" style={{ fontSize: 20 }}>{`How did ${FULL[wdOf(iso)]} feel?`}</Txt>
      <Txt v="lead" style={{ marginTop: 4, marginBottom: 10 }}>{feelSub(b)}</Txt>
      <BatRow value={savedEn(b)} size={26} label={`Energy for ${FULL[wdOf(iso)]}`} onPick={(en) => toast(setDayEnergy(iso, en))} />
      <Pressable accessibilityRole="button" onPress={() => router.push(`/checkin?iso=${iso}` as never)} hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 12 }}>
        <Txt v="med" style={{ fontSize: 14, textDecorationLine: 'underline' }}>Add sleep, tags or a note</Txt>
      </Pressable>
    </Card>
  );
}
