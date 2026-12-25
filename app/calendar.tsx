// Google Calendar (#17): connect, pick which calendars to bring in and what they hold, refresh, disconnect.
import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useColors } from '../src/theme';
import { Btn, Header, Note, Row, Screen, Sec, Seg, Sq, Toggle, Txt, toast } from '../src/ui/kit';
import { useStore } from '../src/store';
import { googleAvailable } from '../src/google';
import { AGAIN, connectCalendar, disconnectCalendar, lastLine, refreshCalendar, setCalKind, setCalOn, type CalResult } from '../src/calendar';
import { gcalCount } from '../src/logic/gcal';
import type { GcalKind } from '../src/logic/types';

const KINDS: [GcalKind, string][] = [['activity', 'Activities'], ['shift', 'Shifts'], ['deadline', 'Deadlines'], ['class', 'Classes']];

export default function Calendar() {
  const s = useStore(), C = useColors(), g = s.gcal;
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<CalResult>, done: string) => {
    setBusy(true);
    const r = await f();
    setBusy(false);
    if (r.ok) toast(done); else if (r.msg) toast(r.msg);
  };
  const connect = () => run(connectCalendar, 'Connected. Pick the calendars to bring in.');
  const off = async (keep: boolean) => { await disconnectCalendar(keep); toast('Google Calendar is disconnected'); };
  const disconnect = () => Alert.alert('Disconnect Google Calendar?', 'SomaWay stops reading your calendar and signs out of Google on this phone. Keep the events from Google in your week as your own plans, or remove them.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove them', style: 'destructive', onPress: () => off(false) },
    { text: 'Keep them', onPress: () => off(true) },
  ]);

  let body: React.ReactNode;
  if (s.demo) body = <Note icon="info">Leave the demo to connect your own calendar.</Note>;
  else if (!g) {
    body = <>
      <Txt v="body" style={{ marginTop: 8 }}>Bring in your classes, shifts and deadlines so you don't type them twice.</Txt>
      <Sec title="What SomaWay reads">
        <Row icon="cal" title="Your calendar names and colours" />
        <Row icon="clock" title="Each event's name, day, times and colour" />
        <Row icon="lock" title="Nothing else" sub="No descriptions, places or guests. SomaWay never changes your Google Calendar." />
      </Sec>
      {googleAvailable()
        ? <Btn label={busy ? 'Connecting' : 'Connect Google Calendar'} arrow disabled={busy} onPress={connect} />
        : <Note icon="info">Google Calendar works in the installed app. Expo Go can't open Google.</Note>}
      <Note>The copies stay on this phone. You can disconnect any time.</Note>
    </>;
  } else {
    body = <>
      <Txt v="small" style={{ marginTop: 8 }}>{s.google ? `${s.google.email} · ` : ''}{lastLine(g.last)}</Txt>
      {g.err ? <Note icon="info">{g.err}</Note> : null}
      <Sec title="Calendars to bring in">
        {g.cals.length ? g.cals.map((c) => (
          <View key={c.id} style={{ marginBottom: 6 }}>
            <Row sq={<Sq><View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c.color || C.primary }} /></Sq>} title={c.name}
              sub={c.on ? `${gcalCount(s, c.id)} in your week` : 'Off'} right={<Toggle value={c.on} onChange={(v) => setCalOn(c.id, v)} label={`Bring in ${c.name}`} />} />
            {c.on ? <Seg scroll options={KINDS} value={c.kind} onChange={(k) => setCalKind(c.id, k)} style={{ marginBottom: 8 }} /> : null}
          </View>
        )) : <Txt v="small">This Google account has no calendars to bring in.</Txt>}
      </Sec>
      {g.err === AGAIN
        ? <Btn label={busy ? 'Connecting' : 'Connect again'} disabled={busy} onPress={connect} />
        : <Btn kind="light" label={busy ? 'Refreshing' : 'Refresh now'} disabled={busy} onPress={() => run(refreshCalendar, "You're up to date")} />}
      <Note icon="info">Events from Google show in your week like your own plans. When an event changes in Google, your edits to it here go back to Google's version. Your reminder and a colour you picked stay, and an event you delete here stays deleted. Turning a calendar off takes its events out of your week, and changing what it holds brings them in again. SomaWay never changes your Google Calendar.</Note>
      <Btn kind="danger" label="Disconnect Google Calendar" onPress={disconnect} style={{ marginTop: 20 }} />
    </>;
  }
  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Google Calendar</Txt>
      {body}
    </Screen>
  );
}
