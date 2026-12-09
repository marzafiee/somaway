// Building blocks used on every screen.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { F, useColors, type Colors } from '../theme';
import { Icon } from './icons';

/* ---------- text ---------- */
type TV = 'h1' | 'h2' | 'title' | 'body' | 'med' | 'small' | 'kicker' | 'lead' | 'big';
export function Txt({ v = 'body', style, children, color, numberOfLines, onPress }: { v?: TV; style?: StyleProp<TextStyle>; children?: React.ReactNode; color?: string; numberOfLines?: number; onPress?: () => void }) {
  const C = useColors();
  const base: TextStyle = {
    h1: { fontFamily: F.serif, fontSize: 34, lineHeight: 38, letterSpacing: -1.2, color: C.text },
    h2: { fontFamily: F.serif, fontSize: 26, lineHeight: 30, letterSpacing: -0.8, color: C.text },
    big: { fontFamily: F.serif, fontSize: 44, lineHeight: 48, letterSpacing: -1.6, color: C.text },
    title: { fontFamily: F.serif, fontSize: 21, lineHeight: 25, letterSpacing: -0.6, color: C.text },
    body: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.text },
    med: { fontFamily: F.med, fontSize: 15, lineHeight: 20, color: C.text },
    small: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
    kicker: { fontFamily: F.med, fontSize: 13.5, lineHeight: 18, color: C.muted },
    lead: { fontFamily: F.body, fontSize: 14.5, lineHeight: 21, color: C.muted },
  }[v];
  return <Text onPress={onPress} numberOfLines={numberOfLines} style={[base, color ? { color } : null, style]}>{children}</Text>;
}

/* ---------- screen ---------- */
export function Screen({ children, footer, scroll = true, pad = true, below }: { children: React.ReactNode; footer?: React.ReactNode; scroll?: boolean; pad?: boolean; below?: React.ReactNode }) {
  const C = useColors(), ins = useSafeAreaInsets();
  const body = <View style={{ paddingHorizontal: pad ? 20 : 0, paddingBottom: footer || below ? 24 : ins.bottom + 28 }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={C.grad as unknown as [string, string, ...string[]]} locations={C.gradStops as unknown as [number, number, ...number[]]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 330 }} />
      <KeyboardAvoidingView style={{ flex: 1, paddingTop: ins.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>{body}</ScrollView> : <View style={{ flex: 1 }}>{body}</View>}
        {footer ? <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: ins.bottom + 14, backgroundColor: C.bg }}>{footer}</View> : null}
      </KeyboardAvoidingView>
      {below}
    </View>
  );
}

export function Header({ title, onBack, right, back = true }: { title?: string; onBack?: () => void; right?: React.ReactNode; back?: boolean }) {
  const goBack = onBack || (() => (router.canGoBack() ? router.back() : router.replace('/home')));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, marginHorizontal: -6 }}>
      <View style={{ width: 48 }}>{back ? <Round icon="chevL" onPress={goBack} label="Back" /> : null}</View>
      <Txt v="med" style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{title || ''}</Txt>
      <View style={{ width: 48, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}
export function Round({ icon, onPress, label, size = 42, bg }: { icon: string; onPress: () => void; label: string; size?: number; bg?: string }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg || C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={20} color={C.text} />
    </Pressable>
  );
}

/* ---------- buttons ---------- */
type BK = 'primary' | 'light' | 'ghost' | 'danger';
export function Btn({ label, onPress, kind = 'primary', icon, disabled, small, style, arrow }: { label: string; onPress: () => void; kind?: BK; icon?: string; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; arrow?: boolean }) {
  const C = useColors();
  const bg = disabled ? C.primaryOff : kind === 'primary' ? C.primary : kind === 'light' ? C.tint : kind === 'danger' ? 'transparent' : 'transparent';
  const fg = disabled ? (C.dark ? C.muted : '#FFFFFF') : kind === 'primary' ? C.onPrimary : kind === 'danger' ? C.danger : kind === 'light' ? C.tintText : C.text;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: small ? 'center' : arrow ? 'space-between' : 'center', alignSelf: small ? 'flex-start' : 'stretch',
        minHeight: small ? 38 : 54, paddingHorizontal: small ? 15 : 22, borderRadius: 100, backgroundColor: bg, gap: 8, opacity: pressed ? 0.82 : 1,
        borderWidth: kind === 'ghost' ? 1 : 0, borderColor: C.border }, style]}>
      {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={{ fontFamily: F.med, fontSize: small ? 13.5 : 15.5, color: fg }}>{label}</Text>
      {arrow ? <Icon name="arrow" size={small ? 15 : 18} color={fg} /> : null}
    </Pressable>
  );
}

/* ---------- surfaces ---------- */
export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const C = useColors();
  const st: ViewStyle = { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 20, padding: 16 };
  if (onPress) return <Pressable onPress={onPress} style={({ pressed }) => [st, { opacity: pressed ? 0.85 : 1 }, style]}>{children}</Pressable>;
  return <View style={[st, style]}>{children}</View>;
}
export function TCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const C = useColors();
  return (
    <LinearGradient colors={C.tcard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 20, padding: 18, borderWidth: 1, borderColor: C.dark ? 'rgba(255,255,255,0.06)' : 'rgba(22,37,64,0.06)' }, style]}>
      {children}
    </LinearGradient>
  );
}
export function Sq({ icon, bg, color, size = 40, children }: { icon?: string; bg?: string; color?: string; size?: number; children?: React.ReactNode }) {
  const C = useColors();
  return <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: bg || C.tint, alignItems: 'center', justifyContent: 'center' }}>{children || (icon ? <Icon name={icon} size={size * 0.5} color={color || C.tintText} /> : null)}</View>;
}
export function Row({ icon, sq, title, sub, onPress, right, chev = true, style, badge }: { icon?: string; sq?: React.ReactNode; title: string; sub?: string; onPress?: () => void; right?: React.ReactNode; chev?: boolean; style?: StyleProp<ViewStyle>; badge?: string | number }) {
  const C = useColors();
  const inner = (
    <>
      {sq || (icon ? <Sq icon={icon} /> : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="med">{title}</Txt>
        {sub ? <Txt v="small">{sub}</Txt> : null}
      </View>
      {badge != null ? <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Txt v="small" color={C.tintText}>{String(badge)}</Txt></View> : null}
      {right}
      {onPress && chev ? <Icon name="chevR" size={16} color={C.muted} /> : null}
    </>
  );
  const st: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9 };
  if (!onPress) return <View style={[st, style]}>{inner}</View>;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [st, { opacity: pressed ? 0.8 : 1 }, style]}>{inner}</Pressable>;
}
export function Sec({ title, children, style, opt, right }: { title?: string; children: React.ReactNode; style?: StyleProp<ViewStyle>; opt?: boolean; right?: React.ReactNode }) {
  return (
    <View style={[{ marginTop: 22 }, style]}>
      {title ? <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}><Txt v="kicker" style={{ flex: 1 }}>{title}{opt ? <Txt v="small"> · Optional</Txt> : null}</Txt>{right}</View> : null}
      {children}
    </View>
  );
}

/* ---------- inputs ---------- */
export function Chip({ label, on, onPress, small, icon, disabled }: { label: string; on?: boolean; onPress?: () => void; small?: boolean; icon?: string; disabled?: boolean }) {
  const C = useColors();
  const fg = on ? C.onPrimary : disabled ? C.muted : C.text;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled }} disabled={disabled || !onPress} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: small ? 34 : 40, paddingHorizontal: small ? 12 : 15, borderRadius: 100, borderWidth: 1,
        borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, marginRight: 7, marginBottom: 8, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 })}>
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <Text style={{ fontFamily: F.med, fontSize: small ? 13 : 14, color: fg }}>{label}</Text>
    </Pressable>
  );
}
export function Chips({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) { return <View style={[{ flexDirection: 'row', flexWrap: 'wrap' }, style]}>{children}</View>; }
export function Seg<T extends string>({ options, value, onChange, style }: { options: [T, string][]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle> }) {
  const C = useColors();
  return (
    <View style={[{ flexDirection: 'row', backgroundColor: C.seg, borderRadius: 100, padding: 4 }, style]}>
      {options.map(([k, l]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)}
          style={{ flex: 1, minHeight: 38, borderRadius: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: value === k ? C.segOn : 'transparent' }}>
          <Text style={{ fontFamily: F.med, fontSize: 14, color: value === k ? C.text : C.muted }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label?: string }) {
  const C = useColors();
  return <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ false: C.border, true: C.primary }} thumbColor="#FFFFFF" ios_backgroundColor={C.border} />;
}
export function Field({ label, value, onChange, placeholder, opt, keyboard, multiline, prefix, autoFocus, maxLength }: { label?: string; value: string; onChange: (t: string) => void; placeholder?: string; opt?: boolean; keyboard?: 'default' | 'phone-pad' | 'email-address'; multiline?: boolean; prefix?: string; autoFocus?: boolean; maxLength?: number }) {
  const C = useColors();
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Txt v="kicker" style={{ marginBottom: 7 }}>{label}{opt ? <Txt v="small"> · Optional</Txt> : null}</Txt> : null}
      <View style={{ flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, minHeight: multiline ? 84 : 50 }}>
        {prefix ? <Txt v="body" color={C.muted} style={{ marginRight: 2 }}>{prefix}</Txt> : null}
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} keyboardType={keyboard || 'default'} multiline={multiline} autoFocus={autoFocus} maxLength={maxLength}
          style={{ flex: 1, fontFamily: F.body, fontSize: 15.5, color: C.text, paddingVertical: multiline ? 12 : 0, minHeight: multiline ? 84 : 48, textAlignVertical: multiline ? 'top' : 'center' }} />
      </View>
    </View>
  );
}
/** A row that opens a picker, like "Starts · 12:00 PM" */
export function PickRow({ label, value, onPress, placeholder }: { label: string; value?: string; onPress: () => void; placeholder?: string }) {
  const C = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 9, opacity: pressed ? 0.8 : 1 })}>
      <Txt v="small">{label}</Txt>
      <Txt v="med" color={value ? C.text : C.muted}>{value || placeholder || 'Pick'}</Txt>
    </Pressable>
  );
}

/* ---------- sheets ---------- */
export function Sheet({ visible, onClose, title, children, sub }: { visible: boolean; onClose: () => void; title?: string; sub?: string; children: React.ReactNode }) {
  const C = useColors(), ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: C.scrim }} onPress={onClose} />
        <View style={{ backgroundColor: C.sheet, borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '88%', paddingBottom: ins.bottom + 12 }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}><View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border }} /></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12 }}>
            {title ? <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
              <View style={{ flex: 1 }}><Txt v="h2">{title}</Txt>{sub ? <Txt v="lead" style={{ marginTop: 6 }}>{sub}</Txt> : null}</View>
              <Round icon="x" label="Close" onPress={onClose} size={36} />
            </View> : null}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
/** Ask for a short piece of text (Android has no Alert.prompt) */
export function AskText({ visible, title, placeholder, initial = '', onDone, onClose, btn = 'Add' }: { visible: boolean; title: string; placeholder?: string; initial?: string; onDone: (t: string) => void; onClose: () => void; btn?: string }) {
  const [t, setT] = useState(initial);
  useEffect(() => { if (visible) setT(initial); }, [visible, initial]);
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <Field value={t} onChange={setT} placeholder={placeholder} autoFocus maxLength={60} />
      <Btn label={btn} disabled={!t.trim()} onPress={() => { onDone(t.trim()); onClose(); }} />
    </Sheet>
  );
}

/* ---------- time picker ---------- */
const HRS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], MINS = ['00', '15', '30', '45'];
function parts(t?: string) { const m = String(t || '').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i); return m ? { h: +m[1], m: m[2], ap: m[3].toUpperCase() as 'AM' | 'PM' } : { h: 9, m: '00', ap: 'AM' as const }; }
export function TimeSheet({ visible, title, value, onDone, onClose, presets, allowNone, noneLabel = 'No set time' }: { visible: boolean; title: string; value?: string; onDone: (t: string) => void; onClose: () => void; presets?: string[]; allowNone?: boolean; noneLabel?: string }) {
  const C = useColors();
  const [p, setP] = useState(parts(value));
  useEffect(() => { if (visible) { const x = parts(value); setP({ ...x, m: MINS.includes(x.m) ? x.m : x.m }); } }, [visible, value]);
  const cur = `${p.h}:${p.m} ${p.ap}`;
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <Txt v="big" style={{ textAlign: 'center', marginBottom: 14 }}>{cur}</Txt>
      {presets && presets.length ? <><Txt v="kicker" style={{ marginBottom: 8 }}>Quick times</Txt><Chips>{presets.map((x) => <Chip key={x} small label={x} on={x === cur} onPress={() => setP(parts(x))} />)}</Chips></> : null}
      <Txt v="kicker" style={{ marginVertical: 8 }}>Hour</Txt>
      <Chips>{HRS.map((h) => <Chip key={h} small label={String(h)} on={p.h === h} onPress={() => setP({ ...p, h })} />)}</Chips>
      <Txt v="kicker" style={{ marginVertical: 8 }}>Minutes</Txt>
      <Chips>{(MINS.includes(p.m) ? MINS : [...MINS, p.m]).map((m) => <Chip key={m} small label={':' + m} on={p.m === m} onPress={() => setP({ ...p, m })} />)}</Chips>
      <Seg style={{ marginVertical: 12 }} options={[['AM', 'AM'], ['PM', 'PM']]} value={p.ap} onChange={(ap) => setP({ ...p, ap })} />
      <Btn label="Done" onPress={() => { onDone(cur); onClose(); }} />
      {allowNone ? <Btn kind="ghost" style={{ marginTop: 10 }} label={noneLabel} onPress={() => { onDone(''); onClose(); }} /> : null}
      <View style={{ height: 4, backgroundColor: C.sheet }} />
    </Sheet>
  );
}

/* ---------- toast ---------- */
let toastMsg = '', toastN = 0; const tSubs = new Set<() => void>(); let tTimer: ReturnType<typeof setTimeout> | null = null;
export function toast(m: string) { if ((globalThis as { __noToast?: boolean }).__noToast) return; toastMsg = m; toastN++; tSubs.forEach((f) => f()); if (tTimer) clearTimeout(tTimer); tTimer = setTimeout(() => { toastMsg = ''; toastN++; tSubs.forEach((f) => f()); }, 2800); }
export function ToastHost() {
  const C = useColors(), ins = useSafeAreaInsets();
  useSyncExternalStore((f) => { tSubs.add(f); return () => { tSubs.delete(f); }; }, () => toastN);
  if (!toastMsg) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: ins.bottom + 92, alignItems: 'center' }}>
      <View style={{ backgroundColor: C.dark ? '#F2F2F4' : '#132139', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, maxWidth: 420 }}>
        <Text style={{ fontFamily: F.med, fontSize: 14, color: C.dark ? '#132139' : '#FFFFFF', textAlign: 'center' }}>{toastMsg}</Text>
      </View>
    </View>
  );
}

export function Gap({ h = 12 }: { h?: number }) { return <View style={{ height: h }} />; }
export function Line() { const C = useColors(); return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.border, marginVertical: 12 }} />; }
export function Note({ icon = 'lock', children }: { icon?: string; children: React.ReactNode }) {
  const C = useColors();
  return <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 12 }}><Icon name={icon} size={16} color={C.muted} /><Txt v="small" style={{ flex: 1 }}>{children}</Txt></View>;
}
export type { Colors };

/** "Your own" chip that turns into a small text box */
export function OwnChip({ label = 'Your own', placeholder, onAdd }: { label?: string; placeholder?: string; onAdd: (t: string) => void }) {
  const C = useColors();
  const [open, setOpen] = useState(false), [t, setT] = useState('');
  if (!open) return <Chip label={label} icon="plus" onPress={() => setOpen(true)} />;
  const done = () => { if (t.trim()) onAdd(t.trim()); setT(''); setOpen(false); };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, width: '100%', marginBottom: 8 }}>
      <TextInput value={t} onChangeText={setT} autoFocus placeholder={placeholder || 'Type a word'} placeholderTextColor={C.muted} onSubmitEditing={done} returnKeyType="done" maxLength={40}
        style={{ flex: 1, minHeight: 42, borderRadius: 100, borderWidth: 1, borderColor: C.primary, paddingHorizontal: 15, fontFamily: F.body, fontSize: 14.5, color: C.text, backgroundColor: C.surface }} />
      <Btn small label="Add" onPress={done} />
      <Round icon="x" size={38} label="Cancel" onPress={() => { setT(''); setOpen(false); }} />
    </View>
  );
}
