// "Reminders" on a day screen: what your phone reminds you about that day, each with its time as a chip.
import React from 'react';
import { Sq, Txt } from './kit';
import { ItemRemChip, LearnTimeChip, RemindHint, RemRow, SettingTimeChip, TipTimeChip } from './remtime';
import { RingsNote } from './notif';
import { FULL, wdOf } from '../logic/dates';
import { dayRems, type DayRem, type DayRemKind } from '../logic/remtime';
import { remNow } from '../logic/reminders';
import { todayIso } from '../logic/forecast';
import type { State } from '../logic/types';

const IC: Record<DayRemKind, string> = { sun: 'cal', mon: 'clock', pm: 'reset', storm: 'moon', fc: 'swap', item: 'bell', tip: 'sun', learn: 'book' };

function chip(s: State, r: DayRem): React.ReactNode {
  if (r.kind === 'sun' || r.kind === 'mon' || r.kind === 'pm') return <SettingTimeChip s={s} k={r.kind} />;
  const it = r.kind === 'item' ? s.items.find((i) => i.id === r.itemId) : undefined;
  if (it && r.on) return <ItemRemChip item={it} on={r.on} n={r.n} />;
  if (r.kind === 'tip' && r.tip) return <TipTimeChip s={s} k={r.tip} time={r.time} what={`Reminder for ${r.title}`} />;
  if (r.kind === 'learn' && r.learn) return <LearnTimeChip s={s} id={r.learn} time={r.time} what={r.title} />;
  return null;
}

export function DayReminders({ s, iso }: { s: State; iso: string }) {
  const list = dayRems(s, iso, remNow(s));
  if (!list.length) return null;
  return (
    <>
      <Txt v="sec" style={{ marginTop: 24, marginBottom: 4 }}>Reminders</Txt>
      <Txt v="small" style={{ marginBottom: 10 }}>{iso === todayIso(s) ? 'Still to come today.' : `What your phone reminds you about on ${FULL[wdOf(iso)]}.`}</Txt>
      <RingsNote />
      <RemindHint s={s} />
      {list.map((r) => {
        const c = chip(s, r);
        return <RemRow key={r.key} sq={<Sq icon={r.tip?.startsWith('night-') ? 'moon' : IC[r.kind]} />} title={r.title} sub={c ? r.sub : `${r.sub}. At ${r.time}`} lead={c ? 'At' : undefined} chip={c} />;
      })}
    </>
  );
}
