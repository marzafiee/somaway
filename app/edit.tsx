import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, Header, OwnChip, Round, Screen, Sec, Seg, Sheet, Toggle, Txt, toast } from '../src/ui/kit';
import { TimeField, TimePicker, type TimePick } from '../src/ui/time';
import { addDays, dLabel, dNum, durM, fmtH, FULL, localIso, wdOf, weekIsos, wkOf, wkRange, tkey } from '../src/logic/dates';
import { todayIso, TYPE_LABEL } from '../src/logic/forecast';
import { makeRemAt, remAt, remLabel, remsOf, REM_PRE } from '../src/logic/rems';
import { deleteItem, newSupId, saveItem, saveSup, useStore } from '../src/store';
import type { Item, ItemType, Rem } from '../src/logic/types';

const HINT: Record<string, string> = { shift: 'Shifts count the most toward your forecast.', deadline: 'Counts toward your forecast until you tick it off.', activity: 'Counts toward your forecast, a little less than a shift.', other: 'Counts a little toward your forecast.', rest: 'Rest makes a day a little lighter.' };
/** The reminders a new item starts with */
const defRems = (t: ItemType): Rem[] => (t === 'deadline' ? ['1d'] : t === 'shift' ? ['1h'] : []);

export default function Edit() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ id?: string; type?: string; iso?: string }>();
  const ti = todayIso(s);
  const old = p.id ? s.items.find((i) => i.id === +p.id!) : undefined;
  const [type, setType] = useState<ItemType>(old ? old.type : ((p.type as ItemType) || 'shift'));
  const places = useMemo(() => Array.from(new Set([...s.sups.map((x) => x.place), ...s.items.filter((i) => i.type === 'shift').map((i) => i.title)].filter(Boolean))), [s.sups, s.items]);
  const [f, setF] = useState<Item>(() => old ? { ...old, date: old.repeat && p.iso ? p.iso : old.date, rems: remsOf(old) } : {
    id: 0, type: (p.type as ItemType) || 'shift', title: (p.type || 'shift') === 'shift' ? places[0] || '' : '', date: p.iso && p.iso >= ti ? p.iso : ti,
    start: (p.type || 'shift') === 'shift' ? '12:00 PM' : '', end: (p.type || 'shift') === 'shift' ? '4:30 PM' : '', due: '', repeat: (p.type || 'shift') === 'shift',
    sup: s.sups[0]?.id, rems: defRems((p.type as ItemType) || 'shift'), course: '',
  });
  const [wk, setWk] = useState(wkOf(f.date));
  const [pick, setPick] = useState<TimePick | null>(null);
  const [scope, setScope] = useState<null | 'save' | 'delete'>(null);
  const [newSup, setNewSup] = useState(false), [sn, setSn] = useState(''), [sr, setSr] = useState('');
  const set = (x: Partial<Item>) => setF((o) => ({ ...o, ...x }));
  const rems = remsOf(f), noTime = !(type === 'deadline' ? f.due : f.start);
  const togRem = (r: Rem) => set({ rems: rems.includes(r) ? rems.filter((x) => x !== r) : [...rems, r] });
  const chType = (t: ItemType) => { setType(t); set({ type: t, repeat: t === 'shift' || t === 'activity' ? f.repeat : false, rems: defRems(t), title: t === 'shift' && !f.title ? places[0] || '' : f.title, start: t === 'deadline' ? '' : f.start, end: t === 'deadline' ? '' : f.end }); };
  const isRep = !!(old && old.repeat && p.iso);
  const m = durM(f.start, f.end);
  const bad = type !== 'deadline' && f.start && f.end && tkey(f.end)! <= tkey(f.start)! ? 'Ends before it starts. Overnight? Split it into two.' : '';
  const ok = !!f.title.trim() && !bad && (type !== 'shift' || (!!f.start && !!f.end));
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const doSave = (sc: 'all' | 'one') => {
    const it: Item = { ...f, type, title: f.title.trim(), repeat: type === 'deadline' ? false : f.repeat, rem: rems[0] || 'none' };
    if (old && old.repeat && sc === 'all' && wdOf(f.date) === wdOf(old.date)) it.date = old.date;   // keep the series start
    if (type !== 'deadline') { delete it.due; delete it.course; delete it.done; }
    if (type === 'deadline') { delete it.start; delete it.end; }
    if (type !== 'shift') delete it.sup;
    saveItem(it, sc, p.iso);
    toast(old ? 'Saved' : `${TYPE_LABEL[type]} added to ${FULL[wdOf(it.date)]}`);
    close();
  };
  const doDelete = (sc: 'all' | 'one') => { if (!old) return; deleteItem(old.id, sc, p.iso); toast(sc === 'one' ? `Removed from ${dLabel(p.iso!)}` : 'Deleted'); close(); };
  const pickRem = () => setPick({
    title: 'Remind me at', sub: f.title.trim() || undefined, value: '', presets: ['7:00 AM', '8:00 AM', '12:00 PM', '5:00 PM', '7:00 PM', '9:00 PM'],
    opts: [['day', 'On the day'], ['before', 'The day before']], soon: !s.demo && f.date === localIso(),
    onDone: (v, o) => { const r = makeRemAt(v, o === 'before'); setF((x) => (remsOf(x).includes(r) ? x : { ...x, rems: [...remsOf(x), r] })); },
  });
  const remHint = rems.length && !s.notifOK ? "Notifications are off, so these won't go off yet. Turn them on in Settings."
    : rems.length && !s.remind.items ? 'Reminders for deadlines and plans are off. Turn them on in Settings.'
    : noTime && rems.some((r) => ['start', '10m', '30m', '1h'].includes(r)) ? `No ${type === 'deadline' ? 'due' : 'start'} time yet, so reminders before it go off at 7 AM.` : 'Pick as many as you like.';
  const open = (k: 'start' | 'end' | 'due') => setPick({
    title: k === 'due' ? 'Due at' : k === 'start' ? 'Starts' : 'Ends', sub: f.title.trim() || undefined, value: f[k] || '', pair: k === 'end' ? f.start || undefined : undefined,
    presets: k, clearable: k === 'due' || type !== 'shift', noneLabel: k === 'due' ? 'No set time' : undefined, soon: k === 'due' && !s.demo && f.date === localIso(),
    onDone: (v) => set({ [k]: v }),
  });

  return (
    <Screen below={<TimePicker pick={pick} onClose={() => setPick(null)} />} footer={<>
      <Btn label="Save" disabled={!ok} onPress={() => (isRep ? setScope('save') : doSave('all'))} />
      {old ? <Btn kind="danger" style={{ marginTop: 6 }} label="Delete" onPress={() => (isRep ? setScope('delete') : doDelete('all'))} /> : null}
    </>}>
      <Header title={`${old ? 'Edit' : 'Add'} ${TYPE_LABEL[type].toLowerCase()}`} />
      {!old ? <Seg style={{ marginBottom: 16 }} options={[['shift', 'Shift'], ['deadline', 'Deadline'], ['activity', 'Activity'], ['other', 'Other']]} value={type === 'rest' ? 'other' : type} onChange={(t) => chType(t as ItemType)} /> : null}

      {type === 'shift' ? (
        <>
          <Field label="Place" value={f.title} onChange={(t) => set({ title: t })} placeholder="e.g. Ashesi Shop" />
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

      <Sec title="Date" style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Round icon="chevL" size={34} label="Earlier week" onPress={() => setWk(addDays(wk, -7))} />
          <Txt v="med" style={{ flex: 1, textAlign: 'center' }}>{wkRange(wk)}</Txt>
          <Round icon="chevR" size={34} label="Later week" onPress={() => setWk(addDays(wk, 7))} />
        </View>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          {weekIsos(wk).map((d) => { const on = d === f.date; return (
            <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => set({ date: d })} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface }}>
              <Txt v="small" color={on ? '#FFFFFF' : C.muted} style={{ fontSize: 12 }}>{wdOf(d)}</Txt>
              <Txt v="med" color={on ? '#FFFFFF' : d < ti ? C.muted : C.text}>{dNum(d)}</Txt>
            </Pressable>); })}
        </View>
        {isRep ? <Txt v="small" style={{ marginTop: 8 }}>Editing {dLabel(p.iso!)}. You'll pick this week only or every week when you save.</Txt> : null}
      </Sec>

      {type === 'deadline' ? (
        <Sec title="Due at"><TimeField label="Time" value={f.due || ''} placeholder="No set time" onPress={() => open('due')} style={{ marginBottom: 0 }} /></Sec>
      ) : (
        <Sec title={type === 'shift' ? 'Time' : 'Time · optional'}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TimeField label="Starts" value={f.start || ''} onPress={() => open('start')} style={{ marginBottom: 0 }} />
            <TimeField label="Ends" value={f.end || ''} onPress={() => open('end')} style={{ marginBottom: 0 }} />
          </View>
          {bad ? <Txt v="small" color={C.danger} style={{ marginTop: 6 }}>{bad}</Txt> : m ? <Txt v="small" style={{ marginTop: 6 }}>{fmtH(m / 60)}</Txt> : null}
        </Sec>
      )}
      {type !== 'deadline' ? <Sec title="Repeats"><Seg options={[['yes', 'Every week'], ['no', "Doesn't repeat"]]} value={f.repeat ? 'yes' : 'no'} onChange={(v) => set({ repeat: v === 'yes' })} /></Sec> : null}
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

      <Sheet visible={!!scope} onClose={() => setScope(null)} title={scope === 'delete' ? 'Delete which?' : 'Change which?'} sub={`${f.title || TYPE_LABEL[type]} repeats every ${FULL[wdOf(old?.date || f.date)]}.`}>
        <Btn label={`Just ${p.iso ? dLabel(p.iso) : 'this one'}`} onPress={() => { const sc = scope; setScope(null); sc === 'delete' ? doDelete('one') : doSave('one'); }} />
        <Btn kind="light" style={{ marginTop: 10 }} label={scope === 'delete' ? 'This and every week after' : 'Every week'} onPress={() => { const sc = scope; setScope(null); sc === 'delete' ? doDelete('all') : doSave('all'); }} />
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
