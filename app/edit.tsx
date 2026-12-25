import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, Header, OwnChip, Screen, Sec, Seg, Sheet, Toggle, Txt, toast } from '../src/ui/kit';
import { TimeField, TimePicker, type TimePick } from '../src/ui/time';
import { DateField, WeekStrip } from '../src/ui/days';
import { andJ, DAYS, dLabel, durM, fmtH, FULL, wdOf, weekIsos, wkOf, tkey, type Day } from '../src/logic/dates';
import { todayIso, TYPE_LABEL } from '../src/logic/forecast';
import { makeRemAt, remAt, remLabel, remsOf, REM_PRE } from '../src/logic/rems';
import { nextOn, seriesOf, type Repeat } from '../src/logic/series';
import { deleteItem, newSupId, saveItem, saveSeries, saveSup, useStore } from '../src/store';
import { CAN_RING } from '../src/notify';
import { RINGS_IN_APP } from '../src/ui/notif';
import type { Item, ItemType, Rem } from '../src/logic/types';
import { SAMPLE_PLACE } from '../src/logic/sample';

const HINT: Record<string, string> = { shift: 'Shifts count the most toward your forecast.', deadline: 'Counts toward your forecast until you tick it off.', activity: 'Counts toward your forecast, a little less than a shift.', other: 'Counts a little toward your forecast.', rest: 'Rest makes a day a little lighter.' };
/** The reminders a new item starts with */
const defRems = (t: ItemType): Rem[] => (t === 'deadline' ? ['1d'] : t === 'shift' ? ['1h'] : []);

export default function Edit() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ id?: string; type?: string; iso?: string; start?: string; end?: string }>();
  const ti = todayIso(s);
  const old = p.id ? s.items.find((i) => i.id === +p.id!) : undefined;
  // a slot tapped on the Week grid brings its own times, and happens just that day
  const slot = !old && tkey(p.start) != null && tkey(p.end) != null;
  const [type, setType] = useState<ItemType>(old ? old.type : ((p.type as ItemType) || 'shift'));
  const places = useMemo(() => Array.from(new Set([...s.sups.map((x) => x.place), ...s.items.filter((i) => i.type === 'shift').map((i) => i.title)].filter(Boolean))), [s.sups, s.items]);
  const [f, setF] = useState<Item>(() => old ? { ...old, date: old.repeat && p.iso ? p.iso : old.date, rems: remsOf(old) } : {
    id: 0, type: (p.type as ItemType) || 'shift', title: (p.type || 'shift') === 'shift' ? places[0] || '' : '', date: p.iso && p.iso >= ti ? p.iso : ti,
    start: slot ? p.start : (p.type || 'shift') === 'shift' ? '12:00 PM' : '', end: slot ? p.end : (p.type || 'shift') === 'shift' ? '4:30 PM' : '', due: '', repeat: !slot && (p.type || 'shift') === 'shift',
    sup: s.sups[0]?.id, rems: defRems((p.type as ItemType) || 'shift'), course: '',
  });
  const [wk, setWk] = useState(wkOf(f.date));
  // every day this plan is on, one item each, and how they repeat
  const [mem] = useState(() => (old ? seriesOf(s.items, old, ti) : []));
  const rep0: Repeat = (old || f).repeat ? (old?.until ? 'until' : 'weekly') : 'once';
  const [wds, setWds] = useState<Day[]>(() => (mem.length ? mem.map((i) => wdOf(i.date)) : [wdOf(f.date)]));
  const [rep, setRep] = useState<Repeat>(rep0);
  const [until, setUntil] = useState(old?.until || ''), [uwk, setUwk] = useState<string | null>(null);
  const [per, setPer] = useState(() => mem.some((i) => i.start !== mem[0].start || i.end !== mem[0].end));
  const [tm, setTm] = useState<Partial<Record<Day, Pick<Item, 'start' | 'end'>>>>(() => Object.fromEntries(mem.map((i) => [wdOf(i.date), { start: i.start, end: i.end }])));
  const [pick, setPick] = useState<TimePick | null>(null);
  const [scope, setScope] = useState<null | 'save' | 'delete'>(null);
  const [newSup, setNewSup] = useState(false), [sn, setSn] = useState(''), [sr, setSr] = useState('');
  const set = (x: Partial<Item>) => setF((o) => ({ ...o, ...x }));
  const dl = type === 'deadline';
  const dates = dl ? [f.date] : weekIsos(wk).filter((d) => wds.includes(wdOf(d))), pd = per && dates.length > 1;
  const tOf = (d: string): Pick<Item, 'start' | 'end'> => (pd && tm[wdOf(d)]) || f;
  const days = dates.map((iso) => ({ iso, start: tOf(iso).start || '', end: tOf(iso).end || '' }));
  // new weekly days that already passed start the week after
  const from = wk > ti ? wk : ti, known = mem.map((i) => wdOf(i.date));
  const starts = rep === 'once' ? dates : dates.map((d) => (known.includes(wdOf(d)) ? d : nextOn(d, from)));
  const first = [...starts].sort()[0] || ti, late = starts.some((d, k) => d !== dates[k]);
  const togDay = (d: string) => { const w = wdOf(d); if (!wds.includes(w)) set({ date: d }); setWds((x) => DAYS.filter((y) => (y === w ? !x.includes(y) : x.includes(y)))); };
  const rems = remsOf(f), noTime = dl ? !f.due : days.some((d) => !d.start);
  const togRem = (r: Rem) => set({ rems: rems.includes(r) ? rems.filter((x) => x !== r) : [...rems, r] });
  const chType = (t: ItemType) => { setType(t); if (t !== 'shift' && t !== 'activity') setRep('once'); set({ type: t, rems: defRems(t), title: t === 'shift' && !f.title ? places[0] || '' : f.title, start: t === 'deadline' ? '' : f.start, end: t === 'deadline' ? '' : f.end }); };
  // a plan on more than one day, or a weekly one opened from a day, asks which days to change
  const multi = mem.length > 1, askDel = !!old && !dl && (multi || (!!old.repeat && !!p.iso));
  const same = rep === rep0 && until === (old?.until || '') && wds.join() === known.join() && (!!old?.repeat || wk === wkOf(old?.date || wk));
  const askSave = askDel && same, justL = old?.repeat && !p.iso ? `Just ${FULL[wdOf(old.date)]}s` : 'Just this day';
  const m = pd ? null : durM(f.start, f.end);
  const badD = dl ? undefined : days.find((d) => d.start && d.end && tkey(d.end)! <= tkey(d.start)!);
  const bad = badD ? `Ends before it starts${pd ? ` on ${FULL[wdOf(badD.iso)]}` : ''}. Overnight? Split it into two.` : '';
  const badU = !dl && rep === 'until' ? (!until ? 'Pick the last day.' : until < first ? 'The last day is before it starts.' : '') : '';
  const ok = !!f.title.trim() && !bad && !badU && dates.length > 0 && (type !== 'shift' || days.every((d) => d.start && d.end));
  const sum = !dates.length ? 'Pick at least one day.' : badU || (rep === 'once' ? `${andJ(dates.map(dLabel))}.`
    : `Every ${andJ(wds.map((d) => FULL[d]))}${late ? `, from ${dLabel(first)}` : ''}${rep === 'until' ? ` until ${dLabel(until)}` : ''}.`);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const doSave = (sc: 'all' | 'one') => {
    const it: Item = { ...f, type, title: f.title.trim(), repeat: !dl && rep !== 'once', until: !dl && rep === 'until' ? until : undefined, rem: rems[0] || 'none' };
    if (!dl) { delete it.due; delete it.course; delete it.done; }
    if (dl) { delete it.start; delete it.end; }
    if (type !== 'shift') delete it.sup;
    if (dl) saveItem(it);
    else if (old && sc === 'one') {
      // just the day you opened: a weekly one gets a one-off copy on that date
      const d0 = old.repeat && p.iso ? p.iso : old.date;
      saveItem({ ...it, date: d0, start: tOf(d0).start, end: tOf(d0).end }, old.repeat && p.iso ? 'one' : 'all', p.iso);
    } else {
      const out = saveSeries({ base: it, days, repeat: rep, until, from, ids: mem.map((i) => i.id) });
      if (!old) { toast(`${TYPE_LABEL[type]} added to ${andJ(DAYS.filter((w) => out.some((i) => wdOf(i.date) === w)).map((w) => FULL[w]))}`); close(); return; }
    }
    toast(old ? 'Saved' : `${TYPE_LABEL[type]} added to ${FULL[wdOf(it.date)]}`);
    close();
  };
  const doDelete = (sc: 'all' | 'one') => {
    if (!old) return;
    if (sc === 'all' && multi) mem.forEach((i) => deleteItem(i.id, 'all', p.iso));
    else deleteItem(old.id, old.repeat && p.iso ? sc : 'all', p.iso);
    toast(sc === 'one' && old.repeat && p.iso ? `Removed from ${dLabel(p.iso)}` : 'Deleted');
    close();
  };
  const pickRem = () => setPick({
    title: 'Remind me at', sub: f.title.trim() || undefined, value: '', presets: ['7:00 AM', '8:00 AM', '12:00 PM', '5:00 PM', '7:00 PM', '9:00 PM'],
    opts: [['day', 'On the day'], ['before', 'The day before']], soon: !s.demo && dates.includes(ti),
    onDone: (v, o) => { const r = makeRemAt(v, o === 'before'); setF((x) => (remsOf(x).includes(r) ? x : { ...x, rems: [...remsOf(x), r] })); },
  });
  const remHint = rems.length && !CAN_RING ? `${RINGS_IN_APP}. They still save with your plan.`
    : rems.length && !s.notifOK ? "Notifications are off, so these won't go off yet. Turn them on in Settings."
    : rems.length && !s.remind.items ? 'Reminders for deadlines and plans are off. Turn them on in Settings.'
    : noTime && rems.some((r) => ['start', '10m', '30m', '1h'].includes(r)) ? `No ${type === 'deadline' ? 'due' : 'start'} time yet, so reminders before it go off at 7 AM.` : 'Pick as many as you like.';
  /** Opens the clock for a time. With `d`, for that day only. */
  const open = (k: 'start' | 'end' | 'due', d?: string) => {
    const cur = d ? tOf(d) : f, w = d ? wdOf(d) : undefined;
    setPick({
      title: `${k === 'due' ? 'Due at' : k === 'start' ? 'Starts' : 'Ends'}${w ? ` on ${FULL[w]}` : ''}`, sub: f.title.trim() || undefined, value: (k === 'due' ? f.due : cur[k]) || '',
      pair: k === 'end' ? cur.start || undefined : undefined, presets: k, clearable: k === 'due' || type !== 'shift', noneLabel: k === 'due' ? 'No set time' : undefined,
      soon: k === 'due' && !s.demo && f.date === ti,
      onDone: (v) => (w ? setTm((x) => ({ ...x, [w]: { start: cur.start, end: cur.end, [k]: v } })) : set({ [k]: v })),
    });
  };
  const pair = (d?: string) => (
    <View key={d} style={{ flexDirection: 'row', gap: 10, marginTop: d ? 10 : 0 }}>
      <TimeField label={d ? `${FULL[wdOf(d)]} starts` : 'Starts'} value={(d ? tOf(d) : f).start || ''} onPress={() => open('start', d)} style={{ marginBottom: 0 }} />
      <TimeField label={d ? `${FULL[wdOf(d)]} ends` : 'Ends'} value={(d ? tOf(d) : f).end || ''} onPress={() => open('end', d)} style={{ marginBottom: 0 }} />
    </View>
  );

  return (
    <Screen below={<TimePicker pick={pick} onClose={() => setPick(null)} />} footer={<>
      <Btn label="Save" disabled={!ok} onPress={() => (askSave ? setScope('save') : doSave('all'))} />
      {old ? <Btn kind="danger" style={{ marginTop: 6 }} label="Delete" onPress={() => (askDel ? setScope('delete') : doDelete('all'))} /> : null}
    </>}>
      <Header title={`${old ? 'Edit' : 'Add'} ${TYPE_LABEL[type].toLowerCase()}`} />
      {!old ? <Seg scroll style={{ marginBottom: 16 }} options={[['shift', 'Shift'], ['deadline', 'Deadline'], ['activity', 'Activity'], ['other', 'Other']]} value={type === 'rest' ? 'other' : type} onChange={(t) => chType(t as ItemType)} /> : null}

      {type === 'shift' ? (
        <>
          <Field label="Place" value={f.title} onChange={(t) => set({ title: t })} placeholder={`e.g. ${SAMPLE_PLACE}`} />
          {places.length > 1 || (places.length === 1 && places[0] !== f.title) ? <Chips style={{ marginTop: -6, marginBottom: 8 }}>{places.map((x) => <Chip key={x} small label={x} on={f.title === x} onPress={() => set({ title: x })} />)}</Chips> : null}
          <Txt v="kicker" style={{ marginBottom: 8 }}>Supervisor</Txt>
          <Chips>
            {s.sups.map((x) => <Chip key={x.id} label={x.name} on={f.sup === x.id} onPress={() => set({ sup: f.sup === x.id ? undefined : x.id })} />)}
            <Chip label="New" icon="plus" onPress={() => { setSn(''); setSr(''); setNewSup(true); }} />
          </Chips>
          <Txt v="small" style={{ marginBottom: 10 }}>We'll address messages about this shift to them.</Txt>
        </>
      ) : (
        <Field label="Name" value={f.title} onChange={(t) => set({ title: t })} placeholder={type === 'deadline' ? 'e.g. Statistics quiz' : type === 'activity' ? 'e.g. Choir rehearsal' : 'e.g. Hall meeting'} />
      )}
      {type === 'deadline' ? (
        <>
          <Txt v="kicker" style={{ marginBottom: 8 }}>Course<Txt v="small"> · Optional</Txt></Txt>
          <Chips>{s.courses.map((c) => <Chip key={c} label={c} on={f.course === c} onPress={() => set({ course: f.course === c ? '' : c })} />)}{f.course && !s.courses.includes(f.course) ? <Chip label={f.course} on /> : null}<OwnChip label="Add course" placeholder="e.g. Statistics" onAdd={(c) => set({ course: c })} /></Chips>
        </>
      ) : null}

      <Sec title={dl ? 'Date' : 'Days'} style={{ marginTop: 10 }}>
        <WeekStrip wk={wk} onWeek={setWk} past={ti} on={(d) => (dl ? d === f.date : wds.includes(wdOf(d)))} onPress={(d) => (dl ? set({ date: d }) : togDay(d))} />
        {!dl ? <Txt v="small" style={{ marginTop: 8 }}>{askDel ? `${old?.repeat && p.iso ? `Editing ${dLabel(p.iso)}. ` : ''}${same ? `When you save, you'll pick ${justL.replace('Just', 'just')} or all of them.` : 'Changing the days or how it repeats changes all of them.'}` : 'Tap every day it happens.'}</Txt> : null}
      </Sec>

      {dl ? (
        <Sec title="Due at"><TimeField label="Time" value={f.due || ''} placeholder="No set time" onPress={() => open('due')} style={{ marginBottom: 0 }} /></Sec>
      ) : (
        <Sec title={type === 'shift' ? 'Time' : 'Time · optional'}>
          {pd ? dates.map((d) => pair(d)) : pair()}
          {bad ? <Txt v="small" color={C.danger} style={{ marginTop: 6 }}>{bad}</Txt> : m ? <Txt v="small" style={{ marginTop: 6 }}>{fmtH(m / 60)}</Txt> : null}
          {dates.length > 1 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              <Txt v="med" style={{ flex: 1 }}>Different time each day</Txt>
              <Toggle label="Different time each day" value={per} onChange={setPer} />
            </View>
          ) : null}
        </Sec>
      )}
      {!dl ? (
        <Sec title="Repeats">
          <Seg scroll options={[['once', dates.length > 1 ? 'Just these days' : 'Just this day'], ['weekly', 'Every week'], ['until', 'Until a date']]} value={rep}
            onChange={(v) => { setRep(v); if (v === 'until' && !until) setUwk(wkOf(first)); }} />
          {rep === 'until' ? <View style={{ marginTop: 10 }}><DateField label="Until" value={until} placeholder="Pick the last day" onPress={() => setUwk(wkOf(until || first))} /></View> : null}
          <Txt v="small" color={badU || !dates.length ? C.danger : undefined} style={{ marginTop: 8 }}>{sum}</Txt>
        </Sec>
      ) : null}
      <Sec title="Remind me">
        <Chips>
          <Chip small label="None" on={!rems.length} onPress={() => set({ rems: [] })} />
          {[...REM_PRE, ...rems.filter((r) => !REM_PRE.includes(r) && !remAt(r))].map((r) => <Chip key={r} small label={remLabel(r, type)} on={rems.includes(r)} onPress={() => togRem(r)} />)}
          {rems.filter((r) => remAt(r)).map((r) => <Chip key={r} small icon="x" label={remLabel(r, type)} a11y={`Remove the reminder at ${remLabel(r, type)}`} on onPress={() => togRem(r)} />)}
          <Chip small icon="plus" label="Pick a time" a11y="Add a reminder at a time you pick" onPress={pickRem} />
        </Chips>
        <Txt v="small">{remHint}</Txt>
      </Sec>
      {type === 'deadline' && old ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <View style={{ flex: 1 }}><Txt v="med">Done</Txt><Txt v="small">Done deadlines stop counting toward your forecast.</Txt></View>
          <Toggle label="Done" value={!!f.done} onChange={(v) => set({ done: v })} />
        </Card>
      ) : null}
      <Txt v="small" style={{ marginTop: 12 }}>{HINT[type]}</Txt>

      <Sheet visible={!!scope} onClose={() => setScope(null)} title={scope === 'delete' ? 'Delete which?' : 'Change which?'}
        sub={old?.repeat ? `${f.title.trim() || TYPE_LABEL[type]} repeats every ${andJ(mem.map((i) => FULL[wdOf(i.date)]))}.${scope === 'delete' && p.iso ? ' Earlier weeks stay as they were.' : ''}` : `${f.title.trim() || TYPE_LABEL[type]} is on ${andJ(mem.map((i) => dLabel(i.date)))}.`}>
        <Btn label={justL} onPress={() => { const sc = scope; setScope(null); if (sc === 'delete') doDelete('one'); else doSave('one'); }} />
        <Btn kind="light" style={{ marginTop: 10 }} label="All of them" onPress={() => { const sc = scope; setScope(null); if (sc === 'delete') doDelete('all'); else doSave('all'); }} />
      </Sheet>
      <Sheet visible={!!uwk} onClose={() => setUwk(null)} title="Repeat until" sub="Pick the last day it happens.">
        {uwk ? <WeekStrip wk={uwk} onWeek={setUwk} past={ti} min={first} on={(d) => d === until} onPress={(d) => { setUntil(d); setUwk(null); }} /> : null}
      </Sheet>
      <Sheet visible={newSup} onClose={() => setNewSup(false)} title="Add supervisor">
        <Field label="Name" value={sn} onChange={setSn} placeholder="e.g. Mrs. Boateng" />
        <Field label="Role" opt value={sr} onChange={setSr} placeholder="e.g. Shift supervisor" />
        <Btn label="Save" disabled={!sn.trim()} onPress={() => { const id = newSupId(s); saveSup({ id, name: sn.trim(), role: sr.trim() || 'Supervisor', place: f.title.trim(), phone: '', pr: 'they', ob: 'them' }); set({ sup: id }); setNewSup(false); }} />
        <Txt v="small" style={{ marginTop: 10 }}>Add their WhatsApp number later in Profile, so messages open straight in their chat.</Txt>
      </Sheet>
    </Screen>
  );
}

