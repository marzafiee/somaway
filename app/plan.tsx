import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Header, Note, OwnChip, Row, Screen, Sec, Sheet, TCard, Txt, toast } from '../src/ui/kit';

import { Battery, Icon, WxIcon } from '../src/ui/icons';
import { addDays, andJ, dNum, FULL, fmtH, mon3, wdOf, weekIsos, wkRange } from '../src/logic/dates';
import { focusMon, itemsOn } from '../src/logic/forecast';
import { BL, bodyMon, gridSummary, HELP, lwRows, shiftVsOff, thanks, WHY_H, WHY_L, type LwRow } from '../src/logic/body';
import { itemSub, supOf } from '../src/logic/labels';
import { helpTog, markPlanned, saveMM, useStore } from '../src/store';
import { EnergyCard, SleepChart, Tiles } from '../src/screens/Body';

export default function Plan() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ step?: string; mon?: string }>();
  const R = lwRows(s), hasLast = R.some((x) => x.en != null) && bodyMon(s) !== focusMon(s);
  const [step, setStep] = useState(p.step === '2' || !hasLast ? 2 : 1);
  const [mm, setMm] = useState<LwRow | null>(null), [why, setWhy] = useState<string[]>([]);
  const fm = focusMon(s), total = hasLast ? 3 : 2, n = hasLast ? step : 1;
  const wm = p.mon && p.mon > fm ? p.mon : fm, pl = !!s.planned[fm] || wm !== fm;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const openMM = (x: LwRow) => { setWhy(((s.mm[x.iso] || { reasons: [] }).reasons || []).slice()); setMm(x); };
  const done = R.filter((x) => x.en != null), miss = R.filter((x) => x.dir), th = thanks(s), svo = shiftVsOff(s);
  const helpOpts = [...HELP, ...s.helped.filter((w) => !HELP.includes(w))];

  if (step === 1) return (
    <Screen footer={<Btn label="Plan this week" arrow onPress={() => setStep(2)} />}>
      <Header title="Sunday planning" onBack={close} />
      <Txt v="kicker">Step {n} of {total} · {wkRange(bodyMon(s))}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>Last week</Txt>
      <Txt v="lead">What the forecast said, next to how you felt.</Txt>
      <Card style={{ marginTop: 14, padding: 12 }}>
        <Txt v="kicker" style={{ marginBottom: 10 }}>Forecast vs how you felt</Txt>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: 62, justifyContent: 'space-around', paddingTop: 18 }}><Txt v="small" style={{ fontSize: 11.5, minHeight: 46 }}>Forecast</Txt><Txt v="small" style={{ fontSize: 11.5, minHeight: 46 }}>You felt</Txt></View>
          {R.map((x) => (
            <View key={x.iso} style={{ flex: 1, alignItems: 'center' }}>
              <Txt v="small" style={{ fontSize: 11.5, minHeight: 18 }}>{x.d}</Txt>
              <View style={{ height: 46, alignItems: 'center', justifyContent: 'center' }}><WxIcon w={x.fc} size={20} color={C.text} /><Txt v="small" style={{ fontSize: 9.5 }} numberOfLines={1}>{x.fc}</Txt></View>
              <Pressable disabled={!x.dir} accessibilityRole={x.dir ? 'button' : undefined} accessibilityLabel={x.dir ? `${FULL[x.d]} felt ${x.dir} than the forecast. Tell us more` : x.en == null ? `${FULL[x.d]}: no check-in` : undefined} onPress={() => openMM(x)}
                style={{ height: 46, width: '94%', alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: x.dir ? C.tint : 'transparent', borderWidth: x.dir ? 1 : 0, borderColor: C.primary }}>
                {x.en == null ? <Txt v="small">–</Txt> : <Battery n={x.en} size={20} color={C.text} />}
                <Txt v="small" style={{ fontSize: 9.5 }} numberOfLines={1}>{x.en == null ? ' ' : BL[x.en]}</Txt>
              </Pressable>
            </View>
          ))}
        </View>
        <Txt v="lead" style={{ marginTop: 10 }}>{gridSummary(R)}</Txt>
      </Card>

      {miss.slice(0, 2).map((x) => {
        const sv = s.mm[x.iso];
        return (
          <TCard key={x.iso} style={{ marginTop: 12 }}>
            <Txt v="kicker">{FULL[x.d]} felt {x.dir}</Txt>
            {sv ? <>
              <Txt v="title" style={{ marginTop: 6 }}>Thanks. SomaWay will learn from this.</Txt>
              <Txt v="lead" style={{ marginTop: 4 }}>{sv.reasons.length ? andJ(sv.reasons) + '. ' : ''}If a day like it comes up, we'll ask before changing its forecast.</Txt>
              <View style={{ marginTop: 12 }}><Btn small kind="light" label="Edit" onPress={() => openMM(x)} /></View>
            </> : <>
              <Txt v="title" style={{ marginTop: 6 }}>The forecast said {x.fc}. You felt {BL[x.en as number]}.</Txt>
              <Txt v="lead" style={{ marginTop: 4 }}>Tell us {x.dir === 'heavier' ? 'what was in the way' : 'what helped'}, so your forecast fits you better.</Txt>
              <View style={{ marginTop: 12 }}><Btn small arrow label={x.dir === 'heavier' ? 'What was in the way?' : 'What helped?'} onPress={() => openMM(x)} /></View>
            </>}
          </TCard>
        );
      })}

      <TCard style={{ marginTop: 12 }}>
        <Txt v="kicker">Your body</Txt>
        <Txt v="title" style={{ marginTop: 6 }}>{th.t}</Txt>
        <Txt v="lead" style={{ marginTop: 4 }}>{th.s}</Txt>
        <Txt v="kicker" style={{ marginTop: 14, marginBottom: 8 }}>{th.q}<Txt v="small"> · Optional</Txt></Txt>
        <Chips>{helpOpts.map((w) => <Chip key={w} label={w} on={s.helped.includes(w)} onPress={() => helpTog(w)} />)}<OwnChip placeholder="What helped?" onAdd={(w) => { if (!s.helped.includes(w)) helpTog(w); }} /></Chips>
        <Txt v="small">We'll bring these up before your next Stormy day.</Txt>
      </TCard>
      <View style={{ marginTop: 12 }}><Tiles s={s} /></View>
      <View style={{ marginTop: 12 }}><SleepChart s={s} /></View>
      <View style={{ marginTop: 12 }}><EnergyCard s={s} /></View>
      {svo ? <Card style={{ marginTop: 12 }}><Txt v="kicker">Shift days vs days off</Txt><Txt v="med" style={{ marginTop: 6 }}>{svo}</Txt><Txt v="small" style={{ marginTop: 6 }}>Based on your check-ins so far.</Txt></Card> : null}
      <Txt v="small" style={{ marginTop: 10 }}>{done.length ? '' : 'No check-ins last week. That is okay.'}</Txt>

      <Sheet visible={!!mm} onClose={() => setMm(null)} title={mm ? `${FULL[mm.d]} felt ${mm.dir}` : ''}>
        {mm ? (() => {
          const hv = mm.dir === 'heavier', base = hv ? WHY_H : WHY_L, opts = [...base, ...why.filter((r) => !base.includes(r))];
          const ctx = mm.sh ? (mm.cls ? ', with class and then your shift' : ', with a shift') : '';
          return <>
            <Txt v="lead" style={{ marginTop: 0 }}>The forecast said {mm.fc}: {fmtH(mm.h)} busy{ctx}. You felt {andJ([BL[mm.en as number], ...mm.fw])}.</Txt>
            <Txt v="kicker" style={{ marginTop: 16, marginBottom: 8 }}>{hv ? 'What was in the way?' : 'What helped?'}<Txt v="small"> · Optional</Txt></Txt>
            <Chips>{opts.map((r) => <Chip key={r} label={r} on={why.includes(r)} onPress={() => setWhy(why.includes(r) ? why.filter((x) => x !== r) : [...why, r])} />)}<OwnChip placeholder="In your own words" onAdd={(w) => { if (!why.includes(w)) setWhy([...why, w]); }} /></Chips>
            <View style={{ flexDirection: 'row', gap: 10, backgroundColor: C.tint, borderRadius: 14, padding: 12, marginTop: 6 }}>
              <Icon name="star" size={18} color={C.tintText} />
              <View style={{ flex: 1 }}><Txt v="med" color={C.tintText}>We'll learn from this</Txt><Txt v="small" color={C.tintText}>If a day like this comes up, we'll suggest a change to its forecast. Nothing changes until you say yes.</Txt></View>
            </View>
            <Note>Only you see this. It never goes to your supervisor.</Note>
            <Btn style={{ marginTop: 14 }} label="Save" onPress={() => {
              const g = saveMM(mm.iso, mm.dir as 'heavier' | 'lighter', why); setMm(null);
              toast(g ? `Saved. We'll ask before changing ${FULL[wdOf(g.iso)]}.` : 'Saved. Only you see this.');
            }} />
          </>;
        })() : null}
      </Sheet>
    </Screen>
  );

  return (
    <Screen footer={<Btn label="See my week" arrow onPress={() => { if (pl) { close(); return; } markPlanned(fm); router.replace('/home?tab=week'); toast('Your week is planned'); }} />}>
      <Header title={pl ? 'Your week' : 'Sunday planning'} onBack={!pl && hasLast && p.step !== '2' ? () => setStep(1) : close} />
      <Txt v="kicker">{pl ? wkRange(wm) : `Step ${n} of ${total} · ${wkRange(fm)}`}</Txt>
      <Txt v="h1" style={{ marginTop: 6 }}>{wm === fm ? 'This week' : wm === addDays(fm, 7) ? 'Next week' : `Week of ${dNum(wm)} ${mon3(wm)}`}</Txt>
      <Txt v="lead">Add your shifts, deadlines and activities. Tap any item to change or delete it.</Txt>
      {weekIsos(wm).map((iso) => {
        const its = itemsOn(s, iso);
        return (
          <Sec key={iso} title={`${FULL[wdOf(iso)]} ${dNum(iso)}`} style={{ marginTop: 18 }} right={<Pressable accessibilityRole="button" accessibilityLabel={`Add to ${FULL[wdOf(iso)]}`} onPress={() => router.push(`/edit?iso=${iso}`)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={16} color={C.text} /><Txt v="med" style={{ fontSize: 13.5 }}>Add</Txt></Pressable>}>
            {its.length ? its.map((i) => {
              const sup = supOf(s, i);
              return <Row key={i.id} icon={i.type === 'shift' ? 'shift' : i.type === 'deadline' ? 'flag' : i.type === 'rest' ? 'moon' : 'star'} title={i.title} sub={`${itemSub(i)}${sup ? `\nSupervisor: ${sup.name}` : ''}`} onPress={() => router.push(`/edit?id=${i.id}&iso=${iso}`)} />;
            }) : <Txt v="small" style={{ marginBottom: 4 }}>Nothing added</Txt>}
          </Sec>
        );
      })}
    </Screen>
  );
}
