// Body tab pieces from v7: the first-week hero, sections that wait for more check-ins, and the counsellor summary paper.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { router } from 'expo-router';
import { F, useColors, type Colors } from '../theme';
import { Btn, Ink, Txt, toast } from './kit';
import { EnergyPick } from './parts';
import { Battery, Icon } from './icons';
import { FULL, nowT, wdOf } from '../logic/dates';
import { todayIso } from '../logic/forecast';
import { DEMO_CLOCK, DEMO_SLEEP } from '../logic/demo';
import { BL, bodyOf, dayChipLabel, earlierDays, entsOf, heroLine, soonLine, STEPS, UNLOCK } from '../logic/body';
import type { Summary } from '../logic/summary';
import { quickCheckin, setDayEnergy } from '../store';
import type { State } from '../logic/types';

/** The waving cloud from v7, drawn in the theme's art colours */
function buddyXml(C: Colors) {
  // In dark themes the outline and arms use the cloud colour so they show on the dark panel
  const k = C.art.ink, w = C.art.w, c = C.art.cloud, o = C.dark ? C.art.cloud : C.art.ink, blob = '<circle cx="-24" cy="6" r="17"/><circle cx="-2" cy="-8" r="24"/><circle cx="24" cy="3" r="18"/><rect x="-41" y="4" width="83" height="23" rx="11.5"/>';
  return `<svg viewBox="0 0 100 80" fill="none"><g transform="translate(46 44) scale(.6)"><path d="M-12 26l-2 15h-6M12 26l2 15h6" stroke="${o}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M40 6q14-2 20-20" stroke="${o}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="62" cy="-22" rx="7" ry="8.5" transform="rotate(20 62 -22)" fill="${w}" stroke="${o}" stroke-width="3.4"/><path d="M72 -42l6-6M77 -30l8-1M70 -52l1-8" stroke="${o}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><g fill="${o}" stroke="${o}" stroke-width="6">${blob}</g><g fill="${w}">${blob}</g><circle cx="-9" cy="4" r="2.5" fill="${k}"/><circle cx="5" cy="4" r="2.5" fill="${k}"/><path d="M-7 10q5 5 10 0" stroke="${k}" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="-17" cy="11" r="3.2" fill="${c}"/><circle cx="13" cy="11" r="3.2" fill="${c}"/></g></svg>`;
}
export function Buddy({ size = 74 }: { size?: number }) { const C = useColors(); return <SvgXml xml={buddyXml(C)} width={size} height={size * 0.8} />; }

const alpha = (c: string, a: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c + a : c);

/** A section that needs more check-ins: a faded sample of what it will look like, and how many days to go. No lock. */
export function Soon({ k, n, sample, style }: { k: keyof typeof UNLOCK; n: number; sample?: React.ReactNode; style?: object }) {
  const C = useColors(), line = soonLine(k, n);
  return (
    <View accessible accessibilityLabel={`${line} Check back soon.`} style={[{ borderRadius: 18, minHeight: 172, overflow: 'hidden', backgroundColor: alpha(C.surface, '61'), borderWidth: StyleSheet.hairlineWidth, borderColor: alpha(C.border, '80') }, style]}>
      {sample ? (
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ opacity: 0.22, padding: 2 }}>
          <Ink.Provider value={{ text: 'transparent', muted: 'transparent' }}>{sample}</Ink.Provider>
        </View>
      ) : null}
      <View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 12 }]}>
        <Buddy />
        <Txt v="body" color={C.text} style={{ textAlign: 'center', fontFamily: F.med, marginTop: 6 }}>{line}</Txt>
        <Txt v="body" color={C.text} style={{ textAlign: 'center', marginTop: 2 }}>Check back soon.</Txt>
      </View>
    </View>
  );
}

/** Three steps on the hero: Averages at 3 days, Tags at 5, Patterns at 7 */
export function Steps({ n }: { n: number }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
      {STEPS.map((u, i) => {
        const done = n >= u.n, next = !done && (i === 0 || n >= STEPS[i - 1].n);
        return (
          <View key={u.l} accessible accessibilityLabel={`${u.l}, ${u.n} days${done ? ', ready' : ''}`}
            style={{ flex: 1, borderRadius: 14, borderWidth: 1, borderColor: done ? C.tint : next ? C.primary : C.border, backgroundColor: done ? C.tint : 'transparent', paddingVertical: 10, paddingHorizontal: 10, gap: 6 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.primary : 'transparent', borderWidth: done ? 0 : 1.5, borderColor: next ? C.primary : C.border }}>
              {done ? <Icon name="check" size={14} color={C.onPrimary} /> : <Text style={{ fontFamily: F.med, fontSize: 12, color: next ? C.text : C.muted }}>{u.n}</Text>}
            </View>
            <View>
              <Txt v="med" style={{ fontSize: 14 }} color={done ? C.tintText : C.text}>{u.l}</Txt>
              <Txt v="small" style={{ fontSize: 12 }} color={done ? C.tintText : C.muted}>{done ? 'Ready' : `${u.n} days`}</Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** "Your body, over time": the first-week hero with the three steps and one-tap earlier days */
export function Hero({ s, n }: { s: State; n: number }) {
  const C = useColors(), ti = todayIso(s), todayE = entsOf(bodyOf(s, ti)), [open, setOpen] = useState<string | null>(null);
  const days = [...(todayE.length ? [ti] : []), ...earlierDays(s)];
  return (
    <View style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 20, padding: 16, marginTop: 16 }}>
      <Txt v="kicker">Your body, over time</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 6 }}><Txt v="big" style={{ fontSize: 44, lineHeight: 48 }}>{String(n)}</Txt><Txt v="body" color={C.muted} style={{ marginBottom: 6 }}>{n === 1 ? 'day of check-ins so far' : 'days of check-ins so far'}</Txt></View>
      <Steps n={n} />
      <Txt v="lead" style={{ marginTop: 12 }}>{heroLine(n)}</Txt>
      {!todayE.length ? <View style={{ marginTop: 12 }}><Btn arrow label="Check in now" onPress={() => router.push('/checkin')} /></View> : null}
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.border, marginVertical: 14 }} />
      <Txt v="small" style={{ fontSize: 13, marginBottom: 8 }}>Any day counts, even an earlier one.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {days.map((iso) => {
          const b = bodyOf(s, iso), has = !!b && b.en != null, on = open === iso, lab = iso === ti ? 'Today again' : dayChipLabel(s, iso);
          return (
            <Pressable key={iso} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={has ? `${lab}, ${BL[b!.en as number]}` : `Add ${lab}`} onPress={() => setOpen(on ? null : iso)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 100, borderWidth: 1, borderStyle: has || on ? 'solid' : 'dashed', borderColor: on ? C.primary : C.border, backgroundColor: on ? C.tint : 'transparent', opacity: pressed ? 0.8 : 1 })}>
              {has ? <Battery n={b!.en} size={18} color={on ? C.tintText : C.text} /> : <Icon name="plus" size={14} color={on ? C.tintText : C.text} />}
              <Text style={{ fontFamily: F.med, fontSize: 13.5, color: on ? C.tintText : C.text }}>{lab}</Text>
            </Pressable>
          );
        })}
      </View>
      {open ? <DayPanel s={s} iso={open} onDone={() => setOpen(null)} /> : null}
    </View>
  );
}

function DayPanel({ s, iso, onDone }: { s: State; iso: string; onDone: () => void }) {
  const C = useColors(), ti = todayIso(s), isT = iso === ti, E = entsOf(bodyOf(s, iso)), last = E[E.length - 1], full = FULL[wdOf(iso)];
  const title = isT ? "How's your energy now?" : dayChipLabel(s, iso) === 'Yesterday' ? 'How was yesterday?' : `How was ${full}?`;
  const sub = isT ? 'Tap one to add a check-in for now.' : last ? `You saved ${BL[last.en]}. Tap to change it.` : 'One tap saves it.';
  const pick = (en: number) => {
    if (isT) {
      const r = quickCheckin(ti, en, s.demo ? DEMO_CLOCK[s.demoDay] : nowT(), s.demo ? DEMO_SLEEP[s.demoDay] : null);
      toast(r === 'new' ? `Checked in · ${BL[en]}` : r === 'changed' ? `Energy changed to ${BL[en]}` : r === 'same' ? `Still ${BL[en]}. Saved.` : `Check-in added · ${BL[en]}`);
    } else toast(`${setDayEnergy(iso, en) ? 'Changed' : 'Saved'} for ${full} · ${BL[en]}`);
    onDone();
  };
  const more = () => { onDone(); router.push((isT ? '/checkin?again=1' : `/checkin?iso=${iso}${last ? `&idx=${E.length - 1}` : ''}`) as never); };
  return (
    <View style={{ marginTop: 12, borderRadius: 16, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, padding: 14 }}>
      <Txt v="sec">{title}</Txt>
      <Txt v="small" style={{ marginTop: 2, marginBottom: 10 }}>{sub}</Txt>
      <EnergyPick compact value={isT ? null : last ? last.en : null} onPick={pick} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <Btn small kind="light" label={isT ? 'Full check-in' : 'Add sleep, tags or a note'} onPress={more} />
        <Btn small kind="ghost" label="Cancel" onPress={onDone} />
      </View>
    </View>
  );
}

/* ---------- counsellor summary ---------- */
/** A tick row: "Sleep against your goal" with the line under it */
export function CheckRow({ on, title, sub, onPress, last }: { on: boolean; title: string; sub: string; onPress: () => void; last?: boolean }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${sub}`} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: last ? StyleSheet.hairlineWidth : 0, borderColor: C.border, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 24, height: 24, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: C.muted }}>
        {on ? <Icon name="check" size={15} color={C.onPrimary} /> : null}
      </View>
      <View style={{ flex: 1 }}><Txt v="sec">{title}</Txt><Txt v="small">{sub}</Txt></View>
    </Pressable>
  );
}

/** The summary as the counsellor sees it */
export function Paper({ m }: { m: Summary }) {
  const C = useColors();
  return (
    <View style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 16 }}>
      <Txt v="small" style={{ fontSize: 12 }}>{m.meta}</Txt>
      <Txt v="title" style={{ marginTop: 2, marginBottom: 6 }}>{m.title}</Txt>
      {m.rows.map((r) => (
        <View key={r.k} style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.border }}>
          <Txt v="small" style={{ width: 92, fontSize: 13 }}>{r.l}</Txt>
          <View style={{ flex: 1 }}>
            <Txt v="body" style={{ fontSize: 14, lineHeight: 20 }}>{r.t}</Txt>
            {r.bars ? (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 34, marginTop: 8 }} accessible accessibilityLabel="Sleep each day. Darker bars are 1h or more under your goal.">
                {r.bars.map((b, i) => <View key={i} style={{ flex: 1, height: b.h == null ? 3 : Math.max(3, Math.round(b.h * 34)), borderRadius: 3, backgroundColor: b.h == null ? C.border : b.lo ? C.primary : C.tint }} />)}
              </View>
            ) : null}
          </View>
        </View>
      ))}
      <Txt v="small" style={{ fontSize: 12, marginTop: 6 }}>{m.foot}</Txt>
    </View>
  );
}
