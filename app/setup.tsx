import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Chip, Chips, Field, Header, Row, Screen, Sq, Toggle, Txt, Underlined, toast } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { TimeField, TimeHint, TimePicker, type TimePick } from '../src/ui/time';
import { REM_TIMES, RemindHint, RemRow, TimeChip } from '../src/ui/remtime';
import { DAYS, fmtH, type Day } from '../src/logic/dates';
import { EN_PRE, ST_PRE } from '../src/logic/time';
import { classesNow } from '../src/logic/content';
import { weekMins } from '../src/logic/classes';
import { focusMon } from '../src/logic/forecast';
import { inkFor } from '../src/logic/colors';
import { checkAbout, checkShifts, hasPlace, wp0, type WpDraft } from '../src/logic/setup';
import { TRACK0 } from '../src/logic/track';
import { TrackRows } from '../src/ui/track';
import { finishOnboarding, useStore } from '../src/store';
import { askPermission, CAN_RING } from '../src/notify';
import { REMS_OFF, RingsNote } from '../src/ui/notif';
import { googleAvailable } from '../src/google';
import { F, useColors } from '../src/theme';

// Set up from the v7 prototype. The sleep set up can slot its steps into STEPS later.
const STEPS = ['about', 'shifts', 'classes', 'track', 'remind'] as const;
type Step = (typeof STEPS)[number];
type RemKey = 'sun' | 'mon' | 'items';

export default function Setup() {
  const C = useColors(), s = useStore();
  const [step, setStep] = useState<Step>('about');
  const [name, setName] = useState(s.name);
  const [wps, setWps] = useState<WpDraft[]>([wp0()]);
  const [rem, setRem] = useState({ sun: false, mon: false, items: false });
  const [times, setTimes] = useState({ sun: '7:00 PM', mon: '7:30 AM' });
  const [track, setTrack] = useState(TRACK0);
  const [ok, setOk] = useState(s.notifOK);
  const [pick, setPick] = useState<TimePick | null>(null);

  const working = wps.some(hasPlace), many = wps.length > 1;
  const setW = (i: number, x: Partial<WpDraft>) => setWps((p) => p.map((w, k) => (k === i ? { ...w, ...x } : w)));
  const go = (x: Step) => { setPick(null); setStep(x); };
  const back = () => {
    if (step === 'about') return router.canGoBack() ? router.back() : router.replace('/welcome?s=hello');
    go(step === 'remind' ? 'track' : step === 'track' ? 'classes' : step === 'classes' && working ? 'shifts' : 'about');
  };

  const about = () => {
    const r = checkAbout(name, wps);
    if ('err' in r) return toast(r.err);
    setWps(r.wps);
    go(r.wps.some(hasPlace) ? 'shifts' : 'classes');
  };
  const shifts = () => { const e = checkShifts(wps); if (e) return toast(e); go('classes'); };
  const noShifts = () => { setWps(wps.map((w) => ({ ...w, days: [], start: '', end: '' }))); go('classes'); };
  const togRem = async (k: RemKey) => {
    if (rem[k]) return setRem({ ...rem, [k]: false });
    if (!ok) {
      const yes = await askPermission();
      if (!yes) return toast(REMS_OFF);
      setOk(true);
    }
    setRem({ ...rem, [k]: true });
  };
  const done = () => {
    finishOnboarding({ name, wps, remind: rem, times, track }, ok);
    router.replace('/home');
  };

  const days = (v: Day[], set: (d: Day[]) => void) => (
    <View style={{ marginBottom: 6 }}>
      <Txt v="kicker" style={{ marginBottom: 7 }}>Days</Txt>
      <Chips>{DAYS.map((d) => <Chip key={d} small label={d} on={v.includes(d)} onPress={() => set(v.includes(d) ? v.filter((x) => x !== d) : DAYS.filter((x) => v.includes(x) || x === d))} />)}</Chips>
    </View>
  );
  const range = (a: string, b: string, la: string, lb: string, open: (end: boolean) => void) => (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <TimeField label={la} value={a} onPress={() => open(false)} />
      <TimeField label={lb} value={b} onPress={() => open(true)} />
    </View>
  );
  const head = (t: string, lead: string) => <>
    <Txt v="kicker">Step {STEPS.indexOf(step) + 1} of {STEPS.length}</Txt>
    <Txt v="h1" style={{ marginTop: 6 }}>{t}</Txt>
    <Txt v="lead" style={{ marginTop: 8, marginBottom: 20 }}>{lead}</Txt>
  </>;
  const quiet = (label: string, onPress: () => void) => (
    <Underlined size={13} color={C.muted} align="center" style={{ marginTop: 14 }} onPress={onPress}>{label}</Underlined>
  );
  const card = (children: React.ReactNode, key?: number) => <View key={key} style={{ borderWidth: 1, borderColor: C.border, borderRadius: 18, paddingTop: 12, paddingHorizontal: 12, marginBottom: 12 }}>{children}</View>;

  let body: React.ReactNode, foot: React.ReactNode;
  if (step === 'about') {
    body = <>
      {head('About you', 'We use this to write your messages. It stays on your phone, apart from your name if you sign in to find friends.')}
      <Field label="Your first name" value={name} onChange={setName} placeholder="e.g. Efua" />
      {wps.map((w, i) => card(<>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32, marginBottom: 8 }}>
          <Txt v="kicker">{many ? `Workplace ${i + 1}` : 'Where you work'}{many ? null : <Txt v="small"> · Optional</Txt>}</Txt>
          {i ? <Pressable accessibilityRole="button" accessibilityLabel={`Remove workplace ${i + 1}`} hitSlop={8} onPress={() => setWps(wps.filter((_, k) => k !== i))}
            style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={14} color={C.text} /></Pressable> : null}
        </View>
        <Field label="Place" value={w.place} onChange={(t) => setW(i, { place: t })} placeholder={i ? 'e.g. Library front desk' : 'e.g. Campus café'} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Supervisor" opt value={w.sup} onChange={(t) => setW(i, { sup: t })} placeholder={i ? 'e.g. Mr. Owusu' : 'e.g. Mrs. Boateng'} /></View>
          <View style={{ flex: 1 }}><Field label="Their role" value={w.role} onChange={(t) => setW(i, { role: t })} placeholder="e.g. Shift supervisor" /></View>
        </View>
      </>, i))}
      <Pressable accessibilityRole="button" onPress={() => setWps([...wps, wp0()])} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.muted, marginBottom: 12, opacity: pressed ? 0.7 : 1 })}>
        <Icon name="plus" size={16} color={C.text} /><Text style={{ fontFamily: F.med, fontSize: 14, color: C.text }}>Add another workplace</Text>
      </Pressable>
      <Txt v="small" style={{ marginHorizontal: 4 }}>Not working yet, or not sure where? Leave it empty and add it later in Profile. Work in more than one place? Add each one.</Txt>
    </>;
    foot = <Btn label="Continue" arrow onPress={about} />;
  } else if (step === 'shifts') {
    body = <>
      {head('Your shifts', `${many ? 'Which days do you usually work at each place?' : 'Which days do you usually work?'} We'll add them to every week.`)}
      {wps.map((w, i) => {
        const open = (end: boolean) => setPick({ title: end ? 'Shift ends' : 'Shift starts', sub: many ? w.place.trim() : undefined, value: end ? w.end : w.start, pair: end ? w.start : undefined, presets: end ? EN_PRE : ST_PRE, onDone: (v) => setW(i, end ? { end: v } : { start: v }) });
        const inner = <>
          {many ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, marginBottom: 8 }}><Icon name="shift" size={16} color={C.text} /><Txt v="med">{w.place.trim()}</Txt></View> : null}
          {days(w.days, (d) => setW(i, { days: d }))}
          {range(w.start, w.end, 'Starts', 'Ends', open)}
          <TimeHint a={w.start} b={w.end} noun="each shift" />
        </>;
        return many ? card(inner, i) : <View key={i}>{inner}</View>;
      })}
      <Txt v="small" style={{ marginHorizontal: 4 }}>{many ? 'No regular days at one place? Leave its days empty. ' : ''}You can still change a single week later, like a swap.</Txt>
    </>;
    foot = <><Btn label="Continue" arrow onPress={shifts} />{quiet("I don't have regular shifts", noShifts)}</>;
  } else if (step === 'classes') {
    // Add a class opens the add screen with Class picked. Saving comes back to this step, since set up stays open under it.
    const cs = classesNow(s), add = () => router.push('/edit?type=class');
    body = <>
      {head('Your classes', 'Add each course with its own days and times. You can do this later in Settings.')}
      {cs.length ? <>
        {cs.map((c) => {
          const k = c.color ? inkFor(c.color, C) : null;
          return <Row key={c.key} sq={<Sq icon="book" bg={k?.fill} color={k?.ink} />} title={c.title} sub={c.sub} onPress={() => router.push(`/edit?id=${(c.items.find((i) => i.repeat) || c.items[0]).id}`)} />;
        })}
        <Btn kind="light" icon="plus" label="Add another class" onPress={add} />
        <Txt v="small" style={{ marginHorizontal: 4, marginTop: 12 }}>{fmtH(weekMins(s, focusMon(s)) / 60)} of classes a week</Txt>
      </> : <>
        <Btn kind="light" icon="plus" label="Add a class" onPress={add} style={{ marginBottom: 12 }} />
        {googleAvailable() ? <Row icon="cal" title={s.gcal ? 'Google Calendar is connected' : 'Google Calendar'} sub={s.gcal ? 'Pick calendars any time in Settings' : 'Bring in your classes, shifts and deadlines'}
          onPress={() => router.push('/calendar')} /> : null}
        <Txt v="small" style={{ marginHorizontal: 4 }}>Classes count in your busy hours. They show in Your week under School.</Txt>
      </>}
    </>;
    foot = <><Btn label="Continue" arrow onPress={() => go('track')} />{cs.length ? null : quiet('Skip for now', () => go('track'))}</>;
  } else if (step === 'track') {
    body = <>
      {head('What do you want to keep an eye on?', 'Pick what you log when you check in. You can change this any time in Settings.')}
      <TrackRows value={track} onChange={setTrack} />
    </>;
    foot = <Btn label="Continue" arrow onPress={() => go('remind')} />;
  } else {
    const tg = (k: RemKey, title: string, sub: string) => <Row icon="clock" title={title} sub={sub} chev={false} onPress={() => togRem(k)} right={<Toggle value={rem[k]} onChange={() => togRem(k)} label={title} />} />;
    const timed = (k: 'sun' | 'mon', title: string, lead: string) => (
      <RemRow sq={<Sq icon="clock" />} title={title} lead={lead} onPress={() => togRem(k)} right={<Toggle value={rem[k]} onChange={() => togRem(k)} label={title} />}
        chip={<TimeChip time={times[k]} what={REM_TIMES[k].title} dim={!rem[k]} onPress={() => setPick({ ...REM_TIMES[k], value: times[k], onDone: (v) => setTimes((t) => ({ ...t, [k]: v })) })} />} />
    );
    body = <>
      {head('Reminders', 'A nudge to plan on Sunday evening, to check in each morning, and before things are due. You can change these any time.')}
      <RingsNote />
      <RemindHint s={s} always />
      {timed('sun', 'Sunday planning', 'Sundays at')}
      {timed('mon', 'Daily check-in', 'Every day at')}
      {tg('items', 'Deadlines and plans', 'A nudge before each one')}
      {CAN_RING ? <Txt v="small" style={{ marginHorizontal: 4 }}>{"We'll ask your phone for permission first."}</Txt> : null}
    </>;
    foot = <Btn label="Done" arrow onPress={done} />;
  }

  return (
    <Screen footer={foot} below={<TimePicker pick={pick} onClose={() => setPick(null)} />}>
      <Header title="Set up" onBack={back} />
      <View style={{ marginTop: 6 }}>{body}</View>
    </Screen>
  );
}
