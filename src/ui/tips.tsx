// Tips from the v7 prototype: "Picked for your week" on Today (tips mixed with short reads),
// one tip inside the "Keep today light" card, and the Settings row that shows or hides the buddy.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { colorsFor, F, useColors } from '../theme';
import { Btn, Chip, Chips, Row, Sec, Sheet, Sq, TimeSheet, Toggle, Txt, toast } from './kit';
import { HScroll } from './parts';
import { Icon } from './icons';
import { BuddyMini } from './buddy';
import { hasArt, LearnArt, LearnThumb } from './learnArt';
import { openTab, startTour, TourSpot, type TabK } from './tour';
import { askPermission } from '../notify';
import { learnRow, nfmMsg, nfmToggle, NOT_FOR_ME, remOpts, tipRemNote, todayTip, type TipV, type TodayTip } from '../logic/content';
import { clearTipRem, setBuddy, setTipNo, setTipRem, useStore } from '../store';
import { dObj } from '../logic/dates';
import type { State } from '../logic/types';

/** Do what a tip's button says. page: called from its Try it page, which closes first. */
export function tipGo(t: TipV, page = false) {
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  if (t.go === 'tour') { if (page) back(); setTimeout(startTour, page ? 350 : 0); return; }
  if (t.go.startsWith('tab:')) { openTab(t.go.slice(4) as TabK); if (page) back(); return; }
  if (page) router.replace(t.go as never); else router.push(t.go as never);
}

/** One quiet notification at the day and minute given. Only she sees it. */
export async function remindAt(iso: string, min: number, title: string, body: string) {
  const ok = await askPermission();
  if (!ok) { toast('Turn on notifications in your phone settings'); return false; }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const N = require('expo-notifications'), d = dObj(iso), w = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(min / 60), min % 60);
    if (w.getTime() > Date.now()) await N.scheduleNotificationAsync({ content: { title, body }, trigger: { type: N.SchedulableTriggerInputTypes?.DATE ?? 'date', date: w, channelId: 'default' } });
    return true;
  } catch { toast("Couldn't set the reminder"); return false; }
}

/* ---------- Picked for your week ---------- */
// The picture on top fills the card inside its 1px border (2:1), and its top corners follow the card's
const CARD_W = 168, PIC_W = CARD_W - 2, PIC_R = { borderTopLeftRadius: 17, borderTopRightRadius: 17 };
function TipCard({ s, t, n, of }: { s: State; t: TipV; n: number; of: number }) {
  const L = colorsFor(s.pal, false), pic = hasArt(t.id);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Tip ${n} of ${of}: ${t.t}`} onPress={() => router.push(`/learn/${t.id}` as never)}
      style={({ pressed }: { pressed: boolean }) => ({ width: CARD_W, minHeight: 132, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(102,86,174,0.10)', opacity: pressed ? 0.85 : 1,
        shadowColor: '#2B3868', shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3 })}>
      {pic ? <LearnArt id={t.id} width={PIC_W} inButton style={PIC_R} /> : null}
      <View style={{ flex: 1, padding: 14, paddingTop: pic ? 10 : 14, gap: 6 }}>
        <Txt v="small" color="#5F6470" style={{ fontSize: 12, fontFamily: F.med }}>Tip {n} of {of}</Txt>
        <Txt v="med" color="#181818" style={{ fontSize: 15.5, lineHeight: 19.5, fontFamily: F.med }} numberOfLines={3}>{t.t}</Txt>
        <View style={{ flex: 1 }} />
        <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 100, paddingVertical: 7, paddingHorizontal: 12, backgroundColor: L.primary }}>
          <Txt v="small" color={L.onPrimary} style={{ fontSize: 12.5, lineHeight: 15, fontFamily: F.med }}>Show me</Txt>
          <Icon name="arrow" size={13} color={L.onPrimary} />
        </View>
      </View>
    </Pressable>
  );
}
/** Short reads with tips mixed in. The most useful tip goes first when it really matters (like the tour in the first week). */
export function PickedRow({ s }: { s: State }) {
  const C = useColors(), row = learnRow(s);
  return (
    <View style={{ marginTop: 22 }}>
      <Sec title="Picked for your week" style={{ marginTop: 0 }}>
        <HScroll>
          {row.map((p) => p.k === 'tip' ? <TipCard key={p.tip.id} s={s} t={p.tip} n={p.n} of={p.of} /> : (
            <Pressable key={p.art.id} accessibilityRole="button" accessibilityLabel={`${p.art.t}, ${p.art.r}`} onPress={() => router.push(`/learn/${p.art.id}` as never)}
              style={({ pressed }: { pressed: boolean }) => ({ width: CARD_W, minHeight: 132, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, opacity: pressed ? 0.85 : 1 })}>
              {hasArt(p.art.id) ? <LearnArt id={p.art.id} width={PIC_W} inButton style={PIC_R} /> : <View style={{ padding: 14, paddingBottom: 0 }}><Sq icon={p.art.ic} bg={p.art.c} color="#14224F" size={36} /></View>}
              <View style={{ padding: 14, paddingTop: 10 }}><Txt v="med" style={{ fontSize: 14.5 }} numberOfLines={3}>{p.art.t}</Txt><Txt v="small" style={{ marginTop: 3 }}>{p.art.r}</Txt></View>
            </Pressable>
          ))}
        </HScroll>
      </Sec>
      <TourSpot id="t-learn" />
    </View>
  );
}

/* ---------- one tip inside "Keep today light" ---------- */
function RemindSheet({ s, tip, visible, onClose }: { s: State; tip: TodayTip; visible: boolean; onClose: () => void }) {
  const C = useColors(), o = remOpts(tip);
  const [pick, setPick] = useState<string | null>(null), [own, setOwn] = useState(false);
  const set = async (t: string) => {
    const n = tipRemNote(s, tip.k, t);
    if (!n || !(await remindAt(n.iso, n.min, n.title, n.body))) return;
    setTipRem(tip.k, t); onClose(); setPick(null); toast(`Reminder set for ${t}. Only you see it`);
  };
  const rowS = (on: boolean) => ({ flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, minHeight: 52, paddingHorizontal: 14, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? C.primary : C.border, backgroundColor: C.surface, marginBottom: 8 });
  const dot = (on: boolean) => <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? C.primary : C.border, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.primary }} /> : null}</View>;
  return <>
    <Sheet visible={visible && !own} onClose={() => { setPick(null); onClose(); }} title="Remind me" sub={`Pick when you want a nudge. ${o.sub}`}>
      <View accessibilityRole="radiogroup">
        {o.opts.map((x) => (
          <Pressable key={x.l} accessibilityRole="radio" accessibilityState={{ checked: pick === x.t }} onPress={() => setPick(pick === x.t ? null : x.t)} style={rowS(pick === x.t)}>
            {dot(pick === x.t)}<Txt v="body" style={{ flex: 1 }}>{x.l}</Txt><Txt v="small">{x.t}</Txt>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={() => setOwn(true)} style={rowS(false)}>
          {dot(false)}<Txt v="body" style={{ flex: 1 }}>Pick a time</Txt><Icon name="clock" size={17} color={C.muted} />
        </Pressable>
      </View>
      <Txt v="small" style={{ marginVertical: 12 }}>One quiet notification. Only you see it.</Txt>
      <Btn label="Set reminder" disabled={!pick} onPress={() => { if (pick) set(pick); }} />
    </Sheet>
    <TimeSheet visible={visible && own} title="Remind me at" value={pick || o.opts[o.opts.length - 1].t} presets={o.opts.map((x) => x.t)} onClose={() => setOwn(false)} onDone={(t) => { setOwn(false); set(t); }} />
  </>;
}
function NotForMeSheet({ tip, visible, onClose }: { tip: TodayTip; visible: boolean; onClose: () => void }) {
  const C = useColors(), R = NOT_FOR_ME[tip.kind];
  const [r, setR] = useState<number[]>([]);
  const picked = r.map((i) => R[i]);
  const done = () => { setTipNo(tip.k, picked); setR([]); onClose(); toast(picked.length ? 'Got it. Thanks for telling us' : 'Skipped'); };
  return (
    <Sheet visible={visible} onClose={() => { setR([]); onClose(); }} title="Not for you?" sub="Tell us why and we'll suggest something else. Pick any.">
      <Chips>{R.map((t, i) => <Chip key={t} label={t} on={r.includes(i)} onPress={() => setR(nfmToggle(tip.kind, r, i))} />)}</Chips>
      {r.length ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 6, padding: 12, borderRadius: 14, backgroundColor: C.tint }}>
          <Icon name="info" size={18} color={C.tintText} />
          <View style={{ flex: 1 }}><Txt v="med" color={C.tintText}>Got it</Txt><Txt v="small" color={C.tintText} style={{ marginTop: 2 }}>{nfmMsg(tip.kind, picked)}</Txt></View>
        </View>
      ) : null}
      <Btn style={{ marginTop: 16 }} label={r.length ? 'Done' : 'Skip this one'} onPress={done} />
    </Sheet>
  );
}
/** Goes inside the "Keep today light" card, in place of its buttons: one small thing to try, a reminder for it, and Why. */
export function TryToday({ s, iso }: { s: State; iso: string }) {
  const L = colorsFor(s.pal, false), tip = todayTip(s, iso);
  const [rem, setRem] = useState(false), [nfm, setNfm] = useState(false);
  const why = <Btn small kind="ghost" label="Why" onPress={() => router.push(`/day/${iso}` as never)} />;
  if (!tip) return <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{why}</View>;
  const done = (s.tipRem || {})[tip.k];
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.62)' }}>
        {hasArt(tip.kind) ? <LearnThumb id={tip.kind} size={36} /> : <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Icon name={tip.ic} size={19} color={L.primary} /></View>}
        <View style={{ flex: 1 }}>
          <Txt v="med" color="#181818" style={{ fontSize: 14.5, fontFamily: F.med }}>{tip.t}</Txt>
          <Txt v="small" color="#6E6E6B" style={{ marginTop: 2 }}>{done ? `Reminder set for ${done}.` : tip.sub}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {done ? <>
          <Btn small kind="ghost" label="Change time" onPress={() => setRem(true)} />
          <Btn small kind="ghost" label="Undo" onPress={() => { clearTipRem(tip.k); toast('Reminder removed'); }} />
        </> : <>
          <Btn small icon="bell" label="Remind me" onPress={() => setRem(true)} />
          <Btn small kind="ghost" label="Not for me" onPress={() => setNfm(true)} />
        </>}
        {why}
      </View>
      <RemindSheet s={s} tip={tip} visible={rem} onClose={() => setRem(false)} />
      <NotForMeSheet tip={tip} visible={nfm} onClose={() => setNfm(false)} />
    </View>
  );
}

/* ---------- Settings ---------- */
/** "Show the buddy" for Settings, under Theme */
export function BuddyRow() {
  const s = useStore(), on = s.buddy !== false;
  return (
    <Row style={{ marginTop: 12 }} sq={<Sq size={40}><BuddyMini size={30} /></Sq>} title="Show the buddy" sub="He leads the tour and naps on your tab. Tap him for a tip."
      right={<Toggle label="Show the buddy" value={on} onChange={(v) => { setBuddy(v); toast(v ? 'The buddy is back' : 'Buddy hidden. Turn him on here any time'); }} />} />
  );
}
