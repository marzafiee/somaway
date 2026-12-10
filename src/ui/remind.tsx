// The reminder switches and times, shared by Settings and the Reminders page.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useColors } from '../theme';
import { Row, Sq, TimeSheet, Toggle, Txt, toast } from './kit';
import { Icon } from './icons';
import { setRemind, setRemindTime } from '../store';
import { askPermission } from '../notify';
import type { State } from '../logic/types';

type RK = keyof State['remind'];
type TK = keyof State['times'];
const TIMES: Record<TK, [string, string[]]> = {
  sun: ['Sunday planning time', ['5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM']],
  mon: ['Check-in time', ['6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM']],
  pm: ['Afternoon check-in time', ['1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM']],
};

/** Turn a reminder on or off. Turning one on asks the phone first; if you say no, it stays off. */
export async function toggleRemind(s: State, k: RK, on: boolean) {
  if (!on) {
    setRemind(k, false, s.notifOK);
    if (k === 'pm') toast('Afternoon check-in is off');
    if (k === 'fc') toast('Off. SomaWay will ask when you open the app');
    return;
  }
  const ok = await askPermission();
  setRemind(k, true, ok);
  if (!ok) { toast('Okay, reminders stay off'); return; }
  if (k === 'pm') toast(`We will ask about your energy at ${s.times.pm}`);
  if (k === 'fc') toast('We will let you know about forecast changes');
}

export function RemindRows({ s }: { s: State }) {
  const C = useColors();
  const [tp, setTp] = useState<null | TK>(null);
  const row = (k: RK, icon: string, t: string, sub: string) => (
    <Row key={k} sq={<Sq icon={icon} />} title={t} sub={sub} chev={false} right={<Toggle label={t} value={s.remind[k]} onChange={(v) => toggleRemind(s, k, v)} />} />
  );
  const time = (k: TK) => (
    <View key={k} style={{ flex: 1 }}>
      <Txt v="kicker" style={{ marginBottom: 7 }}>{TIMES[k][0]}</Txt>
      <Pressable accessibilityRole="button" accessibilityLabel={`${TIMES[k][0]}, ${s.times[k]}`} onPress={() => setTp(k)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, opacity: pressed ? 0.8 : 1 })}>
        <Txt v="body" style={{ flex: 1 }}>{s.times[k]}</Txt>
        <Icon name="clock" size={17} color={C.muted} />
      </Pressable>
    </View>
  );
  return (
    <>
      {row('sun', 'clock', 'Sunday planning', `Sundays · ${s.times.sun}`)}
      {row('mon', 'clock', 'Daily check-in', `Every day · ${s.times.mon}`)}
      {row('pm', 'reset', 'Afternoon check-in', `Energy changed? A nudge at ${s.times.pm}`)}
      {row('fc', 'bell', 'Forecast suggestions', 'Notify me when SomaWay wants to change a day. Off: it asks when you open the app.')}
      {row('items', 'bell', 'Deadlines and plans', 'Pick the timing on each item')}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>{time('sun')}{time('mon')}</View>
      {s.remind.pm ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>{time('pm')}<View style={{ flex: 1 }} /></View> : null}
      <TimeSheet visible={!!tp} title={tp ? TIMES[tp][0] : ''} value={tp ? s.times[tp] : ''} presets={tp ? TIMES[tp][1] : []}
        onClose={() => setTp(null)} onDone={(t) => { if (t && tp) setRemindTime(tp, t); }} />
    </>
  );
}
