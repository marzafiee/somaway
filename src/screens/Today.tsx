import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '../theme';
import { Btn, Card, Chip, Chips, Row, Sec, Sq, TCard, Txt } from '../ui/kit';
import { Avatar, HScroll, Initials, WeekStrip, WxTile } from '../ui/parts';
import { Icon } from '../ui/icons';
import { QuickCheckin } from '../ui/quick';
import { dLong, FULL, fmtH, fmtSl, partOfDay, wdOf } from '../logic/dates';
import { bodyBump, checkedIn, energyNow, fc, fcBase, focusMon, hours, nowKey, sleepMin, stormDay, stormSub, todayIso } from '../logic/forecast';
import { BL, bodyOf, enSub, entsOf, sleepSub } from '../logic/body';
import { ARTS, TIPS } from '../logic/content';
import { PICS } from '../logic/pics';
import type { Req, State } from '../logic/types';

function bumpWhy(s: State, iso: string) {
  const m = sleepMin(s), en = energyNow(s), sl = m != null && m < 360, lo = en != null && en <= 1, h = fmtH(hours(s, iso));
  return `${fcBase(s, iso) === 'Clear' ? 'Only ' + h + ' busy' : h + ' busy'}, but ${sl ? `you slept ${fmtSl(m as number)}` : ''}${sl && lo ? ' and ' : ''}${lo ? `your energy is ${BL[en as number].toLowerCase()}` : ''}.`;
}
export function supName(s: State, r: Req) { return s.sups.find((x) => x.id === r.to)?.name || 'your supervisor'; }

/** The one thing to do next */
function upNext(s: State): { t: string; sub?: string; btn?: [string, () => void, boolean?] } {
  const ti = todayIso(s), mon = focusMon(s);
  const open = s.reqs.filter((r) => r.iso >= ti);
  const ask = open.find((r) => r.status === 'sent' && !r.reply && (r.sentIso ? ti > r.sentIso : true) && r.askedIso !== ti);
  if (!s.planned[mon] && wdOf(ti) === 'Sun') return { t: "Your week isn't planned yet.", sub: 'Check your shifts and deadlines to see your forecast.', btn: ['Plan your week · 2 min', () => router.push('/plan')] };
  if (ask) return { t: `Did ${supName(s, ask)} reply about ${FULL[wdOf(ask.iso)]}?`, sub: 'Only you see this.', btn: ['Answer', () => router.push(`/reply?id=${ask.id}`)] };
  const ag = open.find((r) => r.reply === 'agreed');
  if (ag) return { t: ag.swapTo ? `${FULL[wdOf(ag.iso)]} is lighter now.` : `${FULL[wdOf(ag.iso)]}'s shift is shorter now.`, sub: ag.swapTo ? `Your shift moved to ${FULL[wdOf(ag.swapTo)]}, this week only.` : ag.makeUp ? `Your make-up hours are on ${FULL[wdOf(ag.makeUp)]}. They're in your week.` : undefined };
  const sent = open.find((r) => r.status === 'sent' && !r.reply);
  if (sent) return { t: `Request sent to ${supName(s, sent)}.`, sub: `Waiting for a reply · ${sent.at}` };
  const dr = open.find((r) => r.status === 'draft');
  if (dr) return { t: `Your message for ${FULL[wdOf(dr.iso)]} is a draft.`, btn: ['Finish it', () => router.push(`/ask?iso=${dr.iso}&id=${dr.id}`), true] };
  const sd = stormDay(s);
  if (sd && sd !== ti) return { t: `Your ${FULL[wdOf(sd)]} looks Stormy.`, sub: stormSub(s, sd), btn: ['Plan it', () => router.push(`/day/${sd}`), true] };
  if (!s.planned[mon] && !s.demo) return { t: 'Plan your week when you are ready.', sub: 'Add shifts and deadlines to see your forecast.', btn: ['Plan your week', () => router.push('/plan'), true] };
  return { t: 'A steady week ahead.', sub: 'No stormy days with a shift. Keep checking in.' };
}

/** Friends' moments, one at a time. It changes every few seconds, like a photo widget. */
function FriendMoments({ s }: { s: State }) {
  const C = useColors();
  const list = s.friends.filter((f) => f.cap);
  const [i, setI] = useState(0);
  const op = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (list.length < 2) return;
    const t = setInterval(() => {
      Animated.timing(op, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => {
        setI((x) => (x + 1) % list.length);
        Animated.timing(op, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      });
    }, 6000); // 6 seconds per moment, time to read it
    return () => clearInterval(t);
  }, [list.length, op]);
  if (!list.length) return null;
  const f = list[i % list.length], pic = f.pic ? PICS[f.pic] : undefined;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${f.n}'s moment: ${f.cap}. Tap to react or reply`} onPress={() => router.push(`/moment?u=${f.u}` as never)}
      style={({ pressed }) => ({ borderRadius: 20, overflow: 'hidden', backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, opacity: pressed ? 0.85 : 1 })}>
      <Animated.View style={{ opacity: op }}>
        <View style={{ flexDirection: 'row' }}>
          {pic ? <Image source={pic} resizeMode="cover" style={{ width: 120, height: 128 }} /> : <View style={{ width: 120, height: 128, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Initials text={f.n[0]} size={52} /></View>}
          <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
            <View>
              <Txt v="small">{f.n} · {f.t || 'Today'}</Txt>
              <Txt v="title" style={{ marginTop: 6, fontSize: 18, lineHeight: 24 }} numberOfLines={3}>{f.cap}</Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {list.map((x, k) => <View key={x.u} style={{ width: k === i % list.length ? 16 : 6, height: 6, borderRadius: 3, backgroundColor: k === i % list.length ? C.primary : C.border }} />)}
            </View>
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}

export default function Today({ s, onMenu }: { s: State; onMenu: () => void }) {
  const C = useColors();
  const ti = todayIso(s), b = bodyOf(s, ti), ci = checkedIn(s), E = entsOf(b);
  const bump = bodyBump(s, ti), n = upNext(s), sd = stormDay(s);
  const picks: { id: string; t: string; ic: string; c?: string; sub: string; go: string }[] = [];
  const tips = TIPS.filter((t) => (t.id === 'again' ? ci : true));
  const arts = ARTS.slice();
  while (tips.length || arts.length) {
    const t = tips.shift(); if (t) picks.push({ id: t.id, t: t.t, ic: t.ic, sub: 'Try it · 1 min', go: `/learn/${t.id}` });
    const a = arts.shift(); if (a) picks.push({ id: a.id, t: a.t, ic: a.ic, c: a.c, sub: a.r, go: `/learn/${a.id}` });
  }
  const last = s.moments[s.moments.length - 1];

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <View style={{ flex: 1 }}>
          <Txt v="kicker">{dLong(ti)}{s.demo ? ' · Demo' : ''}</Txt>
          <Txt v="h1" style={{ marginTop: 4 }}>{partOfDay(nowKey(s))}{s.name ? `, ${s.name}` : ''}</Txt>
        </View>
        <Avatar name={s.name} size={44} onPress={onMenu} />
      </View>

      {!ci ? (
        <Card style={{ marginTop: 16 }}>
          <QuickCheckin s={s} />
        </Card>
      ) : (
        <Card style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Txt v="kicker" style={{ flex: 1 }}>Your body</Txt>
            <Btn small kind="light" label="Edit" onPress={() => router.push(`/checkin?iso=${ti}&idx=${Math.max(0, E.length - 1)}`)} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            {[
              ['Sleep', b && b.sl != null ? fmtSl(Math.round(b.sl * 60)) : '–', b && b.sl != null ? sleepSub(s, Math.round(b.sl * 60)) : 'Not added'],
              ['Energy', b && b.en != null ? BL[b.en] : '–', enSub(s, ti)],
            ].map(([l, v, sub]) => (
              <View key={l} style={{ flex: 1, backgroundColor: C.tint, borderRadius: 14, padding: 10 }}>
                <Txt v="small" color={C.tintText}>{l}</Txt>
                <Txt v="title" color={C.tintText} style={{ marginTop: 2 }}>{v}</Txt>
                {sub ? <Txt v="small" color={C.tintText} style={{ fontSize: 12 }}>{sub}</Txt> : null}
              </View>
            ))}
          </View>
          {b && (b.fw.length || b.tg.length) ? <Chips style={{ marginTop: 10 }}>{[...b.fw, ...b.tg].slice(0, 4).map((w) => <Chip key={w} small label={w} />)}{b.fw.length + b.tg.length > 4 ? <Chip small label={`+${b.fw.length + b.tg.length - 4}`} /> : null}</Chips> : null}
          {E.length > 1 ? (
            <View style={{ marginTop: 6 }}>
              <Txt v="kicker" style={{ marginBottom: 6 }}>Today's check-ins</Txt>
              {E.map((e, i) => (
                <Pressable key={i} onPress={() => router.push(`/checkin?iso=${ti}&idx=${i}`)} style={{ flexDirection: 'row', gap: 10, paddingVertical: 7 }}>
                  <Txt v="small" style={{ width: 66 }}>{e.t || '–'}</Txt>
                  <Txt v="med" style={{ width: 52 }}>{BL[e.en]}</Txt>
                  <Txt v="small" style={{ flex: 1 }} numberOfLines={1}>{e.note || [...e.fw, ...e.tg].join(', ')}</Txt>
                </Pressable>
              ))}
            </View>
          ) : null}
          <Btn kind="ghost" style={{ marginTop: 10 }} icon="reset" label="Energy changed? Check in again" onPress={() => router.push('/checkin?again=1')} />
        </Card>
      )}

      {bump ? (
        <TCard style={{ marginTop: 12 }}>
          <Txt v="kicker">{fc(s, ti)}, not {fcBase(s, ti)}</Txt>
          <Txt v="title" style={{ marginTop: 8 }}>{fc(s, ti) === 'Stormy' ? 'Keep today light.' : 'Go easy tonight.'}</Txt>
          <Txt v="lead" style={{ marginTop: 4 }}>{bumpWhy(s, ti)}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn small arrow label="What helps" onPress={() => router.push(`/learn/${(sleepMin(s) ?? 999) < 360 ? 'sleep' : 'empty'}`)} />
            <Btn small kind="ghost" label="Why" onPress={() => router.push(`/day/${ti}`)} />
          </View>
        </TCard>
      ) : (
        <TCard style={{ marginTop: 12 }}>
          <Txt v="kicker">Up next</Txt>
          <Txt v="title" style={{ marginTop: 8 }}>{n.t}</Txt>
          {n.sub ? <Txt v="lead" style={{ marginTop: 4 }}>{n.sub}</Txt> : null}
          {n.btn ? <View style={{ marginTop: 12 }}><Btn small arrow kind={n.btn[2] ? 'light' : 'primary'} label={n.btn[0]} onPress={n.btn[1]} /></View> : null}
        </TCard>
      )}
      {bump && sd && sd !== ti ? (
        <Row style={{ marginTop: 10 }} sq={<WxTile w="Stormy" size={40} />} title={`Your ${FULL[wdOf(sd)]} looks Stormy`} sub={`${fmtH(hours(s, sd))} busy · Plan it`} onPress={() => router.push(`/day/${sd}`)} />
      ) : null}

      <Sec title="Your week">
        <WeekStrip s={s} mon={focusMon(s)} today={ti} />
      </Sec>

      <Sec title="Picked for your week">
        <HScroll>
          {picks.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => router.push(p.go as never)}
              style={({ pressed }) => ({ width: 168, minHeight: 132, borderRadius: 18, padding: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, opacity: pressed ? 0.85 : 1, justifyContent: 'space-between' })}>
              <Sq icon={p.ic} bg={p.c} color={p.c ? '#14224F' : undefined} size={36} />
              <View style={{ marginTop: 10 }}><Txt v="med" style={{ fontSize: 14.5 }} numberOfLines={3}>{p.t}</Txt><Txt v="small" style={{ marginTop: 3 }}>{p.sub}</Txt></View>
            </Pressable>
          ))}
        </HScroll>
      </Sec>

      {/* friends parts wait for the first friend */}
      {s.friends.length ? (
        <Sec title="From friends" right={s.friends.some((f) => f.cap) ? <Pressable accessibilityRole="button" onPress={() => router.push('/home?tab=friends')}><Txt v="small" style={{ textDecorationLine: 'underline' }}>See all</Txt></Pressable> : undefined}>
          <FriendMoments s={s} />
          <Row style={{ marginTop: s.friends.some((f) => f.cap) ? 10 : 0 }} icon="cam" title="Share a moment" sub={last ? `Last shared with ${last.to} · ${last.at}` : "A photo and a caption. Your sleep and energy stay with you."} onPress={() => router.push('/share')} />
        </Sec>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
        <Icon name="info" size={14} color={C.muted} />
        <Txt v="small" style={{ flex: 1 }}>A forecast, not a score. A guide, not a diagnosis.</Txt>
      </View>
    </View>
  );
}
