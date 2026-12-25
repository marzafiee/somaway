// First run screens from the v7 prototype: welcome, intro slides, sign up, privacy and hello.
// Each takes callbacks, so app/welcome.tsx decides where they lead.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { F, THEMES, useColors, type Grad } from '../theme';
import { Battery, Icon, WxIcon } from './icons';
import { Card, GradBox, Ink, Seg, Txt, Underlined } from './kit';
import { Avatar, Initials } from './parts';
import { ObBuddies, Scene } from './art';
import type { Weather } from '../logic/types';
import { SAMPLE_PLACE } from '../logic/sample';

const INK = { text: '#FFFFFF', muted: 'rgba(255,255,255,0.78)' };
const LINE = 'rgba(255,255,255,0.32)';

/** A full screen on the theme's deep colour, with white text */
export function Deep({ g, top, children, footer }: { g?: Grad; top?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const C = useColors(), ins = useSafeAreaInsets();
  return (
    <GradBox g={g || C.deep} style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Ink.Provider value={INK}>
        <View style={{ flex: 1, paddingTop: ins.top }}>
          {top}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingBottom: footer ? 8 : ins.bottom + 24 }}>{children}</ScrollView>
          {footer ? <View style={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: ins.bottom + 18, gap: 14 }}>{footer}</View> : null}
        </View>
      </Ink.Provider>
    </GradBox>
  );
}

/** The white button at the bottom of a deep screen */
export function Pill({ label, onPress, color }: { label: string; onPress: () => void; color?: string }) {
  const C = useColors(), fg = color || C.art.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 54, borderRadius: 100, backgroundColor: '#FFFFFF', paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: pressed ? 0.85 : 1 })}>
      <Text style={{ fontFamily: F.med, fontSize: 15.5, color: fg }}>{label}</Text>
      <Icon name="arrow" size={18} color={fg} />
    </Pressable>
  );
}
/** An outlined button on a deep screen */
function Outline({ label, onPress, glyph, filled, disabled }: { label: string; onPress: () => void; glyph?: 'apple' | 'google'; filled?: boolean; disabled?: boolean }) {
  const fg = filled ? '#181818' : '#FFFFFF';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, busy: disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ height: 50, borderRadius: 100, borderWidth: 1, borderColor: filled ? '#FFFFFF' : LINE, backgroundColor: filled ? '#FFFFFF' : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.85 : 1 })}>
      {glyph ? <SvgXml xml={GLY[glyph]} width={19} height={19} color={fg} /> : null}
      <Text style={{ fontFamily: F.med, fontSize: 14.5, color: fg }}>{label}</Text>
    </Pressable>
  );
}
/** A quiet underlined link */
export function Quiet({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Underlined size={13} color="rgba(255,255,255,0.86)" align="center" onPress={onPress}>{label}</Underlined>
  );
}
function Back({ onPress, label = 'Back' }: { onPress: () => void; label?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name="chevL" size={18} color="#FFFFFF" />
    </Pressable>
  );
}
function TopBar({ onBack, label, mid, right }: { onBack: () => void; label?: string; mid?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4, minHeight: 48 }}>
      <View style={{ width: 64 }}><Back onPress={onBack} label={label} /></View>
      {mid}
      <View style={{ width: 64, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}
const useArtW = () => Math.min(useWindowDimensions().width, 440);
const h1 = (size: number) => ({ fontSize: size, lineHeight: size * 1.04, letterSpacing: -size * 0.05 });

/* ---------- welcome ---------- */
/** onDemo shows "Try the demo week". app/welcome.tsx passes it in development builds only. */
export function WelcomeStage({ onStart, onLogin, onDemo }: { onStart: () => void; onLogin: () => void; onDemo?: () => void }) {
  const C = useColors(), w = useArtW() - 36;
  const wel = THEMES.find((t) => t.id === C.id)?.wel || C.deep;
  return (
    <Deep g={wel} footer={<>
      <Pill label="Get started" color={C.primary} onPress={onStart} />
      {onDemo ? <Outline label="Try the demo week" onPress={onDemo} /> : null}
      <Quiet label="I already have an account" onPress={onLogin} />
    </>}>
      <Scene name="welcome" width={w} style={{ paddingHorizontal: 18, paddingTop: 2 }} />
      <View style={{ paddingHorizontal: 26, paddingTop: 4 }}>
        <Txt v="h1" style={h1(50)}>SomaWay</Txt>
        <Txt v="lead" style={{ fontSize: 15, lineHeight: 22.5, marginTop: 12 }}>Your busy week as a weather forecast. Spot the stormy days early and ask for help in time.</Txt>
      </View>
    </Deep>
  );
}

/* ---------- intro slides ---------- */
export const OB_COPY = [
  ['See your week as weather', 'Shifts, deadlines and activities turn into a simple forecast, so you can spot a stormy day early.'],
  ['Check in on your body', "Tap your energy and you're checked in. Add sleep and feelings when you want."],
  ['Ask for a lighter shift, in your words', 'SomaWay drafts a polite message. You check it and send it yourself.'],
  ['Share a moment. Your data stays yours.', 'Friends see a photo and a caption. Your sleep and energy stay with you.'],
];
/** Four slides with a peek at the real screens. onBack leaves from the first slide, onDone from Skip or the last. */
export function IntroStage({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const C = useColors();
  const [k, setK] = useState(0);
  const last = k === OB_COPY.length - 1;
  const fade = C.deep.c[C.deep.c.length - 1];
  return (
    <Deep top={<TopBar onBack={() => (k ? setK(k - 1) : onBack())} label={k ? 'Back' : 'Back to welcome'}
      mid={<Txt v="kicker" color={INK.muted}>{k + 1} of {OB_COPY.length}</Txt>}
      right={<Underlined size={14} color="#FFFFFF" onPress={onDone}>Skip</Underlined>} />}
      footer={<>
        <View accessibilityLabel={`Slide ${k + 1} of ${OB_COPY.length}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          {OB_COPY.map((_, i) => <View key={i} style={{ width: i === k ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === k ? '#FFFFFF' : 'rgba(255,255,255,0.35)' }} />)}
        </View>
        <Pill label={last ? 'Get started' : 'Continue'} onPress={() => (last ? onDone() : setK(k + 1))} />
      </>}>
      <View style={{ paddingHorizontal: 24, paddingTop: 6 }}>
        <Txt v="h1" style={h1(34)}>{OB_COPY[k][0]}</Txt>
        <Txt v="lead" style={{ fontSize: 14.5, marginTop: 10 }}>{OB_COPY[k][1]}</Txt>
      </View>
      <View style={{ flex: 1, minHeight: 330, marginTop: 16, alignItems: 'center', overflow: 'hidden' }}>
        <View style={{ width: 342, height: 470 }}>
          <View style={{ position: 'absolute', left: 54, top: 0 }}><Phone k={k} /></View>
          <ObBuddies k={k} />
        </View>
        <LinearGradient pointerEvents="none" colors={[fade + '00', fade]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 }} />
      </View>
    </Deep>
  );
}

/* A real screen, drawn at phone size and shrunk into a 234 wide frame */
const PW = 234, PB = 6, NAT = 370, SC = (PW - PB * 2) / NAT, NATH = 790;
function Phone({ k }: { k: number }) {
  const C = useColors();
  const Mock = [WeekMock, CheckMock, AskMock, ShareMock][k] || WeekMock;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none"
      style={{ width: PW, height: NATH * SC + PB * 2, borderRadius: 34, borderWidth: PB, borderColor: C.art.ink, backgroundColor: C.bg, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: -(NAT - NAT * SC) / 2, top: -(NATH - NATH * SC) / 2, width: NAT, height: NATH, transform: [{ scale: SC }] }}>
        <LinearGradient colors={C.grad as unknown as [string, string, ...string[]]} locations={C.gradStops as unknown as [number, number, ...number[]]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300 }} />
        <Ink.Provider value={null}><View style={{ paddingHorizontal: 18, paddingTop: 26 }}><Mock /></View></Ink.Provider>
      </View>
    </View>
  );
}
function MockHead({ icon, title }: { icon: string; title: string }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={17} color={C.text} /></View>
      <Txt v="med" style={{ flex: 1, textAlign: 'center', marginRight: 36 }}>{title}</Txt>
    </View>
  );
}
function MockChip({ label, on }: { label: string; on?: boolean }) {
  const C = useColors();
  return <View style={{ paddingHorizontal: 12, minHeight: 32, borderRadius: 100, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, justifyContent: 'center', marginRight: 6, marginBottom: 6 }}><Text style={{ fontFamily: F.med, fontSize: 12.5, color: on ? C.onPrimary : C.text }}>{label}</Text></View>;
}
function MockSwitch({ on }: { on?: boolean }) {
  const C = useColors();
  return <View style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: on ? C.primary : C.border, padding: 3, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF' }} /></View>;
}
function MockBtn({ label }: { label: string }) {
  const C = useColors();
  return <View style={{ minHeight: 50, borderRadius: 100, backgroundColor: C.primary, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}><Text style={{ fontFamily: F.med, fontSize: 15, color: C.onPrimary }}>{label}</Text><Icon name="arrow" size={17} color={C.onPrimary} /></View>;
}

function WeekMock() {
  const C = useColors();
  const rows: [string, string, Weather, string, string][] = [
    ['Mon', '23 Nov', 'Clear', 'Choir rehearsal 6:00 PM', '5h'],
    ['Tue', '24 Nov', 'Cloudy', 'Shift 12:00–4:30 PM', '7h 30m'],
    ['Wed', '25 Nov', 'Stormy', 'Shift 12:00–4:30 PM · Statistics quiz 6:00 PM', '9h'],
    ['Thu', '26 Nov', 'Stormy', 'HCI quiz 10:30 AM · Project submission 11:59 PM', '6h'],
  ];
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <View><Txt v="kicker">Mon 23 Nov</Txt><Txt v="h1" style={{ fontSize: 32, lineHeight: 36 }}>Your week</Txt></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <View style={{ paddingHorizontal: 12, height: 30, borderRadius: 15, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, justifyContent: 'center' }}><Text style={{ fontFamily: F.med, fontSize: 12, color: C.text }}>Edit week</Text></View>
        <Avatar name="Efua" size={34} />
      </View>
    </View>
    <Seg options={[['w', 'Week'], ['m', 'Month']]} value="w" onChange={() => {}} style={{ marginTop: 14 }} />
    <Txt v="med" style={{ textAlign: 'center', marginTop: 12 }}>23–29 Nov</Txt>
    <Txt v="small" style={{ textAlign: 'center' }}>This week</Txt>
    <GradBox g={C.hero} style={{ borderRadius: 22, padding: 18, marginTop: 12 }}>
      <Ink.Provider value={{ text: '#FFFFFF', muted: C.heroMuted }}>
        <Txt v="kicker">Forecast</Txt>
        <Txt v="h1" style={{ fontSize: 30, lineHeight: 32, marginTop: 6, width: 180 }}>Stormy midweek</Txt>
        <Txt v="small" style={{ marginTop: 8 }}>Wed and Thu look full.</Txt>
      </Ink.Provider>
      <View style={{ position: 'absolute', right: 14, bottom: 14 }}><WxIcon w="Stormy" size={64} color="#FFFFFF" /></View>
    </GradBox>
    <Card style={{ marginTop: 12, paddingVertical: 4 }}>
      {rows.map(([d, n, w, sub, h], i) => (
        <View key={d} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
          <View style={{ width: 52 }}><Txt v="med" style={{ fontSize: 13 }}>{d}</Txt><Txt v="small" style={{ fontSize: 11 }}>{n}</Txt></View>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.wx[w], marginRight: 10 }} />
          <View style={{ flex: 1 }}><Txt v="med" style={{ fontSize: 13.5 }}>{w}</Txt><Txt v="small" style={{ fontSize: 11 }} numberOfLines={2}>{sub}</Txt></View>
          <Txt v="sec" style={{ marginLeft: 8, flexShrink: 0 }} numberOfLines={1}>{h}</Txt>
        </View>
      ))}
    </Card>
  </>;
}

function CheckMock() {
  const C = useColors();
  const en = ['Empty', 'Low', 'Half', 'Good', 'Full'];
  return <>
    <MockHead icon="x" title="Check-in" />
    <Txt v="kicker" style={{ marginTop: 8 }}>Mon 23 Nov</Txt>
    <Txt v="h1" style={{ fontSize: 30, lineHeight: 33 }}>{"How's your body doing?"}</Txt>
    <Txt v="med" style={{ marginTop: 14, marginBottom: 8 }}>Energy</Txt>
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {en.map((l, i) => (
        <View key={l} style={{ flex: 1, height: 64, borderRadius: 14, borderWidth: 1, borderColor: i === 3 ? C.primary : C.border, backgroundColor: i === 3 ? C.primary : C.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Battery n={i} size={26} color={i === 3 ? C.onPrimary : C.text} />
          <Text style={{ fontFamily: F.med, fontSize: 11, color: i === 3 ? C.onPrimary : C.text }}>{l}</Text>
        </View>
      ))}
    </View>
    <Txt v="med" style={{ marginTop: 16, marginBottom: 8 }}>How do you feel? <Txt v="small">Pick any</Txt></Txt>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['Stressed', 'Worried', 'Nervous', 'Drained', 'Foggy', 'Calm', 'Relaxed', 'Happy', 'Focused', 'Rested'].map((x) => <MockChip key={x} label={x} />)}</View>
    <Card style={{ marginTop: 14, alignItems: 'center' }}>
      <Txt v="small">Sleep last night</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 28, marginTop: 6 }}>
        <Icon name="minus" size={20} color={C.text} /><Txt v="big" style={{ fontSize: 30 }}>5h 40m</Txt><Icon name="plus" size={20} color={C.text} />
      </View>
      <View style={{ marginTop: 10 }}><MockChip label="+ Add a nap" /></View>
    </Card>
    <MockBtn label="Done" />
  </>;
}

function AskMock() {
  const C = useColors();
  const tips: [string, string, string][] = [['clock', "2 days' notice", 'Asking early makes a yes easier to give.'], ['send', 'Your 2nd request in 30 days', 'Asking rarely keeps each ask believable.']];
  return <>
    <MockHead icon="chevL" title="Request" />
    <Txt v="kicker" style={{ marginTop: 8 }}>For Wednesday 25 Nov</Txt>
    <Txt v="h1" style={{ fontSize: 32, lineHeight: 36 }}>Check your message</Txt>
    <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Initials text="MB" size={36} />
      <View style={{ flex: 1 }}><Txt v="med" style={{ fontSize: 13.5 }}>To: Mrs. Boateng</Txt><Txt v="small" style={{ fontSize: 11 }}>{`Shift supervisor, ${SAMPLE_PLACE}`}</Txt></View>
      <Underlined v="small" color={C.text}>Change</Underlined>
    </Card>
    <Txt v="med" style={{ marginTop: 14, marginBottom: 8 }}>What would help?</Txt>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{['Swap my shift', 'Shorter shift', 'Lighter tasks', 'Other'].map((x) => <MockChip key={x} label={x} on={x === 'Shorter shift'} />)}</View>
    <Txt v="med" style={{ marginTop: 10, marginBottom: 8 }}>Help Mrs. Boateng say yes</Txt>
    <Card>
      {tips.map(([ic, t, sub], i) => (
        <View key={t} style={{ flexDirection: 'row', gap: 10, marginTop: i ? 10 : 0 }}>
          <Icon name={ic} size={16} color={C.muted} />
          <View style={{ flex: 1 }}><Txt v="med" style={{ fontSize: 13 }}>{t}</Txt><Txt v="small" style={{ fontSize: 11 }}>{sub}</Txt></View>
        </View>
      ))}
    </Card>
    <Card style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name="flag" size={18} color={C.text} />
      <View style={{ flex: 1 }}><Txt v="med" style={{ fontSize: 13 }}>{"Say what's due"}</Txt><Txt v="small" style={{ fontSize: 11 }}>{'Adds "My Statistics quiz is that day." Never your sleep or energy.'}</Txt></View>
      <MockSwitch />
    </Card>
    <MockBtn label="Send" />
  </>;
}

function ShareMock() {
  const C = useColors();
  const to = ['Close friends', 'Study group', 'Afia', 'George', 'Mariana'];
  return <>
    <MockHead icon="chevL" title="Friends" />
    <Txt v="kicker" style={{ marginTop: 8 }}>{"For your friends' widgets"}</Txt>
    <Txt v="h1" style={{ fontSize: 32, lineHeight: 36 }}>Share a moment</Txt>
    <View style={{ height: 200, borderRadius: 20, backgroundColor: C.art.ink, marginTop: 12, padding: 12, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: F.med, fontSize: 12, color: '#FFFFFF' }}>Photo</Text>
        <View style={{ paddingHorizontal: 10, height: 24, borderRadius: 12, borderWidth: 1, borderColor: LINE, justifyContent: 'center' }}><Text style={{ fontFamily: F.med, fontSize: 11, color: '#FFFFFF' }}>Retake</Text></View>
      </View>
      <View style={{ height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 14 }}><Text style={{ fontFamily: F.body, fontSize: 13, color: '#181818' }}>first run done!</Text></View>
    </View>
    <Card style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Battery n={3} size={24} color={C.text} />
      <View style={{ flex: 1 }}><Txt v="med" style={{ fontSize: 13 }}>Add my energy</Txt><Txt v="small" style={{ fontSize: 11 }}>{'Shows "Good" with your photo. Off by default.'}</Txt></View>
      <MockSwitch on />
    </Card>
    <Txt v="med" style={{ marginTop: 14, marginBottom: 8 }}>Send to</Txt>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {to.map((n, i) => (
        <View key={n} style={{ alignItems: 'center', width: 58 }}>
          {i < 2 ? <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: i ? C.tint : C.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="people" size={20} color={i ? C.tintText : C.onPrimary} /></View> : <Initials text={n[0]} size={46} />}
          <Text numberOfLines={1} style={{ fontFamily: F.body, fontSize: 10.5, color: C.text, marginTop: 4 }}>{n}</Text>
        </View>
      ))}
    </View>
    <MockBtn label="Send to Close friends" />
  </>;
}

/* ---------- sign up ---------- */
const GLY = {
  apple: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9s-2-.9-3.3-.9C6.1 7 4.5 8 3.6 9.6c-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6s1.8-.8 3.3-.8 2 .8 3.3.8 2.2-1.3 3-2.5c1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.4zM14 5.3c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg>',
  google: '<svg viewBox="0 0 24 24"><path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#B5B5B1"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#8A8A87"/><path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" fill="#D9D9D5"/><path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1z" fill="#F3F3F0"/></svg>',
};
// Continue with Google signs in for real (onGoogle) and is hidden when this build can't use Google.
// Apple and email accounts need a server and their own sign in packages, so those buttons carry on like the prototype.
export function SignUpStage({ login, onBack, onToggle, onDone, onGoogle, busy }: { login: boolean; onBack: () => void; onToggle: () => void; onDone: () => void; onGoogle?: () => void; busy?: boolean }) {
  const w = useArtW() - 32;
  const [email, setEmail] = useState('');
  return (
    <Deep top={<TopBar onBack={onBack} />}>
      <View style={{ paddingHorizontal: 20 }}>
        <Scene name="signup" width={w + 8} style={{ marginHorizontal: -4 }} />
        <Txt v="h1" style={[h1(34), { marginTop: 4 }]}>{login ? 'Welcome back' : 'Create your account'}</Txt>
        <Txt v="lead" style={{ fontSize: 14.5, marginTop: 10 }}>{login ? 'Log in to get your week back.' : "Save your week, so it's still there if you switch phones."}</Txt>
        <View style={{ gap: 10, marginTop: 20 }}>
          <Outline glyph="apple" filled label="Continue with Apple" onPress={onDone} />
          {onGoogle ? <Outline glyph="google" label={busy ? 'Signing in with Google' : 'Continue with Google'} onPress={onGoogle} disabled={busy} /> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 2 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' }} />
            <Text style={{ fontFamily: F.med, fontSize: 12, color: 'rgba(255,255,255,0.62)' }}>or</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.22)' }} />
          </View>
          <View>
            <Txt v="kicker" style={{ marginBottom: 7 }}>Email</Txt>
            <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="rgba(255,255,255,0.55)" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
              style={{ height: 50, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', backgroundColor: 'rgba(0,0,0,0.18)', paddingHorizontal: 14, fontFamily: F.body, fontSize: 15.5, color: '#FFFFFF' }} />
          </View>
          <Outline label={login ? 'Log in with email' : 'Continue with email'} onPress={onDone} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 4, marginTop: 18 }}>
          <Txt v="small" color="rgba(255,255,255,0.66)">{login ? 'New to SomaWay?' : 'Already have an account?'}</Txt>
          <Underlined v="small" color="#FFFFFF" onPress={onToggle}>{login ? 'Create an account' : 'Log in'}</Underlined>
        </View>
      </View>
    </Deep>
  );
}

/* ---------- privacy ---------- */
const PV: [string, string][] = [
  ['You choose who sees what', 'Supervisors only see messages you send. Friends only see the moments you share.'],
  ['We keep it private', 'Things about you (your sleep, energy, check-ins and plans) stay on your phone unless you choose to share them with people you pick. Friends features, like finding friends and sharing moments, go through our online server. We never sell your data or use it for ads. You can delete everything in Settings, on this phone and on our server.'],
  ['Just a guide', "The forecast helps you plan. It isn't medical advice. If you're struggling, talk to someone you trust or a campus counsellor."],
];
export function PrivacyStage({ onBack, onAgree }: { onBack: () => void; onAgree: () => void }) {
  return (
    <Deep top={<TopBar onBack={onBack} />} footer={<Pill label="I agree" onPress={onAgree} />}>
      <View style={{ paddingHorizontal: 20 }}>
        <Scene name="privacy" width={100} style={{ marginLeft: -10, marginTop: 4, marginBottom: 8 }} />
        <Txt v="h1" style={h1(36)}>Your week stays yours</Txt>
        {PV.map(([t, p]) => (
          <View key={t} style={{ marginTop: 20 }}>
            <Txt v="title" style={{ fontSize: 19 }}>{t}</Txt>
            <Txt v="lead" style={{ marginTop: 6 }}>{p}</Txt>
          </View>
        ))}
        {/* TODO(onboarding-v7): link Terms of Service once that page exists */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 22 }}>
          <Txt v="small" color="rgba(255,255,255,0.66)" style={{ marginRight: 4 }}>By continuing, you agree to our Terms of Service and</Txt>
          <Underlined v="small" color="#FFFFFF" role="link" onPress={() => router.push('/privacy')}>Privacy Policy</Underlined>
          <Txt v="small" color="rgba(255,255,255,0.66)">.</Txt>
        </View>
      </View>
    </Deep>
  );
}

/* ---------- hello ---------- */
export function HelloStage({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const w = useArtW() - 32;
  return (
    <Deep footer={<><Pill label="Continue" onPress={onNext} /><Quiet label="Skip setup" onPress={onSkip} /></>}>
      <Scene name="hello" width={w} style={{ paddingHorizontal: 16, paddingTop: 34 }} />
      <View style={{ paddingHorizontal: 24, paddingTop: 6 }}>
        <Txt v="h1" style={h1(34)}>Hi, and welcome to SomaWay</Txt>
        <Txt v="lead" style={{ fontSize: 14.5, marginTop: 10 }}>{"Let's take two minutes to set up your week. Have your shift times handy."}</Txt>
      </View>
    </Deep>
  );
}
