// The v7 time picker: a Set time dialog with a clock dial, quick times and number-only typing.
// Use TimePicker once per screen and open it with a TimePick. TimeField is the button that opens it.
import React, { useRef, useState } from 'react';
import { Modal, Pressable, Text, TextInput, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { F, useColors } from '../theme';
import { fmtT, pad, tkey } from '../logic/dates';
import { DUE_PRE, EN_PRE, preLabel, ST_PRE, durHint, tparts, tpGuess, tpOut, tpRead, tpTypedAP, type AP } from '../logic/time';
import { Icon } from './icons';
import { Txt, toast } from './kit';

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
  onDone: (v: string) => void;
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
const xy = (i: number) => { const a = (i * Math.PI) / 6; return [Math.round((CC + R * Math.sin(a)) * 10) / 10, Math.round((CC - R * Math.cos(a)) * 10) / 10]; };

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
  const minRef = useRef<{ focus?: () => void } | null>(null);

  const pr = pick.presets;
  const pre = Array.isArray(pr) ? pr : pr === 'due' ? DUE_PRE : pr === 'end' || (!pr && pick.pair !== undefined) ? EN_PRE : ST_PRE;
  const list = pick.clearable ? ['none', ...pre.slice(0, 7)] : pre;
  const cur = h != null ? tkey(tpOut(h, m || 0, ap || 'AM')) : null;
  const cardW = Math.min(354, win.width - 36), chipW = (cardW - 40 - 18) / 4;

  const setHour = (v: number) => { setErr(''); setH(v); const mm = m == null ? 0 : m; if (m == null) setM(0); if (ap == null) setAp(tpGuess(v, mm, pick.pair)); setMode('m'); };
  const setMin = (v: number) => { setErr(''); setM(v); };
  const tapDial = (e: { nativeEvent: { locationX?: number; locationY?: number; offsetX?: number; offsetY?: number } }) => {
    const n = e.nativeEvent, x = (n.locationX ?? n.offsetX ?? CC) - CC, y = (n.locationY ?? n.offsetY ?? CC) - CC;
    if (Math.hypot(x, y) < 28) return;
    let a = (Math.atan2(x, -y) * 180) / Math.PI; if (a < 0) a += 360;
    const i = Math.round(a / 30) % 12;
    if (mode === 'h') setHour(i || 12); else setMin(i * 5);
  };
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
      if (r.err) { setErr(r.err); toast(r.err); return; }
      if ('m' in r) { hh = r.h; mm = r.m; aa = r.ap; } else hh = null;
    }
    if (hh == null) {
      if (pick.clearable) { pick.onDone(''); onClose(); return; }
      toast(kb ? 'Type an hour' : 'Pick an hour first');
      return;
    }
    pick.onDone(tpOut(hh, mm || 0, aa || tpGuess(hh, mm || 0, pick.pair)));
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

  const isH = mode === 'h';
  const sel = isH ? (h != null ? h % 12 : null) : m != null ? m / 5 : null;
  const frac = !isH && m != null && m % 5 !== 0;
  let hand = '';
  if (sel != null) {
    const [ex, ey] = xy(sel);
    hand = `<svg viewBox="0 0 240 240"><line x1="120" y1="120" x2="${ex}" y2="${ey}" stroke="${C.primary}" stroke-width="2"/><circle cx="120" cy="120" r="4" fill="${C.primary}"/>${frac ? `<circle cx="${ex}" cy="${ey}" r="20" fill="${C.primary}"/><circle cx="${ex}" cy="${ey}" r="3" fill="${C.onPrimary}"/>` : ''}</svg>`;
  }

  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(20,20,20,0.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 }}>
      <Pressable accessibilityLabel="Cancel" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} onPress={onClose} />
      <View accessibilityViewIsModal accessibilityLabel={pick.title} style={{ width: cardW, backgroundColor: C.sheet, borderRadius: 28, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 14, shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 25, shadowOffset: { width: 0, height: 18 }, elevation: 12 }}>
        <Txt v="title" style={{ marginBottom: pick.sub ? 6 : 16 }}>{pick.title}</Txt>
        {pick.sub ? <Txt v="kicker" style={{ marginBottom: 12 }}>{pick.sub}</Txt> : null}
        {kb ? <>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 6, marginBottom: 16 }}>
            {input('Hour', th, typeH)}<View style={{ marginTop: 10 }}>{colon}</View>{input('Minute', tm, typeM, minRef, true)}{apBtns}
          </View>
          <Text accessibilityLiveRegion="polite" style={{ minHeight: 18, marginTop: -6, marginBottom: 12, textAlign: 'center', fontFamily: F.med, fontSize: 13, color: C.text }}>{err}</Text>
        </> : <>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Hour" accessibilityState={{ selected: isH }} onPress={() => setMode('h')} style={box(isH)}><Text style={digits(isH)}>{h != null ? pad(h) : '--'}</Text></Pressable>
            {colon}
            <Pressable accessibilityRole="button" accessibilityLabel="Minutes" accessibilityState={{ selected: !isH }} onPress={() => setMode('m')} style={box(!isH)}><Text style={digits(!isH)}>{m != null ? pad(m) : '--'}</Text></Pressable>
            {apBtns}
          </View>
          <Pressable accessibilityLabel={isH ? 'Pick the hour' : 'Pick the minutes'} onPress={tapDial} style={{ width: 240, height: 240, borderRadius: 120, backgroundColor: C.seg, alignSelf: 'center', marginBottom: 16 }}>
            {hand ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}><SvgXml xml={hand} width={240} height={240} /></View> : null}
            {Array.from({ length: 12 }, (_, i) => {
              const [x, y] = xy(i), v = isH ? i || 12 : i * 5, on = isH ? h === v : m === v;
              return (
                <Pressable key={i} accessibilityRole="button" accessibilityLabel={isH ? `${v} o'clock` : `${v} minutes`} accessibilityState={{ selected: on }} onPress={() => (isH ? setHour(v) : setMin(v))}
                  style={{ position: 'absolute', left: x - 20, top: y - 20, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : 'transparent' }}>
                  <Text style={{ fontFamily: F.med, fontSize: 15, color: on ? C.onPrimary : C.text }}>{isH ? v : pad(v)}</Text>
                </Pressable>
              );
            })}
          </Pressable>
        </>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {list.map((x) => {
            const on = x === 'none' ? h == null && !(kb && th) : !kb && cur != null && cur === tkey(x);
            return (
              <Pressable key={x} accessibilityRole="button" accessibilityLabel={x === 'none' ? 'No time' : x} accessibilityState={{ selected: on }} onPress={() => (x === 'none' ? none() : preset(x))}
                style={{ width: chipW, minHeight: 36, borderRadius: 100, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: F.med, fontSize: 13, color: on ? C.onPrimary : C.text }}>{x === 'none' ? 'No time' : preLabel(x)}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={kb ? 'Use the clock' : 'Type the time'} onPress={toggleKb} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: -8 }}>
            <Icon name={kb ? 'clock' : 'kbd'} size={22} color={C.muted} />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" onPress={onClose} style={{ height: 44, paddingHorizontal: 14, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.med, fontSize: 14, color: C.text }}>Cancel</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={done} style={({ pressed }) => ({ height: 44, paddingHorizontal: 24, borderRadius: 100, backgroundColor: C.primary, justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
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
      <Txt v="kicker" style={{ marginBottom: 7 }}>{label}{opt ? <Txt v="small"> · Optional</Txt> : null}</Txt>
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
  return <Txt v="small" color={d.warn ? C.text : undefined} style={[{ marginTop: -6, marginBottom: 12, marginHorizontal: 4 }, d.warn ? { fontFamily: F.med } : null]}>{d.text}</Txt>;
}
