// The v7 time picker: a Set time dialog with a clock dial, quick times and number-only typing.
// Use TimePicker once per screen and open it with a TimePick. TimeField is the button that opens it.
// Every time in the app is picked here, kit's TimeSheet too, so this file doesn't import kit.
import React, { useRef, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View, useWindowDimensions, type GestureResponderEvent, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { F, fitLine, useColors, type Colors } from '../theme';
import { fmtT, pad, tkey } from '../logic/dates';
import { dialPick, DUE_PRE, EN_PRE, preLabel, soonT, ST_PRE, durHint, tparts, tpGuess, tpOut, tpRead, tpTypedAP, type AP } from '../logic/time';
import { Icon } from './icons';

export interface TimePick {
  title: string;
  /** small line under the title, like the workplace name */
  sub?: string;
  value: string;
  /** for an end time: the start, so AM or PM is guessed to fit after it */
  pair?: string;
  /** quick times. Defaults to start times, or end times when pair is set. */
  presets?: string[] | 'start' | 'end' | 'due';
  /** adds a No time chip, and Done with no hour clears the time */
  clearable?: boolean;
  /** the words on that chip. Defaults to "No time". */
  noneLabel?: string;
  /** adds an "In 5 min" quick time, worked out when you tap it */
  soon?: boolean;
  /** a choice above the clock, like On the day or The day before. The first is picked to start with. */
  opts?: [string, string][];
  onDone: (v: string, opt?: string) => void;
}

/** The Set time dialog. Renders nothing until pick is set. */
export function TimePicker({ pick, onClose }: { pick: TimePick | null; onClose: () => void }) {
  return (
    <Modal visible={!!pick} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {pick ? <Dialog pick={pick} onClose={onClose} /> : null}
    </Modal>
  );
}

const R = 94, CC = 120;
/** Where number i (0 to 12, fractions too) sits on the dial */
const xy = (i: number) => { const a = (i * Math.PI) / 6; return [Math.round((CC + R * Math.sin(a)) * 10) / 10, Math.round((CC - R * Math.cos(a)) * 10) / 10]; };
// This file uses Text directly, so line heights go through fitLine() the same way Txt's do
const small = (C: Colors): TextStyle => fitLine({ fontFamily: F.body, fontSize: 12.5, lineHeight: 17, color: C.muted });
const kicker = (C: Colors): TextStyle => fitLine({ fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted });

function Dialog({ pick, onClose }: { pick: TimePick; onClose: () => void }) {
  const C = useColors(), win = useWindowDimensions();
  const p0 = tparts(pick.value);
  const [h, setH] = useState<number | null>(p0.h);
  const [m, setM] = useState<number | null>(p0.m);
  const [ap, setAp] = useState<AP | null>(p0.ap);
  const [mode, setMode] = useState<'h' | 'm'>('h');
  const [kb, setKb] = useState(false);
  const [th, setTh] = useState('');
  const [tm, setTm] = useState('');
  const [err, setErr] = useState('');
  const [opt, setOpt] = useState(pick.opts?.[0]?.[0]);
  const minRef = useRef<{ focus?: () => void } | null>(null);
  const touch = useRef({ x: 0, y: 0, moved: false });

  const pr = pick.presets;
  const pre = Array.isArray(pr) ? pr : pr === 'due' ? DUE_PRE : pr === 'end' || (!pr && pick.pair !== undefined) ? EN_PRE : ST_PRE;
  const soon = pick.soon && (!pick.opts || opt === pick.opts[0][0]) ? soonT(new Date()) : null;
  const head = [...(pick.clearable ? ['none'] : []), ...(soon ? ['soon'] : [])];
  const list = [...head, ...pre.slice(0, 8 - head.length)];
  const cur = h != null ? tkey(tpOut(h, m || 0, ap || 'AM')) : null;
  const cardW = Math.min(354, win.width - 36), chipW = (cardW - 40 - 18) / 4;

  const setHour = (v: number, next = true) => { setErr(''); setH(v); const mm = m == null ? 0 : m; if (m == null) setM(0); if (ap == null) setAp(tpGuess(v, mm, pick.pair)); if (next) setMode('m'); };
  const setMin = (v: number) => { setErr(h == null ? 'Pick an hour too' : ''); setM(v); };
  // The dial follows your finger: a tap on a number gives 5 minute steps, a drag gives any minute
  const dialAt = (e: GestureResponderEvent, exact: boolean) => {
    const v = dialPick(e.nativeEvent.locationX - CC, e.nativeEvent.locationY - CC, mode, exact, R);
    if (v == null) return;
    if (mode === 'h') setHour(v, false); else setMin(v);
  };
  const grant = (e: GestureResponderEvent) => { touch.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, moved: false }; dialAt(e, false); };
  const move = (e: GestureResponderEvent) => {
    const t = touch.current;
    if (!t.moved && Math.hypot(e.nativeEvent.pageX - t.x, e.nativeEvent.pageY - t.y) < 6) return;
    t.moved = true; dialAt(e, true);
  };
  const release = () => { if (mode === 'h' && h != null) setMode('m'); };
  // Screen readers: swipe up or down on the dial to change it
  const step = (d: number) => { if (mode === 'h') setHour((((h ?? 12) % 12) + d + 12) % 12 || 12, false); else setMin(((m ?? 0) + d * 5 + 60) % 60); };
  const preset = (v: string) => { const q = tparts(v); setH(q.h); setM(q.m); setAp(q.ap); setErr(''); if (kb) { setTh(String(q.h)); setTm(pad(q.m || 0)); } };
  const none = () => { setH(null); setM(null); setAp(null); setTh(''); setTm(''); setErr(''); };
  const toggleKb = () => {
    setErr('');
    if (!kb) { setKb(true); setTh(h != null ? String(h) : ''); setTm(m != null ? pad(m) : ''); return; }
    const r = tpRead(th, tm, ap, pick.pair);
    if (r.err) { setErr(r.err); return; }
    if ('m' in r) { setH(r.h); setM(r.m); setAp(r.ap); }
    setKb(false);
  };
  const typeH = (t: string) => {
    const v = t.replace(/\D/g, '').slice(0, 2);
    setTh(v);
    const a = tpTypedAP(v); if (a) setAp(a);
    setErr(v ? tpRead(v, tm, a || ap, pick.pair).err || '' : '');
    if (v.length === 2 || +v >= 3) minRef.current?.focus?.();
  };
  const typeM = (t: string) => { const v = t.replace(/\D/g, '').slice(0, 2); setTm(v); setErr(th || v ? tpRead(th, v, ap, pick.pair).err || '' : ''); };
  const done = () => {
    let hh = h, mm = m, aa = ap;
    if (kb) {
      const r = tpRead(th, tm, ap, pick.pair);
      if (r.err) { setErr(r.err); return; }
      if ('m' in r) { hh = r.h; mm = r.m; aa = r.ap; } else hh = null;
    }
    if (hh == null) {
      if (pick.clearable) { pick.onDone('', opt); onClose(); return; }
      setErr(kb ? 'Type an hour' : 'Pick an hour first');
      return;
    }
    pick.onDone(tpOut(hh, mm || 0, aa || tpGuess(hh, mm || 0, pick.pair)), opt);
    onClose();
  };

  const apBtns = (
    <View accessibilityLabel="AM or PM" style={{ gap: 6, marginLeft: 8 }}>
      {(['AM', 'PM'] as AP[]).map((a) => (
        <Pressable key={a} accessibilityRole="button" accessibilityState={{ selected: ap === a }} onPress={() => { setAp(a); setErr(''); }}
          style={{ width: 54, height: 34, borderRadius: 10, borderWidth: 1, borderColor: ap === a ? C.primary : C.border, backgroundColor: ap === a ? C.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.med, fontSize: 13.5, color: ap === a ? C.onPrimary : C.text }}>{a}</Text>
        </Pressable>
      ))}
    </View>
  );
  const box = (on: boolean): ViewStyle => ({ width: 92, height: 74, borderRadius: 16, backgroundColor: on ? C.primary : C.seg, alignItems: 'center', justifyContent: 'center' });
  const digits = (on: boolean) => ({ fontFamily: F.med, fontSize: 44, color: on ? C.onPrimary : C.text, fontVariant: ['tabular-nums' as const] });
  const colon = <Text style={{ fontFamily: F.med, fontSize: 38, color: C.text, width: 14, textAlign: 'center' }}>:</Text>;
  const input = (lab: string, v: string, on: (t: string) => void, ref?: { current: { focus?: () => void } | null }, last?: boolean) => (
    <View style={{ width: 92, alignItems: 'center' }}>
      <TextInput ref={ref as never} value={v} onChangeText={on} keyboardType="number-pad" maxLength={2} placeholder="--" placeholderTextColor={C.muted} accessibilityLabel={lab}
        autoFocus={!ref} selectTextOnFocus returnKeyType={last ? 'done' : 'next'} onSubmitEditing={last ? done : () => minRef.current?.focus?.()}
        style={{ width: 92, height: 66, borderTopLeftRadius: 14, borderTopRightRadius: 14, borderBottomWidth: 2, borderBottomColor: C.muted, backgroundColor: C.seg, fontFamily: F.med, fontSize: 40, textAlign: 'center', color: C.text }} />
      <Text style={{ fontFamily: F.med, fontSize: 12, color: C.muted, marginTop: 6 }}>{lab}</Text>
    </View>
  );
  const note = (t: string) => <Text accessibilityLiveRegion="polite" style={{ minHeight: 18, marginBottom: 12, textAlign: 'center', fontFamily: err ? F.med : F.body, fontSize: 13, color: err ? C.text : C.muted }}>{t}</Text>;

  const isH = mode === 'h';
  const sel = isH ? (h != null ? h % 12 : null) : m != null ? m / 5 : null;
  const frac = !isH && m != null && m % 5 !== 0;
  let hand = '';
  if (sel != null) {
    const [ex, ey] = xy(sel);
    hand = `<svg viewBox="0 0 240 240"><line x1="120" y1="120" x2="${ex}" y2="${ey}" stroke="${C.primary}" stroke-width="2"/><circle cx="120" cy="120" r="4" fill="${C.primary}"/>${frac ? `<circle cx="${ex}" cy="${ey}" r="20" fill="${C.primary}"/><circle cx="${ex}" cy="${ey}" r="3" fill="${C.onPrimary}"/>` : ''}</svg>`;
  }

  const dialVal = isH ? (h != null ? `${h} o'clock` : 'No hour yet') : m != null ? `${m} minutes` : 'No minutes yet';

  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(20,20,20,0.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 }}>
      <Pressable accessibilityLabel="Cancel" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} onPress={onClose} />
      <View accessibilityViewIsModal accessibilityLabel={pick.title} style={{ width: cardW, backgroundColor: C.sheet, borderRadius: 28, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 14, shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 25, shadowOffset: { width: 0, height: 18 }, elevation: 12 }}>
        <Text accessibilityRole="header" style={fitLine({ fontFamily: F.med, fontSize: 21, lineHeight: 25, letterSpacing: -0.21, color: C.text, marginBottom: pick.sub ? 6 : 16 })}>{pick.title}</Text>
        {pick.sub ? <Text style={[kicker(C), { marginBottom: 12 }]}>{pick.sub}</Text> : null}
        {pick.opts ? (
          <View style={{ flexDirection: 'row', backgroundColor: C.seg, borderRadius: 100, padding: 4, marginBottom: 14 }}>
            {pick.opts.map(([k, l]) => (
              <Pressable key={k} accessibilityRole="button" accessibilityLabel={l} accessibilityState={{ selected: opt === k }} onPress={() => setOpt(k)}
                style={{ flex: 1, minHeight: 36, borderRadius: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: opt === k ? C.segOn : 'transparent' }}>
                <Text style={{ fontFamily: F.med, fontSize: 13.5, color: opt === k ? C.text : C.segText }}>{l}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {kb ? <>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 6, marginBottom: 10 }}>
            {input('Hour', th, typeH)}<View style={{ marginTop: 10 }}>{colon}</View>{input('Minute', tm, typeM, minRef, true)}{apBtns}
          </View>
          {note(err || 'Type the hour and any minute.')}
        </> : <>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Hour" accessibilityState={{ selected: isH }} onPress={() => setMode('h')} style={box(isH)}><Text style={digits(isH)}>{h != null ? pad(h) : '--'}</Text></Pressable>
            {colon}
            <Pressable accessibilityRole="button" accessibilityLabel="Minutes" accessibilityState={{ selected: !isH }} onPress={() => setMode('m')} style={box(!isH)}><Text style={digits(!isH)}>{m != null ? pad(m) : '--'}</Text></Pressable>
            {apBtns}
          </View>
          <View accessible accessibilityRole="adjustable" accessibilityLabel={isH ? 'Hour' : 'Minutes'} accessibilityValue={{ text: dialVal }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
            onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
            onResponderGrant={grant} onResponderMove={move} onResponderRelease={release}
            style={{ width: 240, height: 240, borderRadius: 120, backgroundColor: C.seg, alignSelf: 'center', marginBottom: 8 }}>
            {hand ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}><SvgXml xml={hand} width={240} height={240} /></View> : null}
            {Array.from({ length: 12 }, (_, i) => {
              const [x, y] = xy(i), v = isH ? i || 12 : i * 5, on = isH ? h === v : m === v;
              return (
                <View key={i} pointerEvents="none" style={{ position: 'absolute', left: x - 20, top: y - 20, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : 'transparent' }}>
                  <Text style={{ fontFamily: F.med, fontSize: 15, color: on ? C.onPrimary : C.text }}>{isH ? v : pad(v)}</Text>
                </View>
              );
            })}
          </View>
          {note(err || (isH ? 'Tap or drag to pick the hour.' : 'Tap a number for 5 minute steps. Drag for any minute.'))}
        </>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {list.map((x) => {
            const v = x === 'soon' ? soon || x : x, lab = x === 'none' ? pick.noneLabel || 'No time' : x === 'soon' ? 'In 5 min' : preLabel(x);
            const on = x === 'none' ? h == null && !(kb && th) : !kb && cur != null && cur === tkey(v);
            return (
              <Pressable key={x} accessibilityRole="button" accessibilityLabel={x === 'soon' ? `In 5 minutes, ${v}` : x === 'none' ? lab : x} accessibilityState={{ selected: on }} onPress={() => (x === 'none' ? none() : preset(x === 'soon' ? soonT(new Date()) || v : x))}
                style={{ width: chipW, minHeight: 36, borderRadius: 100, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: F.med, fontSize: 13, color: on ? C.onPrimary : C.text }}>{lab}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={kb ? 'Use the clock' : 'Type the time'} onPress={toggleKb} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            <Icon name={kb ? 'clock' : 'kbd'} size={22} color={C.muted} />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={onClose} style={{ height: 44, paddingHorizontal: 14, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.med, fontSize: 14, color: C.text }}>Cancel</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={done} style={({ pressed }) => ({ height: 44, paddingHorizontal: 24, borderRadius: 100, backgroundColor: C.primary, justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
            <Text style={{ fontFamily: F.med, fontSize: 14, color: C.onPrimary }}>Done</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** A labelled button that shows a time and opens the picker. */
export function TimeField({ label, value, onPress, placeholder = 'Pick a time', opt, style }: { label: string; value: string; onPress: () => void; placeholder?: string; opt?: boolean; style?: StyleProp<ViewStyle> }) {
  const C = useColors();
  return (
    <View style={[{ flex: 1, marginBottom: 14 }, style]}>
      <Text style={[kicker(C), { marginBottom: 7 }]}>{label}{opt ? <Text style={small(C)}> · Optional</Text> : null}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? fmtT(value) : 'not set'}`} onPress={onPress}
        style={({ pressed }) => ({ height: 48, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingLeft: 14, paddingRight: 12, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: pressed ? 0.8 : 1 })}>
        <Text style={{ fontFamily: F.body, fontSize: 15, color: value ? C.text : C.muted }}>{value ? fmtT(value) : placeholder}</Text>
        <Icon name="clock" size={18} color={C.muted} />
      </Pressable>
    </View>
  );
}

/** "4h 30m each shift" under a start and end time. Nothing until both are set. */
export function TimeHint({ a, b, noun }: { a: string; b: string; noun?: string }) {
  const C = useColors(), d = durHint(a, b, noun);
  if (!d) return null;
  return <Text style={[small(C), { marginTop: -6, marginBottom: 12, marginHorizontal: 4 }, d.warn ? { fontFamily: F.med, color: C.text } : null]}>{d.text}</Text>;
}
