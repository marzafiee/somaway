import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { PALETTES, useColors } from '../src/theme';
import { Btn, Card, Header, Row, Screen, Seg, Txt, Underlined, toast } from '../src/ui/kit';
import { Avatar } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { AppIcon } from '../src/ui/buddies';
import { RemindRows } from '../src/ui/remind';
import { NotifBanner, TestNotifButton } from '../src/ui/notif';
import { fmtH } from '../src/logic/dates';
import { stepSleepGoal } from '../src/logic/body';
import { aicName, fullName, unameOf } from '../src/logic/profile';
import { enterDemo, leaveDemo, replayFirstRun, setDemoDay, update, useStore } from '../src/store';
import { askDeleteData, askLogOut } from '../src/session';
import { googleAvailable } from '../src/google';
import { lastLine } from '../src/calendar';
import { DEMO_ON } from '../src/demo';
import type { DemoDay, Theme } from '../src/logic/types';
import { BuddyRow } from '../src/ui/tips';
import { TrackRows } from '../src/ui/track';
import { trackOf } from '../src/logic/track';

export default function Settings() {
  const s = useStore(), C = useColors();
  const cls = s.classes, un = unameOf(s), place = s.sups[0]?.place || 'Your profile';
  const sec = (t: string) => <Txt v="sec" style={{ marginTop: 26, marginBottom: 10 }}>{t}</Txt>;
  const see = (ic: string, t: string, sub: string, first?: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderColor: C.border }}>
      <View style={{ paddingTop: 2 }}><Icon name={ic} size={18} color={C.text} /></View>
      <View style={{ flex: 1 }}><Txt v="med">{t}</Txt><Txt v="small" style={{ marginTop: 2 }}>{sub}</Txt></View>
    </View>
  );
  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Settings</Txt>
      {sec('You')}
      <Row sq={<Avatar name={s.name} />} title={fullName(s)} sub={`${un ? '@' + un + ' · ' : ''}${place}`} onPress={() => router.push('/profile')} />
      <Row icon="book" title="Your classes" sub={cls ? `${cls.days.join(', ')} · ${cls.start}–${cls.end}` : 'Not added'} onPress={() => router.push('/profile')} />

      {sec('Appearance')}
      <Seg options={[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match phone']]} value={s.theme} onChange={(v) => update((d) => { d.theme = v as Theme; })} />
      <Row icon="palette" title="Theme" sub={PALETTES.find((p) => p.id === s.pal)?.name || 'Midnight'} onPress={() => router.push('/themes')} style={{ marginTop: 12 }} />
      <Row sq={<AppIcon size={40} />} title="App icon" sub={aicName(s.aic)} onPress={() => router.push('/themes')} />
      <BuddyRow />

      {sec('Reminders')}
      <NotifBanner style={{ marginBottom: 12 }} />
      <RemindRows s={s} demoSet />
      <Row icon="bell" title="Your reminders" sub="See what's coming up and try one" onPress={() => router.push('/reminders')} style={{ marginTop: 14 }} />
      <TestNotifButton style={{ marginTop: 10 }} />

      {googleAvailable() || s.gcal ? <>
        {sec('Calendar')}
        <Row icon="cal" title="Google Calendar" sub={s.gcal ? `Connected · ${lastLine(s.gcal.last)}` : 'Bring in your classes, shifts and deadlines'} onPress={() => router.push('/calendar')} />
      </> : null}

      {sec('Sleep')}
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Btn small kind="light" label="−" onPress={() => update((d) => { d.sleepGoal = stepSleepGoal(d.sleepGoal, -1); })} />
        <View style={{ flex: 1, alignItems: 'center' }}><Txt v="title">{fmtH(s.sleepGoal)}</Txt><Txt v="small">Your sleep goal</Txt></View>
        <Btn small kind="light" label="+" onPress={() => update((d) => { d.sleepGoal = stepSleepGoal(d.sleepGoal, 1); })} />
      </Card>

      {sec('What you track')}
      <TrackRows value={trackOf(s.track)} onChange={(t) => update((d) => { d.track = t; })} />

      {sec('Privacy')}
      {see('eye', 'Friends see', 'Only what you add to each moment.', true)}
      {see('lock', 'Supervisors see', 'Only messages you send.')}
      {see('home', 'About you', 'Your sleep, energy, check-ins and plans stay on this phone unless you choose to share them with people you pick.')}
      {see('people', 'Friends features', 'Finding friends and sharing moments go through our online server.')}
      <Underlined size={13.5} role="link" align="center" style={{ marginTop: 6 }} onPress={() => router.push('/privacy')}>How we keep it private</Underlined>

      {/* Development builds only (src/demo.ts) */}
      {DEMO_ON ? <>
        {sec('Demo')}
        {s.demo ? (
          <Card>
            <Txt v="med">You're in Efua's demo week</Txt>
            <Txt v="small" style={{ marginBottom: 10 }}>Jump to a day. This resets the demo to that day.</Txt>
            <Seg options={[['sun', 'Sun 22'], ['mon', 'Mon 23'], ['tue', 'Tue 24']]} value={s.demoDay} onChange={(d) => { setDemoDay(d as DemoDay); toast('Demo moved to ' + ({ sun: 'Sunday evening', mon: 'Monday morning', tue: 'Tuesday morning' } as Record<string, string>)[d]); router.replace('/home'); }} />
            <Btn kind="light" style={{ marginTop: 12 }} label="Leave the demo" onPress={() => { leaveDemo(); router.replace('/'); }} />
            <Btn kind="ghost" style={{ marginTop: 8 }} label="See the first run again" onPress={() => { replayFirstRun(); router.replace('/'); }} />
          </Card>
        ) : <Row icon="star" title="Try the demo week" sub="Efua's week, ready to explore. Your data stays safe." onPress={() => { enterDemo('sun'); router.replace('/home'); }} />}
      </> : null}

      {/* Log out first and the one that can't be undone last, at the very bottom */}
      {sec('Your data')}
      <Row icon="logout" title="Log out" sub="Your week stays saved on this phone" onPress={askLogOut} chev={false} />
      <Btn kind="danger" label="Delete all my data" onPress={askDeleteData} />
    </Screen>
  );
}
