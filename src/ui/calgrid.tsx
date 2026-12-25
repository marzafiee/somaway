// The Week tab's Filter and Change view buttons, and the hour grid behind Week grid and 3 days.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { router } from 'expo-router';
import { F, useColors, type Colors } from '../theme';
import { Card, Txt } from './kit';
import { Icon } from './icons';
import { addHref, addType, CATS, catsLabel, dayGrid, hourLabel, hourRange, MIN_M, PREFS0, slotAt, toggleCat, VIEWS, type CalView, type Cat, type WeekPrefs } from '../logic/calview';
import { andJ, dLong, dNum, fromKey, wdOf } from '../logic/dates';
import { fc, todayIso } from '../logic/forecast';
import { inkFor } from '../logic/colors';
import type { State } from '../logic/types';
import { loadWeekView, saveWeekView, weekViewNow } from '../weekView';

/* ---------- the saved view and filter ---------- */
/** The view and filter, kept on this device under their own key (src/weekView.ts) */
export function useWeekPrefs(): [WeekPrefs, (p: Partial<WeekPrefs>) => void] {
  const [p, setP] = useState<WeekPrefs>(weekViewNow() || PREFS0);
  useEffect(() => { if (!weekViewNow()) loadWeekView().then(setP).catch(() => {}); }, []);
  const set = (n: Partial<WeekPrefs>) => { const v = { ...p, ...n }; setP(v); saveWeekView(v); };
  return [p, set];
}

/** The colour for each group, the same dots the Month view uses */
export function catInk(C: Colors): Record<Cat | 'hol', string> {
  return { school: C.wx.Cloudy, shift: C.primary, activity: C.wx.Clear, other: C.wx.Clearing, hol: '#E58F65' };
}

/* ---------- header buttons ---------- */
/** A round header button. It shows as on while its menu is open or a filter is on. count: a small badge, like the number of groups ticked. */
function HeadBtn({ icon, label, value, count = 0, open, onPress }: { icon: string; label: string; value?: string; count?: number; open: boolean; onPress: () => void }) {
  const C = useColors(), hot = open || count > 0;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={value ? { text: value } : undefined} accessibilityState={{ expanded: open }} onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: hot ? C.tint : C.surface, borderWidth: 1, borderColor: hot ? C.primary : C.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={20} color={hot ? C.tintText : C.text} />
      {count ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 4, backgroundColor: C.primary, borderWidth: 2, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.med, fontSize: 11, lineHeight: 13, color: C.onPrimary }}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
/** "School, Shifts ✕" while a filter is on. Tap it to see everything again. */
export function FilterPill({ cats, onClear }: { cats: Cat[]; onClear: () => void }) {
  const C = useColors(), names = CATS.filter(([k]) => cats.includes(k)).map(([, l]) => l);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Showing ${andJ(names)} only. Show everything`} onPress={onClear} hitSlop={6}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 32, paddingLeft: 12, paddingRight: 9, borderRadius: 100, backgroundColor: C.tint, marginBottom: 10, opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ fontFamily: F.med, fontSize: 13, color: C.tintText }}>{catsLabel(cats)}</Text>
      <Icon name="x" size={14} color={C.tintText} />
    </Pressable>
  );
}

type Native = { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };
type At = { top: number; right: number } | null;
/** Where a header button's menu opens: just under the button, lined up with its right edge. null while it's closed. */
function usePop() {
  const { width } = useWindowDimensions(), ref = useRef<React.ComponentRef<typeof View>>(null);
  const [at, setAt] = useState<At>(null);
  const open = () => {
    const n = ref.current as unknown as Native | null;
    if (n && typeof n.measureInWindow === 'function') n.measureInWindow((x, y, w, h) => setAt({ top: y + h + 6, right: Math.max(12, width - x - w) }));
    else setAt({ top: 120, right: 16 });
  };
  return { ref, at, open, close: () => setAt(null) };
}
/** The small menu itself. Tap outside to close it. */
function Pop({ at, onClose, children }: { at: At; onClose: () => void; children: React.ReactNode }) {
  const C = useColors();
  return (
    <Modal visible={!!at} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={onClose} />
      <View accessibilityRole="menu" style={{ position: 'absolute', top: at?.top ?? 0, right: at?.right ?? 16, minWidth: 200, backgroundColor: C.sheet, borderRadius: 16, borderWidth: 1, borderColor: C.border, paddingVertical: 6,
        shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
        {children}
      </View>
    </Modal>
  );
}
/** One 44pt row in a menu */
function Row({ role, state, left, label, right, onPress }: { role: 'menuitem' | 'checkbox'; state: { selected?: boolean; checked?: boolean }; left?: React.ReactNode; label: string; right?: React.ReactNode; onPress: () => void }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole={role} accessibilityState={state} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 14, backgroundColor: pressed ? C.tint : 'transparent' })}>
      {left}
      <Text style={{ flex: 1, fontFamily: F.body, fontSize: 15, color: C.text }}>{label}</Text>
      {right}
    </Pressable>
  );
}

/** The funnel and its menu. Tick as many groups as you like, or Everything to clear them. It stays open until you tap outside. */
export function FilterMenu({ value, onChange }: { value: Cat[]; onChange: (cs: Cat[]) => void }) {
  const C = useColors(), ink = catInk(C), p = usePop();
  return (
    <View ref={p.ref} collapsable={false}>
      <HeadBtn icon="filter" label="Filter" value={value.length ? catsLabel(value) : 'Everything'} count={value.length} open={!!p.at} onPress={p.open} />
      <Pop at={p.at} onClose={p.close}>
        <Row role="menuitem" state={{ selected: !value.length }} label="Everything" right={value.length ? null : <Icon name="check" size={18} color={C.primary} />} onPress={() => onChange([])} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.border, marginVertical: 5 }} />
        {CATS.map(([k, l]) => {
          const on = value.includes(k);
          return (
            <Row key={k} role="checkbox" state={{ checked: on }} label={l} onPress={() => onChange(toggleCat(value, k))}
              left={<View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ink[k], borderWidth: StyleSheet.hairlineWidth, borderColor: C.border }} />}
              right={<View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={14} color={C.onPrimary} /> : null}</View>} />
          );
        })}
      </Pop>
    </View>
  );
}

/** The Change view button and its small menu, made from VIEWS. The current view has a tick. */
export function ViewMenu({ value, onChange }: { value: CalView; onChange: (v: CalView) => void }) {
  const C = useColors(), p = usePop(), cur = VIEWS.find((v) => v.k === value) || VIEWS[0];
  return (
    <View ref={p.ref} collapsable={false}>
      <HeadBtn icon={cur.icon} label="Change view" value={cur.label} open={!!p.at} onPress={p.open} />
      <Pop at={p.at} onClose={p.close}>
        {VIEWS.map((v) => (
          <Row key={v.k} role="menuitem" state={{ selected: v.k === value }} label={v.label} onPress={() => { p.close(); onChange(v.k); }}
            left={<Icon name={v.icon} size={18} color={C.text} />} right={v.k === value ? <Icon name="check" size={18} color={C.primary} /> : null} />
        ))}
      </Pop>
    </View>
  );
}

/* ---------- the hour grid ---------- */
const HOUR = 48, GUT = 40, TAP = 44;
/** Reaches about 44pt around something smaller */
const slop = (h: number, w: number) => { const v = Math.max(0, Math.ceil((TAP - h) / 2)), x = Math.max(0, Math.ceil((TAP - w) / 2)); return { top: v, bottom: v, left: x, right: x }; };
const say = (iso: string, x: { title: string; type: string; time: string; done?: boolean }) => `${x.title}, ${x.type}, ${x.time}, ${dLong(iso)}${x.done ? ', done' : ''}`;
const A_NEW = { shift: 'a shift', activity: 'an activity', other: 'something' };
/** True while VoiceOver or TalkBack is on */
function useReader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setOn).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => sub?.remove();
  }, []);
  return on;
}

/** Week grid (7 days) and 3 days: a column for each day, an hour on each row, and a strip for the day's untimed things. */
export function CalGrid({ s, days, cats, dot }: { s: State; days: string[]; cats: Cat[]; dot: (iso: string) => React.ReactNode }) {
  const C = useColors(), ti = todayIso(s), ink = catInk(C), [w, setW] = useState(0), reader = useReader();
  const grid = days.map((iso) => ({ iso, ...dayGrid(s, iso, cats) }));
  const [h0, h1] = hourRange(grid), hours = Array.from({ length: h1 - h0 }, (_, k) => h0 + k);
  const colW = w ? (w - GUT) / days.length : 0, narrow = days.length > 3, strip = grid.some((d) => d.allDay.length);
  const go = (iso: string, id?: number) => router.push(id == null ? `/day/${iso}` : `/edit?id=${id}&iso=${iso}`);
  // Tap an empty slot, today or later: the first tap shows a ghost, a tap on the ghost opens Add. It goes when the days change.
  const kind = addType(cats), dk = days.join(), [ghost, setGhost] = useState<{ dk: string; iso: string; a: number; b: number } | null>(null);
  const g = ghost && ghost.dk === dk ? ghost : null;
  const tap = (iso: string, e: GestureResponderEvent) => {
    // a screen reader can't aim at a time, so it goes straight to Add on that day
    if (reader) { router.push(addHref(iso, kind)); return; }
    const n = e.nativeEvent as unknown as { locationY?: number; offsetY?: number }, y = n.locationY ?? n.offsetY ?? 0;
    setGhost({ dk, iso, ...slotAt(h0 * 60 + (y / HOUR) * 60, Math.min(h1 * 60, 1410)) });
  };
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
            <View style={{ width: GUT, justifyContent: 'center' }}><Txt v="small" fit style={{ fontSize: 10, lineHeight: 12, textAlign: 'center' }}>All day</Txt></View>
            {grid.map((d) => (
              <View key={d.iso} style={{ flex: 1, paddingHorizontal: 1.5, gap: 3 }}>
                {d.allDay.map((a) => {
                  // a course colour: its ink on the edge, a light fill, and the usual text colour
                  const k = a.color ? inkFor(a.color, C) : null;
                  return (
                    <Pressable key={a.key} disabled={a.cat === 'hol'} accessibilityRole={a.cat === 'hol' ? 'text' : 'button'} accessibilityLabel={say(d.iso, a)} onPress={() => go(d.iso, a.id)} hitSlop={slop(28, colW - 3)}
                      style={({ pressed }) => ({ minHeight: 28, justifyContent: 'center', borderRadius: 6, paddingHorizontal: 4, backgroundColor: a.cat === 'hol' ? C.seg : k ? k.fill : C.tint, borderLeftWidth: 3, borderLeftColor: k ? k.ink : ink[a.cat], opacity: a.done ? 0.55 : pressed ? 0.75 : 1 })}>
                      <Txt v="med" numberOfLines={1} color={a.cat === 'hol' || k ? C.text : C.tintText} style={{ fontSize: 10.5, lineHeight: 13, textDecorationLine: a.done ? 'line-through' : 'none' }}>{a.title}</Txt>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', height: (h1 - h0) * HOUR }}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {hours.map((h) => <View key={h} style={{ position: 'absolute', left: GUT, right: 0, top: (h - h0) * HOUR, height: StyleSheet.hairlineWidth, backgroundColor: C.border }} />)}
          </View>
          <View style={{ width: GUT }}>
            {hours.map((h) => <Txt key={h} v="small" fit style={{ position: 'absolute', top: (h - h0) * HOUR + 2, left: 0, right: 5, fontSize: 10, lineHeight: 12, textAlign: 'right' }}>{hourLabel(h)}</Txt>)}
          </View>
          {grid.map((d) => (
            <View key={d.iso} style={{ flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: C.border }}>
              {d.iso >= ti ? <Pressable accessibilityRole="button" accessibilityLabel={`Add on ${dLong(d.iso)}`} onPress={(e) => tap(d.iso, e)} style={StyleSheet.absoluteFill} /> : null}
              {colW ? d.timed.map((b) => {
                const cw = colW / b.cols, bw = cw - 2, bh = (Math.max(b.b - b.a, MIN_M) / 60) * HOUR - 2, roomy = bh > 40 && !narrow;
                const k = b.color ? inkFor(b.color, C) : null, tc = k ? C.text : C.tintText;
                return (
                  <Pressable key={b.key} accessibilityRole="button" accessibilityLabel={say(d.iso, b)} onPress={() => go(d.iso, b.id)} hitSlop={slop(bh, bw)}
                    style={({ pressed }) => ({ position: 'absolute', top: ((b.a - h0 * 60) / 60) * HOUR + 1, left: b.col * cw + 1, width: bw, height: bh, overflow: 'hidden',
                      borderRadius: 6, borderLeftWidth: 3, borderLeftColor: k ? k.ink : ink[b.cat], backgroundColor: k ? k.fill : C.tint, paddingHorizontal: 3, paddingVertical: 2, opacity: pressed ? 0.75 : 1 })}>
                    <Txt v="med" numberOfLines={bh > 40 ? 3 : 1} color={tc} style={{ fontSize: 10.5, lineHeight: 13 }}>{b.title}</Txt>
                    {roomy ? <Txt v="small" numberOfLines={1} color={tc} style={{ fontSize: 10, lineHeight: 12 }}>{b.time}</Txt> : null}
                  </Pressable>
                );
              }) : null}
              {g && g.iso === d.iso ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Add ${A_NEW[kind]} at ${fromKey(g.a)}, ${dLong(d.iso)}`} onPress={() => { setGhost(null); router.push(addHref(d.iso, kind, g)); }}
                  style={({ pressed }) => ({ position: 'absolute', top: ((g.a - h0 * 60) / 60) * HOUR + 1, left: 1, right: 1, height: ((g.b - g.a) / 60) * HOUR - 2, borderRadius: 6, borderWidth: 1.5, borderStyle: 'dashed',
                    borderColor: C.primary, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, opacity: pressed ? 0.75 : 1 })}>
                  <Txt v="med" numberOfLines={3} color={C.tintText} style={{ fontSize: 10.5, lineHeight: 13, textAlign: 'center' }}>{narrow ? `+\n${fromKey(g.a)}` : `+ ${fromKey(g.a)}`}</Txt>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}


