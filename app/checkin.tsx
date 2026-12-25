import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { F, useColors } from '../src/theme';
import { Btn, Card, Chips, Field, Header, OwnChip, Row, Screen, TimeSheet, Txt, Underlined, toast } from '../src/ui/kit';
import { WhichDay } from '../src/ui/pastday';
import { EnergyPick } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { addDays, dLabel, fmtH, fmtSl, nowT } from '../src/logic/dates';
import { DEMO_CLOCK, DEMO_SLEEP } from '../src/logic/demo';
import { fc, todayIso } from '../src/logic/forecast';
import { bodyOf, entsOf, FW, TAGS } from '../src/logic/body';
import { dayName, NAPS, RESTED, timeSub, withNap } from '../src/logic/checkin';
import { dayWater, glasses, minLabel, MOVE_MIN, MOVES, stepWater, tagList, trackOf, tracked } from '../src/logic/track';
import { deleteCheckin, getState, saveCheckin, setNapRested, useStore } from '../src/store';
import { confirm } from '../src/confirm';

/** A heading like "How do you feel? Pick any" */
function H({ t, hint, first }: { t: string; hint?: string; first?: boolean }) {
  return <Txt v="sec" style={{ fontFamily: F.body, fontSize: 18, lineHeight: 23, marginTop: first ? 18 : 26, marginBottom: 10 }}>{t}{hint ? <Txt v="small" style={{ fontSize: 15 }}> {hint}</Txt> : null}</Txt>;
}
/** A chip with a tick box. `wide` makes the two-column tiles under "Anything going on?" */
function Check({ label, on, onPress, wide }: { label: string; on: boolean; onPress: () => void; wide?: boolean }) {
  const C = useColors(), fg = on ? C.onPrimary : C.text;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: wide ? 12 : 8, minHeight: wide ? 50 : 40, paddingHorizontal: wide ? 14 : 13, borderRadius: wide ? 14 : 100, borderWidth: 1,
        borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, marginBottom: 8, opacity: pressed ? 0.8 : 1, ...(wide ? { width: '48.5%' as const } : { marginRight: 7 }) })}>
      <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: on ? 0 : 1.5, borderColor: C.muted, backgroundColor: on ? '#FFFFFF' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Icon name="check" size={13} color={C.primary} /> : null}
      </View>
      <Text style={{ fontFamily: wide ? F.body : F.med, fontSize: wide ? 15.5 : 14, color: fg, flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

/** `?pick=1` asks which day first (Today, Yesterday or another day), then opens the check-in for that day */
export default function Checkin() {
  const s = useStore();
  const p = useLocalSearchParams<{ iso?: string; pick?: string }>();
  const ti = todayIso(s), y = addDays(ti, -1);
  const [day, setDay] = useState<string | null>(null), [which, setWhich] = useState(false);
  if (!p.pick || p.iso || day) return <CheckinForm key={day || ''} day={day || undefined} />;
  return (
    <Screen>
      <Header title="Which day?" />
      <Txt v="lead" style={{ marginTop: 4, marginBottom: 14 }}>Pick the day you want to add.</Txt>
      <Row icon="sun" title="Today" sub={dLabel(ti)} onPress={() => setDay(ti)} />
      <Row icon="moon" title="Yesterday" sub={dLabel(y)} onPress={() => setDay(y)} />
      <Row icon="cal" title="Other day" sub="Pick from the last few weeks" onPress={() => setWhich(true)} />
      <WhichDay visible={which} ti={ti} onPick={(iso) => { setWhich(false); setDay(iso); }} onClose={() => setWhich(false)} />
    </Screen>
  );
}

function CheckinForm({ day }: { day?: string }) {
  const s = useStore(), C = useColors(), tr = trackOf(s.track);
  const p = useLocalSearchParams<{ iso?: string; idx?: string; again?: string; en?: string }>();
  const ti = todayIso(s);
  const iso = day || p.iso || ti;
  const b = bodyOf(s, iso), E = entsOf(b);
  const other = iso !== ti;
  // an earlier day that has a check-in opens it, so sleep, tags and a note go with that day's energy
  const editIdx = p.idx != null && E[+p.idx] ? +p.idx : other && E.length ? E.length - 1 : null;
  const ed = editIdx != null ? E[editIdx] : null;
  const again = editIdx == null && iso === ti && E.length > 0;
  const firstOfDay = editIdx === 0 || (editIdx == null && E.length === 0), askSleep = firstOfDay || other;
  const [en, setEn] = useState<number | null>(ed ? ed.en : p.en != null ? +p.en : null);
  const [fw, setFw] = useState<string[]>(ed ? ed.fw : []);
  const [tg, setTg] = useState<string[]>(ed ? ed.tg : []);
  const [note, setNote] = useState(ed ? ed.note : '');
  const [t, setT] = useState(ed && ed.t ? ed.t : s.demo ? (again ? '2:00 PM' : DEMO_CLOCK[s.demoDay]) : nowT());
  const [t0] = useState(t); // the time the page opened with, so a new check-in says "Now" until you change it
  const [sl, setSl] = useState<number>(b && b.sl != null ? b.sl : s.demo && iso === ti ? DEMO_SLEEP[s.demoDay] : s.sleepGoal);
  const [nap, setNap] = useState<number | null>(s.naps && s.naps[iso] != null ? s.naps[iso] : null), [napOpen, setNapOpen] = useState(false);
  const [rested, setRested] = useState<number | null>(s.rested && s.rested[iso] != null ? s.rested[iso] : null);
  const [tp, setTp] = useState(false);
  const [mv, setMv] = useState(ed && ed.mv ? ed.mv : null);
  // a new check-in starts from the glasses saved earlier that day, since each one counts the day so far
  const [wa, setWa] = useState<number | null>(ed ? ed.wa ?? null : dayWater(b));
  const words = [...FW, ...s.myWords.filter((w) => !FW.includes(w)), ...fw.filter((w) => !FW.includes(w) && !s.myWords.includes(w))];
  const tags = tagList([...TAGS, ...s.myTags.filter((w) => !TAGS.includes(w)), ...tg.filter((w) => !TAGS.includes(w) && !s.myTags.includes(w))], tr, tg);
  const tog = (a: string[], set: (x: string[]) => void, w: string) => set(a.includes(w) ? a.filter((x) => x !== w) : [...a, w]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const save = () => {
    if (en == null) return;
    const w0 = fc(s, ti);
    saveCheckin({ iso, idx: editIdx ?? undefined, t: other ? (ed ? ed.t : '') : t, en, fw, tg, note: note.trim(), sl: askSleep ? Math.round(sl * 60) / 60 : null, ...tracked(tr, mv, wa, ed) });
    if (askSleep) setNapRested(iso, nap, rested);
    const w1 = fc(getState(), ti);
    toast(other ? `Saved for ${dayName(ti, iso)}` : w1 !== w0 ? `Saved. Today went from ${w0} to ${w1}` : editIdx != null ? 'Changes saved' : again ? `Check-in added for ${t}` : 'Check-in saved');
    close();
  };
  const del = () => confirm('Delete this check-in?', 'This cannot be undone.', 'Delete', () => { deleteCheckin(iso, editIdx as number); toast('Check-in deleted'); close(); });
  const title = other ? `How was ${dayName(ti, iso)}?` : again ? "How's your body now?" : "How's your body doing?";
  const step = (d: number) => setSl(Math.max(0, Math.min(14, Math.round((sl + d) * 4) / 4)));
  const pm = (ic: 'minus' | 'plus', l: string, d: number, go: (d: number) => void = step) => (
    <Pressable accessibilityRole="button" accessibilityLabel={l} onPress={() => go(d)} style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 14, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}><Icon name={ic} size={22} color={C.tintText} /></Pressable>
  );

  return (
    <Screen footer={<>
      <Btn arrow label={other ? `Save for ${dayName(ti, iso)}` : editIdx != null ? 'Save changes' : again ? 'Add check-in' : 'Done'} disabled={en == null} onPress={save} />
      {editIdx != null ? <Btn kind="danger" style={{ marginTop: 6 }} label="Delete this check-in" onPress={del} /> : null}
    </>}>
      <Header title="Check-in" />
      <Txt v="kicker">{dLabel(iso)}{again ? ` · Check-in ${E.length + 1} of ${E.length + 1}` : editIdx != null && E.length > 1 ? ` · Check-in ${editIdx + 1} of ${E.length}` : ''}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{title}</Txt>

      {/* Every check-in for today has a time you can change. Past days don't keep one. */}
      {!other ? <Row icon="clock" title="Check-in time" sub={timeSub(editIdx == null, t !== t0)} right={<Txt v="med">{t}</Txt>} onPress={() => setTp(true)} style={{ marginTop: 18, marginBottom: 0 }} /> : null}

      <H t="Energy" first={other} />
      <EnergyPick value={en} onPick={setEn} />

      {tr.mood ? <>
        <H t="How do you feel?" hint="Pick any" />
        <Chips>{words.map((w) => <Check key={w} label={w} on={fw.includes(w)} onPress={() => tog(fw, setFw, w)} />)}<OwnChip label="Your word" placeholder="e.g. Hopeful" onAdd={(w) => { if (!fw.includes(w)) setFw([...fw, w]); }} /></Chips>
      </> : null}

      {askSleep ? (
        <Card style={{ marginTop: 24, padding: 18 }}>
          <Txt v="kicker">{other ? 'Sleep the night before' : 'Sleep last night'}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            {pm('minus', 'Less sleep', -0.25)}
            <Txt v="big" style={{ flex: 1, textAlign: 'center', fontFamily: F.body, letterSpacing: -0.5 }}>{fmtSl(Math.round(sl * 60))}</Txt>
            {pm('plus', 'More sleep', 0.25)}
          </View>
          {napOpen || nap != null ? (
            <View style={{ marginTop: 14 }}>
              <Txt v="small" style={{ marginBottom: 8 }}>{nap != null ? `With your nap: ${fmtSl(withNap(sl, nap))}` : 'How long was your nap?'}</Txt>
              <Chips>{NAPS.map((m) => <Check key={m} label={`${m} m`} on={nap === m} onPress={() => setNap(nap === m ? null : m)} />)}<Check label="No nap" on={false} onPress={() => { setNap(null); setNapOpen(false); }} /></Chips>
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setNapOpen(true)} style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, minHeight: 40, paddingHorizontal: 16, borderRadius: 100, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.border, opacity: pressed ? 0.8 : 1 })}>
              <Icon name="plus" size={16} color={C.text} /><Txt v="med" style={{ fontSize: 14.5 }}>Add a nap</Txt>
            </Pressable>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 4, marginTop: 12 }}>
            <Txt v="small" style={{ textAlign: 'center' }}>Your goal: {fmtH(s.sleepGoal)} a day, naps included.</Txt>
            <Underlined v="small" color={C.text} label="Change your sleep goal" onPress={() => router.push('/settings')}>Change</Underlined>
          </View>
          <View style={{ height: 1, backgroundColor: C.border, marginVertical: 14 }} />
          <Txt v="body" color={C.muted}>Did you wake up rested? <Txt v="small" style={{ fontSize: 14 }}>Optional</Txt></Txt>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            {RESTED.map((l, i) => {
              const on = rested === i;
              return (
                <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setRested(on ? null : i)}
                  style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary : C.surface, opacity: pressed ? 0.8 : 1 })}>
                  <Text style={{ fontFamily: F.body, fontSize: 14.5, color: on ? C.onPrimary : C.text }}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ) : null}

      {tr.move ? <>
        <H t="Did you move?" hint={again ? 'Since your last check-in' : 'Pick what you did'} />
        <Chips>{MOVES.map(([k, l]) => <Check key={k} label={l} on={mv?.k === k} onPress={() => setMv(mv?.k === k ? null : { k, min: mv ? mv.min : 0 })} />)}</Chips>
        {mv ? <><Txt v="small" style={{ marginBottom: 8 }}>For how long?</Txt><Chips>{MOVE_MIN.map((m) => <Check key={m} label={minLabel(m)} on={mv.min === m} onPress={() => setMv({ ...mv, min: mv.min === m ? 0 : m })} />)}</Chips></> : null}
      </> : null}

      {tr.water ? <>
        <H t="Water" hint={other ? 'Glasses that day' : 'Glasses so far today'} />
        <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 18 }}>
          {pm('minus', 'One glass less', -1, (d) => setWa(stepWater(wa, d)))}
          <View accessible accessibilityLabel={glasses(wa ?? 0)} style={{ flex: 1, alignItems: 'center' }}><Txt v="big" style={{ fontFamily: F.body, letterSpacing: -0.5 }}>{String(wa ?? 0)}</Txt><Txt v="small">{wa === 1 ? 'glass' : 'glasses'}</Txt></View>
          {pm('plus', 'One glass more', 1, (d) => setWa(stepWater(wa, d)))}
        </Card>
      </> : null}

      <H t="Anything going on?" hint="Pick any" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{tags.map((w) => <Check wide key={w} label={w} on={tg.includes(w)} onPress={() => tog(tg, setTg, w)} />)}</View>
      <Chips><OwnChip label="Own tag" placeholder="e.g. Long walk" onAdd={(w) => { if (!tg.includes(w)) setTg([...tg, w]); }} /></Chips>

      <H t="Note" hint="Optional" />
      <Field value={note} onChange={setNote} placeholder={again ? 'e.g. Felt better after lunch' : 'Anything you want to remember'} multiline />
      <TimeSheet visible={tp} title="Check-in time" value={t} onClose={() => setTp(false)} onDone={(x) => x && setT(x)} />
    </Screen>
  );
}
