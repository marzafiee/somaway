// Building blocks used on every screen.
import React, { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { F, fitLine, gradProps, minLine, scaled, UNDERLINE, useColors, type Colors, type Grad } from '../theme';
import { fitScale, sizeFor } from '../logic/fit';
import { clearOf, SEG, segFit, segScrollTo } from '../logic/seg';
import { Icon } from './icons';
import { TimePicker } from './time';

/* ---------- text ---------- */
// v7 type: Fraunces 500 only for big page titles (h1). Everything else is Rubik.
// Line heights fit each font's full height (see theme/type), and Txt raises any override that is too small.
// Big type shrinks a little on phones narrower than the screens were drawn at (sizeFor in logic/fit).
type TV = 'h1' | 'h2' | 'title' | 'sec' | 'body' | 'med' | 'small' | 'kicker' | 'lead' | 'big';
/** Text colours for whatever surface the text sits on (a coloured card, a hero, a sheet) */
export const Ink = createContext<{ text: string; muted: string; fill?: boolean } | null>(null);
/** The final style for a text variant: the colour of the surface it sits on, its size on this phone, and a line height that never clips the font. */
function useType(v: TV, color?: string, style?: StyleProp<TextStyle>): TextStyle {
  const C = useColors(), ink = useContext(Ink), { width } = useWindowDimensions();
  const text = ink ? ink.text : C.text, muted = ink ? ink.muted : C.muted;
  const base: TextStyle = {
    h1: { fontFamily: F.serif, fontSize: 36, lineHeight: 45, letterSpacing: -1.98, color: text },
    big: { fontFamily: F.med, fontSize: 35, lineHeight: 42, letterSpacing: -1.75, color: text },
    h2: { fontFamily: F.med, fontSize: 25, lineHeight: 30, letterSpacing: -0.6, color: text },
    title: { fontFamily: F.med, fontSize: 21, lineHeight: 25, letterSpacing: -0.21, color: text },
    sec: { fontFamily: F.med, fontSize: 17, lineHeight: 22, letterSpacing: -0.17, color: text },
    body: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: text },
    med: { fontFamily: F.med, fontSize: 15, lineHeight: 19, color: text },
    small: { fontFamily: F.body, fontSize: 12.5, lineHeight: 17, color: muted },
    kicker: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: muted },
    lead: { fontFamily: F.body, fontSize: 14, lineHeight: 21.7, color: muted },
  }[v];
  const t: TextStyle = { ...base, ...(color ? { color } : null), ...StyleSheet.flatten(style) };
  return fitLine(t.fontSize ? scaled(t, sizeFor(t.fontSize, width) / t.fontSize) : t);
}
/** fit: a line that almost fits shrinks to stay on one line (fitScale in logic/fit). For short labels, dates and numbers. */
export function Txt({ v = 'body', style, children, color, numberOfLines, onPress, fit }: { v?: TV; style?: StyleProp<TextStyle>; children?: React.ReactNode; color?: string; numberOfLines?: number; onPress?: () => void; fit?: boolean }) {
  const t = useType(v, color, style);
  if (fit) return <FitText t={t} lines={numberOfLines} onPress={onPress}>{children}</FitText>;
  return <Text onPress={onPress} numberOfLines={numberOfLines} style={t}>{children}</Text>;
}

/** The hidden copy that measures a fitted text at full size. Its box has no size, so it takes no room and can't scroll the page. */
const MEASURE: ViewStyle = { position: 'absolute', width: 0, height: 0, overflow: 'hidden' };
/** Wide enough that the copy never wraps */
const WIDE: ViewStyle = { flexDirection: 'row', width: 4000 };
/** Only what sets the size of one line, so the hidden copy ignores the box styles (width, flex, position) */
const typeOf = (t: TextStyle): TextStyle => ({ fontFamily: t.fontFamily, fontSize: t.fontSize, lineHeight: t.lineHeight, fontWeight: t.fontWeight, fontStyle: t.fontStyle, letterSpacing: t.letterSpacing, fontVariant: t.fontVariant, textTransform: t.textTransform });
/** The words in a text, so a fitted text measures again when they change */
const words = (c: React.ReactNode): string => (Array.isArray(c) ? c.map(words).join('') : typeof c === 'string' || typeof c === 'number' ? String(c) : '');
type FitProps = { t: TextStyle; lines?: number; onPress?: () => void; children?: React.ReactNode };
/** A line of text that shrinks to stay on one line when it almost fits. It measures again when its words or the screen width change. */
function FitText(p: FitProps) {
  const { width } = useWindowDimensions();
  return <Fitted key={`${width}:${words(p.children)}`} {...p} />;
}
type Size = { w: number; h: number };
const UNMEASURED: Size = { w: 0, h: 0 };
/**
 * Shows the text at full size first, then shrinks it if it has to. full: the hidden copy, one line at full size.
 * box: the text on screen. Its height comes from full size, so it tells if the line broke in two. Once shrunk, only its width can change.
 */
function Fitted({ t, lines, onPress, children }: FitProps) {
  const [full, setFull] = useState(UNMEASURED), [box, setBox] = useState(UNMEASURED);
  const k = fitScale(full.w, box.w, full.h > 0 && box.h > full.h * 1.5);
  const onBox = (w: number, h: number) => {
    if (k === 1) { if (w !== box.w || h !== box.h) setBox({ w, h }); }
    else if (w > box.w + 1 || w < full.w * k - 1) setBox({ w, h: box.h });
  };
  return (
    <>
      <Text onPress={onPress} numberOfLines={k < 1 ? 1 : lines} style={k < 1 ? fitLine(scaled(t, k)) : t} onLayout={(e) => onBox(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}>{children}</Text>
      <View aria-hidden pointerEvents="none" style={MEASURE}>
        <View style={WIDE}><Text style={typeOf(t)} onLayout={(e) => setFull({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>{children}</Text></View>
      </View>
    </>
  );
}
/**
 * Underlined text, used for every text link. React Native has no underline offset, so the line is a bottom border
 * with a small gap under the letters. Each word gets its own piece of line, so a link that wraps at large font sizes
 * stays underlined on every line. The padding above matches the space below, so the text sits where plain text would.
 */
export function Underlined({ children, v = 'med', size, color, line = true, align, style, onPress, label, role = 'button' }: {
  children: string; v?: TV; size?: number; color?: string;
  /** false hides the line but keeps its space, so switching it on and off does not move anything */
  line?: boolean; align?: 'flex-start' | 'center'; style?: StyleProp<ViewStyle>;
  /** with onPress it becomes a button (or a link); label is what a screen reader says, the text by default */
  onPress?: () => void; label?: string; role?: 'button' | 'link';
}) {
  const t = useType(v, color, size ? { fontSize: size } : undefined), { fontScale } = useWindowDimensions();
  const fs = t.fontSize ?? 15, words = children.split(' ').filter(Boolean);
  // a word space in Rubik is about a quarter of the font size; it scales with the system font size like the text
  const space = Math.round(fs * 0.25 * fontScale);
  const piece: ViewStyle = { paddingTop: UNDERLINE.gap + UNDERLINE.width, paddingBottom: UNDERLINE.gap, borderBottomWidth: UNDERLINE.width, borderBottomColor: line ? t.color : 'transparent' };
  const text = (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: align }, onPress ? null : style]}>
      {words.map((w, i) => (
        <View key={i} style={[piece, i < words.length - 1 ? { paddingRight: space } : null]}>
          <Text style={[t, { lineHeight: minLine(fs, t.fontFamily) }]}>{w}</Text>
        </View>
      ))}
    </View>
  );
  if (!onPress) return text;
  return <Pressable accessibilityRole={role} accessibilityLabel={label || children} onPress={onPress} hitSlop={8} style={[{ maxWidth: '100%' }, align ? { alignSelf: align } : null, style]}>{text}</Pressable>;
}

/** A box filled with a v7 gradient. Bold themes add a soft glow, drawn with an SVG radial gradient. */
export function GradBox({ g, style, children }: { g: Grad; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const glow = g.g;
  let xml = '';
  if (glow && box) {
    const cx = glow.x * box.w, cy = glow.y * box.h;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(box.w - cx, cy), Math.hypot(cx, box.h - cy), Math.hypot(box.w - cx, box.h - cy));
    xml = `<svg viewBox="0 0 ${box.w} ${box.h}"><defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${far * glow.r}"><stop offset="0" stop-color="${glow.c}"/><stop offset="1" stop-color="${glow.c}" stop-opacity="0"/></radialGradient></defs><rect width="${box.w}" height="${box.h}" fill="url(#g)"/></svg>`;
  }
  return (
    <LinearGradient {...gradProps(g)} style={[{ overflow: 'hidden' }, style]} onLayout={glow ? (e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }) : undefined}>
      {xml && box ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}><SvgXml xml={xml} width={box.w} height={box.h} /></View> : null}
      {children}
    </LinearGradient>
  );
}

/* ---------- screen ---------- */
/** Stops the page scrolling for a moment, like while a block is dragged on the Week grid. null outside a scrolling Screen. */
export const ScrollLock = createContext<((on: boolean) => void) | null>(null);
export function Screen({ children, footer, scroll = true, pad = true, below }: { children: React.ReactNode; footer?: React.ReactNode; scroll?: boolean; pad?: boolean; below?: React.ReactNode }) {
  const C = useColors(), ins = useSafeAreaInsets(), [locked, setLocked] = useState(false);
  const body = <View style={{ paddingHorizontal: pad ? 20 : 0, paddingBottom: footer || below ? 24 : ins.bottom + 28 }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={C.grad as unknown as [string, string, ...string[]]} locations={C.gradStops as unknown as [number, number, ...number[]]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 330 }} />
      <KeyboardAvoidingView style={{ flex: 1, paddingTop: ins.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? <ScrollView scrollEnabled={!locked} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}><ScrollLock.Provider value={setLocked}>{body}</ScrollLock.Provider></ScrollView> : <View style={{ flex: 1 }}>{body}</View>}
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
  const C = useColors(), ink = useContext(Ink);
  // on a filled colour card (bold themes) the main button turns white so it still stands out
  const onFill = !!ink?.fill && kind === 'primary';
  const bg = disabled ? C.primaryOff : onFill ? '#FFFFFF' : kind === 'primary' ? C.primary : kind === 'light' ? C.tint : 'transparent';
  const fg = disabled ? C.primaryOffText : onFill ? C.primary : kind === 'primary' ? C.onPrimary : kind === 'danger' ? C.danger : kind === 'light' ? C.tintText : ink ? ink.text : C.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: small ? 'center' : arrow ? 'space-between' : 'center', alignSelf: small ? 'flex-start' : 'stretch',
        minHeight: small ? 38 : 54, paddingHorizontal: small ? 15 : 22, borderRadius: 100, backgroundColor: bg, gap: 8, opacity: pressed ? 0.82 : 1,
        borderWidth: kind === 'ghost' ? 1 : 0, borderColor: C.border }, style]}>
      {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <FitText t={{ fontFamily: F.med, fontSize: small ? 13.5 : 15.5, color: fg, flexShrink: 1 }}>{label}</FitText>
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
    <GradBox g={C.tcardG} style={[{ borderRadius: 20, padding: 18 }, style]}>
      <Ink.Provider value={{ text: C.tcardText, muted: C.tcardMuted, fill: C.fill }}>{children}</Ink.Provider>
    </GradBox>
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
/** tall: 44pt high, for chips you tap often */
export function Chip({ label, on, onPress, small, icon, disabled, a11y, tall }: { label: string; on?: boolean; onPress?: () => void; small?: boolean; icon?: string; disabled?: boolean; a11y?: string; tall?: boolean }) {
  const C = useColors();
  const fg = on ? C.onPrimary : disabled ? C.muted : C.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y || label} accessibilityState={{ selected: !!on, disabled }} disabled={disabled || !onPress} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: tall ? 44 : small ? 34 : 40, paddingHorizontal: small ? 12 : 15, borderRadius: 100, borderWidth: 1,
        borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, marginRight: 7, marginBottom: 8, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 })}>
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <Text style={{ fontFamily: F.med, fontSize: small ? 13 : 14, color: fg }}>{label}</Text>
    </Pressable>
  );
}
export function Chips({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) { return <View style={[{ flexDirection: 'row', flexWrap: 'wrap' }, style]}>{children}</View>; }
/**
 * scroll: when the options are too wide to share the row, each takes its own width instead of shrinking its words.
 * If they still don't fit, the row scrolls sideways under a fade, and the picked one starts in view (segFit in logic/seg).
 */
export function Seg<T extends string>({ options, value, onChange, style, scroll }: { options: [T, string][]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle>; scroll?: boolean }) {
  const C = useColors();
  const [room, setRoom] = useState(0), [ws, setWs] = useState<number[]>([]), [atEnd, setAtEnd] = useState(false);
  const sv = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null), moved = useRef(false);
  const lab: TextStyle = { fontFamily: F.med, fontSize: 13.5 }, w = options.map((_, i) => ws[i] || 0);
  const fit = scroll && room > 0 && w.every((x) => x > 0) ? segFit(w, room) : null, own = !!fit && !fit.equal;
  useEffect(() => {
    if (!fit || !fit.scroll || moved.current) return;
    moved.current = true;
    const x = segScrollTo(w, fit.pad, room, options.findIndex(([k]) => k === value));
    if (x) setTimeout(() => sv.current?.scrollTo({ x, animated: false }), 0);
  });
  const row = options.map(([k, l], i) => (
    <Pressable key={k} accessibilityRole="button" accessibilityLabel={l} accessibilityState={{ selected: value === k }} onPress={() => onChange(k)}
      style={[{ minHeight: 38, borderRadius: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: value === k ? C.segOn : 'transparent' }, fit && own ? { flexGrow: 1, minWidth: w[i] + 2 * fit.pad } : { flex: 1 },
        value === k ? { shadowColor: '#000', shadowOpacity: C.dark ? 0.5 : 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 } : null]}>
      {own ? <Text numberOfLines={1} style={{ ...lab, color: value === k ? C.text : C.segText }}>{l}</Text>
        : <FitText t={{ ...lab, color: value === k ? C.text : C.segText, alignSelf: 'stretch', textAlign: 'center' }}>{l}</FitText>}
    </Pressable>
  ));
  return (
    <View onLayout={scroll ? (e) => setRoom(e.nativeEvent.layout.width - 8) : undefined} style={[{ flexDirection: 'row', backgroundColor: C.seg, borderRadius: 100, padding: 4 }, own ? { overflow: 'hidden' } : null, style]}>
      {own ? (
        <ScrollView ref={sv as never} horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, gap: SEG.gap }} scrollEventThrottle={32}
          onScroll={(e) => { const n = e.nativeEvent; setAtEnd(n.contentOffset.x + n.layoutMeasurement.width >= n.contentSize.width - 1); }}>{row}</ScrollView>
      ) : row}
      {fit?.scroll && !atEnd ? <LinearGradient pointerEvents="none" colors={[clearOf(C.seg), C.seg]} start={{ x: 0, y: 0 }} end={{ x: 0.85, y: 0 }} style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 44 }} /> : null}
      {scroll ? (
        <View aria-hidden pointerEvents="none" style={MEASURE}>
          <View style={WIDE}>{options.map(([k, l], i) => <Text key={k} style={lab} onLayout={(e) => { const x = Math.ceil(e.nativeEvent.layout.width); setWs((o) => { if (o[i] === x) return o; const n = [...o]; n[i] = x; return n; }); }}>{l}</Text>)}</View>
        </View>
      ) : null}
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
/** The v7 clock dial (TimePicker in time.tsx) for screens that open a time with visible and onDone */
export function TimeSheet({ visible, title, value, onDone, onClose, presets, allowNone, noneLabel = 'No set time' }: { visible: boolean; title: string; value?: string; onDone: (t: string) => void; onClose: () => void; presets?: string[]; allowNone?: boolean; noneLabel?: string }) {
  return <TimePicker pick={visible ? { title, value: value || '', presets: presets && presets.length ? presets : undefined, clearable: allowNone, noneLabel, onDone } : null} onClose={onClose} />;
}

/* ---------- toast ---------- */
let toastMsg = '', toastN = 0, toastUndo: (() => void) | null = null; const tSubs = new Set<() => void>(); let tTimer: ReturnType<typeof setTimeout> | null = null;
const toastOff = () => { toastMsg = ''; toastUndo = null; toastN++; tSubs.forEach((f) => f()); };
/** undo: adds an Undo button, and the toast stays a little longer */
export function toast(m: string, undo?: () => void) { if ((globalThis as { __noToast?: boolean }).__noToast) return; toastMsg = m; toastUndo = undo || null; toastN++; tSubs.forEach((f) => f()); if (tTimer) clearTimeout(tTimer); tTimer = setTimeout(toastOff, undo ? 6000 : 2800); }
export function ToastHost() {
  const C = useColors(), ins = useSafeAreaInsets();
  useSyncExternalStore((f) => { tSubs.add(f); return () => { tSubs.delete(f); }; }, () => toastN);
  if (!toastMsg) return null;
  const undo = toastUndo, fg = C.dark ? '#132139' : '#FFFFFF';
  return (
    <View pointerEvents={undo ? 'box-none' : 'none'} style={{ position: 'absolute', left: 20, right: 20, bottom: ins.bottom + 92, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.dark ? '#F2F2F4' : '#132139', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, maxWidth: 420 }}>
        <Text style={{ flexShrink: 1, fontFamily: F.med, fontSize: 14, color: fg, textAlign: undo ? 'left' : 'center' }}>{toastMsg}</Text>
        {undo ? <Underlined size={14} color={fg} onPress={() => { if (tTimer) clearTimeout(tTimer); toastOff(); undo(); }}>Undo</Underlined> : null}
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
