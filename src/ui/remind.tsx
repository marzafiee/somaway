// The reminder switches and times, shared by Settings and the Reminders page.
import React from 'react';
import { Row, Sq, Toggle, toast } from './kit';
import { RemindHint, RemRow, SettingTimeChip } from './remtime';
import { setRemind } from '../store';
import { askPermission } from '../notify';
import { REMS_OFF } from './notif';
import type { State } from '../logic/types';

type RK = keyof State['remind'];
type TK = keyof State['times'];
const ROWS: Record<TK, { icon: string; title: string; sub?: string; lead: string }> = {
  sun: { icon: 'clock', title: 'Sunday planning', lead: 'Sundays at' },
  mon: { icon: 'clock', title: 'Daily check-in', lead: 'Every day at' },
  pm: { icon: 'reset', title: 'Afternoon check-in', sub: 'Energy changed? A quick nudge to check in again.', lead: 'Every day at' },
};

/** Turn a reminder on or off. Turning one on asks the phone first; if you say no, it stays off. In a web browser it always stays off. */
export async function toggleRemind(s: State, k: RK, on: boolean) {
  if (!on) {
    setRemind(k, false, s.notifOK);
    if (k === 'pm') toast('Afternoon check-in is off');
    if (k === 'fc') toast('Off. SomaWay will ask when you open the app');
    return;
  }
  const ok = await askPermission();
  setRemind(k, true, ok);
  if (!ok) { toast(REMS_OFF); return; }
  if (k === 'pm') toast(`We will ask about your energy at ${s.times.pm}`);
  if (k === 'fc') toast('We will let you know about forecast changes');
}

/** One repeating reminder: its switch, and its time as a chip. demoSet goes to the chip. */
export function RemindRow({ s, k, demoSet }: { s: State; k: TK; demoSet?: boolean }) {
  const r = ROWS[k];
  return <RemRow sq={<Sq icon={r.icon} />} title={r.title} sub={r.sub} lead={r.lead} chip={<SettingTimeChip s={s} k={k} demoSet={demoSet} />}
    right={<Toggle label={r.title} value={s.remind[k]} onChange={(v) => toggleRemind(s, k, v)} />} />;
}

/** demoSet: in the demo, the time chips say DEMO_SET. Settings turns it on. */
export function RemindRows({ s, demoSet }: { s: State; demoSet?: boolean }) {
  const row = (k: RK, icon: string, t: string, sub: string) => (
    <Row key={k} sq={<Sq icon={icon} />} title={t} sub={sub} chev={false} right={<Toggle label={t} value={s.remind[k]} onChange={(v) => toggleRemind(s, k, v)} />} />
  );
  return (
    <>
      <RemindHint s={s} />
      <RemindRow s={s} k="sun" demoSet={demoSet} />
      <RemindRow s={s} k="mon" demoSet={demoSet} />
      <RemindRow s={s} k="pm" demoSet={demoSet} />
      {row('fc', 'bell', 'Forecast suggestions', 'Notify me when SomaWay wants to change a day. Off: it asks when you open the app.')}
      {row('items', 'bell', 'Deadlines and plans', 'Pick the timing on each item')}
    </>
  );
}
