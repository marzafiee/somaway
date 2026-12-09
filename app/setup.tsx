import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Chip, Chips, Field, Header, PickRow, Screen, Sec, TimeSheet, Toggle, Txt, Note } from '../src/ui/kit';
import { DAYS, durM, fmtH, type Day } from '../src/logic/dates';
import { finishSetup, update } from '../src/store';
import { askPermission } from '../src/notify';
import { useColors } from '../src/theme';

interface Place { place: string; sup: string; role: string; phone: string; days: Day[]; start: string; end: string }
const P0 = (): Place => ({ place: '', sup: '', role: '', phone: '', days: [], start: '12:00 PM', end: '4:30 PM' });

export default function Setup() {
  const C = useColors();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [places, setPlaces] = useState<Place[]>([P0()]);
  const [cls, setCls] = useState<{ days: Day[]; start: string; end: string }>({ days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: '8:00 AM', end: '11:00 AM' });
  const [noCls, setNoCls] = useState(false);
  const [rem, setRem] = useState({ sun: true, mon: true, pm: false, items: true, fc: true });
  const [times, setTimes] = useState({ sun: '7:00 PM', mon: '7:30 AM', pm: '3:00 PM' });
  const [pick, setPick] = useState<null | { title: string; value: string; set: (t: string) => void }>(null);

  const working = places.filter((p) => p.place.trim());
  const setP = (i: number, x: Partial<Place>) => setPlaces(places.map((p, k) => (k === i ? { ...p, ...x } : p)));
  const next = () => setStep(step === 1 && !working.length ? 3 : step + 1);
  const back = () => (step === 1 ? router.back() : setStep(step === 3 && !working.length ? 1 : step - 1));
  const done = async () => {
    const ok = rem.sun || rem.mon || rem.pm || rem.items ? await askPermission() : false;
    finishSetup({ name, places: working, classes: noCls || !cls.days.length ? null : cls, remind: rem, times });
    update((d) => { d.notifOK = ok; });
    router.replace('/home');
  };
  const days = (v: Day[], set: (d: Day[]) => void) => <Chips>{DAYS.map((d) => <Chip key={d} small label={d} on={v.includes(d)} onPress={() => set(v.includes(d) ? v.filter((x) => x !== d) : DAYS.filter((x) => v.includes(x) || x === d))} />)}</Chips>;
  const kick = <Txt v="kicker">Step {step} of 4</Txt>;

  let body: React.ReactNode, foot: React.ReactNode;
  if (step === 1) {
    body = <>
      {kick}<Txt v="h1" style={{ marginTop: 6 }}>About you</Txt>
      <Txt v="lead" style={{ marginBottom: 18 }}>We use this to write your messages. It stays on your phone.</Txt>
      <Field label="Your first name" value={name} onChange={setName} placeholder="e.g. Efua" />
      {places.map((p, i) => (
        <Card key={i} style={{ marginBottom: 12 }}>
          <Txt v="med" style={{ marginBottom: 10 }}>{i ? `Workplace ${i + 1}` : 'Where you work'}<Txt v="small"> · Optional</Txt></Txt>
          <Field label="Place" value={p.place} onChange={(t) => setP(i, { place: t })} placeholder="e.g. Ashesi Shop" />
          <Field label="Supervisor" opt value={p.sup} onChange={(t) => setP(i, { sup: t })} placeholder="e.g. Mrs. Boateng" />
          <Field label="Their role" opt value={p.role} onChange={(t) => setP(i, { role: t })} placeholder="e.g. Shift supervisor" />
          <Field label="Their WhatsApp number" opt value={p.phone} onChange={(t) => setP(i, { phone: t })} placeholder="e.g. 024 123 4567" keyboard="phone-pad" />
          {i ? <Btn kind="danger" small label="Remove" onPress={() => setPlaces(places.filter((_, k) => k !== i))} /> : null}
        </Card>
      ))}
      <Btn kind="light" icon="plus" label="Add another workplace" onPress={() => setPlaces([...places, P0()])} />
      <Txt v="small" style={{ marginTop: 12 }}>Not working yet, or not sure where? Leave it empty and add it later in Profile.</Txt>
    </>;
    foot = <Btn label="Continue" arrow disabled={!name.trim()} onPress={next} />;
  } else if (step === 2) {
    body = <>
      {kick}<Txt v="h1" style={{ marginTop: 6 }}>Your shifts</Txt>
      <Txt v="lead" style={{ marginBottom: 18 }}>Which days do you usually work at each place? We'll add them to every week.</Txt>
      {working.map((p) => {
        const i = places.indexOf(p), m = durM(p.start, p.end);
        return (
          <Card key={i} style={{ marginBottom: 12 }}>
            <Txt v="title" style={{ marginBottom: 10 }}>{p.place}</Txt>
            <Txt v="kicker" style={{ marginBottom: 8 }}>Days</Txt>
            {days(p.days, (d) => setP(i, { days: d }))}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <PickRow label="Starts" value={p.start} onPress={() => setPick({ title: 'Shift starts', value: p.start, set: (t) => setP(i, { start: t }) })} />
              <PickRow label="Ends" value={p.end} onPress={() => setPick({ title: 'Shift ends', value: p.end, set: (t) => setP(i, { end: t }) })} />
            </View>
            {m ? <Txt v="small" style={{ marginTop: 8 }}>{fmtH(m / 60)} each shift</Txt> : null}
          </Card>
        );
      })}
      <Txt v="small">No regular days at one place? Leave its days empty. You can still add a single shift later.</Txt>
    </>;
    foot = <><Btn label="Continue" arrow onPress={next} /><Btn kind="ghost" style={{ marginTop: 10 }} label="I don't have regular shifts" onPress={() => { setPlaces(places.map((p) => ({ ...p, days: [] }))); next(); }} /></>;
  } else if (step === 3) {
    const m = durM(cls.start, cls.end);
    body = <>
      {kick}<Txt v="h1" style={{ marginTop: 6 }}>Your classes</Txt>
      <Txt v="lead" style={{ marginBottom: 18 }}>Which days do you have classes? We'll count them in your busy hours.</Txt>
      <Card>
        <Txt v="kicker" style={{ marginBottom: 8 }}>Days</Txt>
        {days(cls.days, (d) => setCls({ ...cls, days: d }))}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
          <PickRow label="First class" value={cls.start} onPress={() => setPick({ title: 'First class', value: cls.start, set: (t) => setCls((c) => ({ ...c, start: t })) })} />
          <PickRow label="Last class ends" value={cls.end} onPress={() => setPick({ title: 'Last class ends', value: cls.end, set: (t) => setCls((c) => ({ ...c, end: t })) })} />
        </View>
        {m ? <Txt v="small" style={{ marginTop: 8 }}>{fmtH(m / 60)} of classes a day</Txt> : null}
      </Card>
      <Txt v="small" style={{ marginTop: 12 }}>Different times each day? Pick a usual day. You can change this later in Profile.</Txt>
    </>;
    foot = <><Btn label="Continue" arrow onPress={() => { setNoCls(false); next(); }} /><Btn kind="ghost" style={{ marginTop: 10 }} label="Skip for now" onPress={() => { setNoCls(true); next(); }} /></>;
  } else {
    const row = (k: keyof typeof rem, t: string, sub: string) => (
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 }}>
        <View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small">{sub}</Txt></View>
        <Toggle label={t} value={rem[k]} onChange={(v) => setRem({ ...rem, [k]: v })} />
      </View>
    );
    body = <>
      {kick}<Txt v="h1" style={{ marginTop: 6 }}>Reminders</Txt>
      <Txt v="lead" style={{ marginBottom: 18 }}>A nudge to plan on Sunday evening, to check in each morning, and before things are due. You can change these any time.</Txt>
      <Card>
        {row('sun', 'Sunday planning', `Sundays · ${times.sun}`)}
        {row('mon', 'Daily check-in', `Every day · ${times.mon}`)}
        {row('items', 'Deadlines and plans', 'A nudge before each one')}
      </Card>
      <Sec title="Times">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <PickRow label="Sunday planning" value={times.sun} onPress={() => setPick({ title: 'Sunday planning time', value: times.sun, set: (t) => setTimes((x) => ({ ...x, sun: t })) })} />
          <PickRow label="Check-in" value={times.mon} onPress={() => setPick({ title: 'Check-in time', value: times.mon, set: (t) => setTimes((x) => ({ ...x, mon: t })) })} />
        </View>
      </Sec>
      <Note icon="bell">We'll ask your phone for permission first.</Note>
    </>;
    foot = <Btn label="Done" onPress={done} />;
  }
  return (
    <Screen footer={foot}>
      <Header title="Set up" onBack={back} />
      {body}
      <TimeSheet visible={!!pick} title={pick?.title || ''} value={pick?.value} onClose={() => setPick(null)} onDone={(t) => pick?.set(t)}
        presets={pick?.title.includes('Sunday') ? ['6:00 PM', '7:00 PM', '8:00 PM'] : pick?.title.includes('Check-in') ? ['6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM'] : undefined} />
      <View style={{ height: 1, backgroundColor: C.bg }} />
    </Screen>
  );
}
