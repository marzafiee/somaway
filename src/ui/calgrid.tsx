// The Week tab's Filter and Change view buttons, and the hour grid behind Week grid and 3 days.
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { F, useColors, type Colors } from '../theme';
import { Card, Txt } from './kit';
import { Icon } from './icons';
import { dayGrid, hourLabel, hourRange, MIN_M, PREFS0, PREFS_KEY, readPrefs, VIEWS, type CalFilter, type CalView, type Cat, type WeekPrefs } from '../logic/calview';
import { dLong, dNum, wdOf } from '../logic/dates';
import { fc, todayIso } from '../logic/forecast';
import type { State } from '../logic/types';

/* ---------- the saved view and filter ---------- */
let saved: WeekPrefs | null = null;
/** The view and filter, kept on this device under their own key. Read once per app start. */
export function useWeekPrefs(): [WeekPrefs, (p: Partial<WeekPrefs>) => void] {
  const [p, setP] = useState<WeekPrefs>(saved || PREFS0);
  useEffect(() => {
    if (saved) return;
    AsyncStorage.getItem(PREFS_KEY).then((raw) => { saved = saved || readPrefs(raw); setP(saved); }).catch(() => {});
  }, []);
  const set = (n: Partial<WeekPrefs>) => { const v = { ...p, ...n }; saved = v; setP(v); AsyncStorage.setItem(PREFS_KEY, JSON.stringify(v)).catch(() => {}); };
  return [p, set];
}

/** The colour for each group, the same dots the Month view uses */
export function catInk(C: Colors): Record<Cat | 'hol', string> {
  return { school: C.wx.Cloudy, shift: C.primary, activity: C.wx.Clear, other: C.wx.Clearing, hol: '#E58F65' };
}

/* ---------- header buttons ---------- */
function HeadBtn({ icon, label, value, dot, open, onPress }: { icon: string; label: string; value?: string; dot?: boolean; open: boolean; onPress: () => void }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={value ? { text: value } : undefined} accessibilityState={{ expanded: open }} onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={20} color={C.text} />
      {dot ? <View style={{ position: 'absolute', top: 8, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: C.primary, borderWidth: 1.5, borderColor: C.surface }} /> : null}
    </Pressable>
  );
}
/** The funnel. A dot shows while a filter is on. */
export function FilterBtn({ on, value, open, onPress }: { on: boolean; value: string; open: boolean; onPress: () => void }) {
  return <HeadBtn icon="filter" label="Filter" value={value} dot={on} open={open} onPress={onPress} />;
}
/** "Showing: School ✕". Tap it to see everything again. */
export function FilterPill({ label, onClear }: { label: string; onClear: () => void }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Showing ${label} only. Show everything`} onPress={onClear} hitSlop={6}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 32, paddingLeft: 12, paddingRight: 9, borderRadius: 100, backgroundColor: C.tint, marginBottom: 10, opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ fontFamily: F.med, fontSize: 13, color: C.tintText }}>Showing: {label}</Text>
      <Icon name="x" size={14} color={C.tintText} />
    </Pressable>
  );
}

type Native = { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };
/** The Change view button and its small menu, made from VIEWS. The current view has a tick. */
export function ViewMenu({ value, onChange }: { value: CalView; onChange: (v: CalView) => void }) {
  const C = useColors(), { width } = useWindowDimensions(), ref = useRef<React.ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const cur = VIEWS.find((v) => v.k === value) || VIEWS[0];
  const open = () => {
    const n = ref.current as unknown as Native | null;
    if (n && typeof n.measureInWindow === 'function') n.measureInWindow((x, y, w, h) => setAt({ top: y + h + 6, right: Math.max(12, width - x - w) }));
    else setAt({ top: 120, right: 16 });
  };
  const pick = (v: CalView) => { setAt(null); onChange(v); };
  return (
    <View ref={ref} collapsable={false}>
      <HeadBtn icon={cur.icon} label="Change view" value={cur.label} open={!!at} onPress={open} />
      <Modal visible={!!at} transparent animationType="fade" onRequestClose={() => setAt(null)} statusBarTranslucent>
        <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={() => setAt(null)} />
        <View accessibilityRole="menu" style={{ position: 'absolute', top: at?.top ?? 0, right: at?.right ?? 16, minWidth: 200, backgroundColor: C.sheet, borderRadius: 16, borderWidth: 1, borderColor: C.border, paddingVertical: 6,
          shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
          {VIEWS.map((v) => (
            <Pressable key={v.k} accessibilityRole="menuitem" accessibilityState={{ selected: v.k === value }} onPress={() => pick(v.k)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 14, backgroundColor: pressed ? C.tint : 'transparent' })}>
              <Icon name={v.icon} size={18} color={C.text} />
              <Text style={{ flex: 1, fontFamily: F.body, fontSize: 15, color: C.text }}>{v.label}</Text>
              {v.k === value ? <Icon name="check" size={18} color={C.primary} /> : null}
            </Pressable>
          ))}
        </View>
      </Modal>
    </View>
  );
}

/* ---------- the hour grid ---------- */
const HOUR = 48, GUT = 40, TAP = 44;
/** Reaches about 44pt around something smaller */
const slop = (h: number, w: number) => { const v = Math.max(0, Math.ceil((TAP - h) / 2)), x = Math.max(0, Math.ceil((TAP - w) / 2)); return { top: v, bottom: v, left: x, right: x }; };
const say = (iso: string, x: { title: string; type: string; time: string; done?: boolean }) => `${x.title}, ${x.type}, ${x.time}, ${dLong(iso)}${x.done ? ', done' : ''}`;

/** Week grid (7 days) and 3 days: a column for each day, an hour on each row, and a strip for the day's untimed things. */
export function CalGrid({ s, days, f, dot }: { s: State; days: string[]; f: CalFilter; dot: (iso: string) => React.ReactNode }) {
  const C = useColors(), ti = todayIso(s), ink = catInk(C), [w, setW] = useState(0);
  const grid = days.map((iso) => ({ iso, ...dayGrid(s, iso, f) }));
  const [h0, h1] = hourRange(grid), hours = Array.from({ length: h1 - h0 }, (_, k) => h0 + k);
  const colW = w ? (w - GUT) / days.length : 0, narrow = days.length > 3, strip = grid.some((d) => d.allDay.length);
  const go = (iso: string, id?: number) => router.push(id == null ? `/day/${iso}` : `/edit?id=${id}&iso=${iso}`);
  const rule = { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.border };
  return (
    <Card style={{ padding: 0, overflow: 'hidden', borderRadius: 19 }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <View style={[{ flexDirection: 'row', paddingLeft: GUT }, rule]}>
          {grid.map(({ iso }) => (
            <Pressable key={iso} accessibilityRole="button" accessibilityLabel={`${dLong(iso)}, ${fc(s, iso)}`} onPress={() => go(iso)} style={{ flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <Txt v="small" style={{ fontSize: 11.5, lineHeight: 14 }}>{narrow ? wdOf(iso).slice(0, 1) : wdOf(iso)}</Txt>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: iso === ti ? C.primary : 'transparent' }}>
                <Txt v="med" style={{ fontSize: 13.5, lineHeight: 17 }} color={iso === ti ? C.onPrimary : C.text}>{String(dNum(iso))}</Txt>
              </View>
              {dot(iso)}
            </Pressable>
          ))}
        </View>
        {strip ? (
          <View style={[{ flexDirection: 'row', paddingVertical: 4 }, rule]}>
            <View style={{ width: GUT, justifyContent: 'center' }}><Txt v="small" style={{ fontSize: 10, lineHeight: 12, textAlign: 'center' }}>All day</Txt></View>
            {grid.map((d) => (
              <View key={d.iso} style={{ flex: 1, paddingHorizontal: 1.5, gap: 3 }}>
                {d.allDay.map((a) => (
                  <Pressable key={a.key} disabled={a.cat === 'hol'} accessibilityRole={a.cat === 'hol' ? 'text' : 'button'} accessibilityLabel={say(d.iso, a)} onPress={() => go(d.iso, a.id)} hitSlop={slop(28, colW - 3)}
                    style={({ pressed }) => ({ minHeight: 28, justifyContent: 'center', borderRadius: 6, paddingHorizontal: 4, backgroundColor: a.cat === 'hol' ? C.seg : C.tint, borderLeftWidth: 3, borderLeftColor: ink[a.cat], opacity: a.done ? 0.55 : pressed ? 0.75 : 1 })}>
                    <Txt v="med" numberOfLines={1} color={a.cat === 'hol' ? C.text : C.tintText} style={{ fontSize: 10.5, lineHeight: 13, textDecorationLine: a.done ? 'line-through' : 'none' }}>{a.title}</Txt>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', height: (h1 - h0) * HOUR }}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {hours.map((h) => <View key={h} style={{ position: 'absolute', left: GUT, right: 0, top: (h - h0) * HOUR, height: StyleSheet.hairlineWidth, backgroundColor: C.border }} />)}
          </View>
          <View style={{ width: GUT }}>
            {hours.map((h) => <Txt key={h} v="small" style={{ position: 'absolute', top: (h - h0) * HOUR + 2, right: 5, fontSize: 10, lineHeight: 12 }}>{hourLabel(h)}</Txt>)}
          </View>
          {grid.map((d) => (
            <View key={d.iso} style={{ flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: C.border }}>
              {colW ? d.timed.map((b) => {
                const cw = colW / b.cols, bw = cw - 2, bh = (Math.max(b.b - b.a, MIN_M) / 60) * HOUR - 2, roomy = bh > 40 && !narrow;
                return (
                  <Pressable key={b.key} accessibilityRole="button" accessibilityLabel={say(d.iso, b)} onPress={() => go(d.iso, b.id)} hitSlop={slop(bh, bw)}
                    style={({ pressed }) => ({ position: 'absolute', top: ((b.a - h0 * 60) / 60) * HOUR + 1, left: b.col * cw + 1, width: bw, height: bh, overflow: 'hidden',
                      borderRadius: 6, borderLeftWidth: 3, borderLeftColor: ink[b.cat], backgroundColor: C.tint, paddingHorizontal: 3, paddingVertical: 2, opacity: pressed ? 0.75 : 1 })}>
                    <Txt v="med" numberOfLines={bh > 40 ? 3 : 1} color={C.tintText} style={{ fontSize: 10.5, lineHeight: 13 }}>{b.title}</Txt>
                    {roomy ? <Txt v="small" numberOfLines={1} color={C.tintText} style={{ fontSize: 10, lineHeight: 12 }}>{b.time}</Txt> : null}
                  </Pressable>
                );
              }) : null}
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}
