import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { router } from 'expo-router';
import { F, useColors, type Colors } from '../theme';
import { Btn, Card, Chip, Chips, Sec, TCard, Txt, toast } from '../ui/kit';
import { EnergyRow, Avatar } from '../ui/parts';
import { Battery, Icon } from '../ui/icons';
import { wkRange, weekIsos, wdOf, wkOf } from '../logic/dates';
import { isFirstWeek, todayIso } from '../logic/forecast';
import { bodyMon, bodyOf, ciDays, commonTags, lwk, noticed, story, tiles, UNLOCK, words, type LRow } from '../logic/body';
import { nvNote, nvSet } from '../store';
import type { State } from '../logic/types';

export function Tiles({ s }: { s: State }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {tiles(s).map((t) => (
        <View key={t.l} style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 10, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{t.ic === 'bat' ? <Battery n={1} size={16} color={C.muted} /> : <Icon name={t.ic} size={14} color={C.muted} />}<Txt v="small" style={{ fontSize: 12 }}>{t.l}</Txt></View>
          <Txt v="title">{t.v}</Txt>
          <Txt v="small" style={{ fontSize: 11.5 }} numberOfLines={2}>{t.s}</Txt>
        </View>
      ))}
    </View>
  );
}

function chartXml(L: LRow[], w: number, C: Colors) {
  const H = 150, x0 = 26, cw = (w - x0 - 4) / 7, top = 8, bot = 22, max = 12;
  const y = (h: number) => top + (H - top - bot) * (1 - Math.min(h, max) / max);
  let s = `<svg viewBox="0 0 ${w} ${H}" width="${w}" height="${H}">`;
  [0, 5, 10].forEach((g) => { s += `<line x1="${x0}" x2="${w}" y1="${y(g)}" y2="${y(g)}" stroke="${C.border}" stroke-width="1"/><text x="0" y="${y(g) + 4}" font-size="10" fill="${C.muted}">${g}h</text>`; });
  L.forEach((x, i) => { if (x.sl == null) return; const cx = x0 + cw * i + cw / 2, bw = Math.min(18, cw * 0.5); s += `<rect x="${cx - bw / 2}" y="${y(x.sl)}" width="${bw}" height="${y(0) - y(x.sl)}" rx="4" fill="${x.sl < 6 ? C.primary : C.tint}"/>`; });
  const pts = L.filter((x) => !x.fut).map((x) => `${x0 + cw * L.indexOf(x) + cw / 2},${y(x.h)}`).join(' ');
  if (pts) s += `<polyline fill="none" stroke="${C.text}" stroke-width="2" stroke-linejoin="round" points="${pts}"/>`;
  L.forEach((x, i) => { if (x.fut) return; s += `<circle cx="${x0 + cw * i + cw / 2}" cy="${y(x.h)}" r="3.6" fill="${C.surface}" stroke="${C.text}" stroke-width="2"/>`; });
  L.forEach((x, i) => { s += `<text x="${x0 + cw * i + cw / 2}" y="${H - 4}" font-size="10.5" text-anchor="middle" fill="${C.muted}">${x.d}</text>`; });
  return s + '</svg>';
}
export function SleepChart({ s }: { s: State }) {
  const C = useColors(), [w, setW] = useState(0), L = lwk(s);
  return (
    <Card style={{ padding: 14 }}>
      <Txt v="kicker">Sleep vs busy hours</Txt>
      <View style={{ marginTop: 10 }} onLayout={(e) => setW(Math.floor(e.nativeEvent.layout.width))}>{w ? <SvgXml xml={chartXml(L, w, C)} width={w} height={150} /> : <View style={{ height: 150 }} />}</View>
      <View style={{ flexDirection: 'row', gap: 14, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: C.tint }} /><Txt v="small" style={{ fontSize: 12 }}>Sleep (dark: under 6h)</Txt></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: C.text }} /><Txt v="small" style={{ fontSize: 12 }}>Busy hours</Txt></View>
      </View>
    </Card>
  );
}
export function EnergyCard({ s, title = 'Energy by day', rows }: { s: State; title?: string; rows?: LRow[] }) {
  const L = rows || lwk(s);
  return (
    <Card style={{ padding: 14 }}>
      <Txt v="kicker" style={{ marginBottom: 10 }}>{title}</Txt>
      <EnergyRow today={todayIso(s)} rows={L.map((x) => ({ d: x.d, iso: x.iso, fut: x.fut, en: x.en, n: x.ent ? x.ent.length : 0 }))} />
    </Card>
  );
}
function Locked({ title, need, have }: { title: string; need: number; have: number }) {
  const C = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.border, borderRadius: 17, padding: 14, marginTop: 10 }}>
      <Icon name="lock" size={18} color={C.muted} />
      <View style={{ flex: 1 }}><Txt v="med">{title}</Txt><Txt v="small">Unlocks after {need} days · {need - have} more to go</Txt></View>
    </View>
  );
}
export function Words({ s }: { s: State }) {
  const C = useColors(), w = words(s);
  if (!w) return <Card><Txt v="lead" style={{ marginTop: 0 }}>Pick a word or two when you check in. They show up here, next to your busy days.</Txt></Card>;
  return (
    <Card>
      {w.groups.map((g, k) => (
        <View key={g.label} style={{ marginTop: k ? 12 : 0 }}>
          <Txt v="small" style={{ marginBottom: 8 }}>{g.label}</Txt>
          <Chips>{g.chips.map(([t, n]) => <View key={t} style={{ flexDirection: 'row', gap: 5, alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 100, paddingVertical: 6, paddingHorizontal: 11, marginRight: 6, marginBottom: 6 }}><Txt v="med" style={{ fontSize: 13 }}>{t}</Txt><Txt v="small" style={{ fontSize: 12 }}>×{n}</Txt></View>)}</Chips>
        </View>
      ))}
      <Txt v="med" style={{ marginTop: 8 }}>{w.ins}</Txt>
      <Txt v="small" style={{ marginTop: 4 }}>Your words, not a diagnosis.</Txt>
    </Card>
  );
}
function Noticed({ s }: { s: State }) {
  const C = useColors(), N = noticed(s);
  if (!N.length) return null;
  return (
    <Sec title="What we noticed">
      <Txt v="lead" style={{ marginTop: -4, marginBottom: 10 }}>Tell us if these fit. You know your body best.</Txt>
      {N.map((n) => {
        const v = s.nv[n.k];
        return (
          <Card key={n.k} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={n.ic} size={20} color={C.tintText} /></View>
              <View style={{ flex: 1 }}>
                <Txt v="med">{n.t}</Txt>
                <Txt v="small" style={{ marginTop: 2 }}>{n.s}</Txt>
                <Chips style={{ marginTop: 10 }}>
                  <Chip small label="Sounds like me" icon={v === 'yes' ? 'check' : undefined} on={v === 'yes'} onPress={() => { nvSet(n.k, 'yes'); toast(v === 'yes' ? 'Answer cleared' : 'Kept in your patterns'); }} />
                  <Chip small label="Not really" on={v === 'no'} onPress={() => { nvSet(n.k, 'no'); toast(v === 'no' ? 'Answer cleared' : "Got it. We'll stop using this one"); }} />
                </Chips>
                {v === 'yes' ? <Txt v="small">Kept. We'll keep an eye on it.</Txt> : null}
                {v === 'no' ? (
                  <View>
                    <Txt v="small" style={{ marginBottom: 6 }}>What's closer? Optional</Txt>
                    <TextInput defaultValue={s.nvNote[n.k] || ''} onEndEditing={(e) => nvNote(n.k, e.nativeEvent.text)} placeholder="e.g. Late nights on my phone" placeholderTextColor={C.muted} multiline
                      style={{ minHeight: 60, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 10, fontFamily: F.body, fontSize: 14, color: C.text, textAlignVertical: 'top' }} />
                    <Txt v="small" style={{ marginTop: 6 }}>Got it. We'll stop using this one.</Txt>
                  </View>
                ) : null}
              </View>
            </View>
          </Card>
        );
      })}
    </Sec>
  );
}

export default function Body({ s, onMenu }: { s: State; onMenu: () => void }) {
  const C = useColors(), ti = todayIso(s), n = ciDays(s), first = isFirstWeek(s), mon = bodyMon(s);
  const st = story(s), common = commonTags(s);
  const open = (k: keyof typeof UNLOCK) => s.demo || n >= UNLOCK[k];
  const thisMon = wkOf(ti), showNow = mon !== thisMon;
  const nowRows = weekIsos(thisMon).map((iso) => { const b = iso <= ti ? bodyOf(s, iso) : null; return { d: wdOf(iso), iso, fut: iso > ti, en: b && b.en != null ? b.en : null, n: b && b.ent ? b.ent.length : 0 }; });
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <View style={{ flex: 1 }}><Txt v="kicker">{first ? 'This week' : 'Last week'} · {wkRange(mon)}</Txt><Txt v="h1" style={{ marginTop: 4 }}>Body</Txt></View>
        <Avatar name={s.name} size={44} onPress={onMenu} />
      </View>
      {!s.demo && n < UNLOCK.noticed ? (
        <Card style={{ marginTop: 16 }}>
          <Txt v="kicker">Your body, over time</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 6 }}><Txt v="big">{String(n)}</Txt><Txt v="lead" style={{ marginBottom: 8 }}>days of check-ins so far</Txt></View>
          <Txt v="lead" style={{ marginTop: 4 }}>{n < UNLOCK.avg ? `Check in ${UNLOCK.avg - n} more ${UNLOCK.avg - n === 1 ? 'day' : 'days'} to unlock your averages and the sleep chart.` : `Check in ${UNLOCK.noticed - n} more ${UNLOCK.noticed - n === 1 ? 'day' : 'days'} to see what we notice.`}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn small label="Check in now" onPress={() => router.push('/checkin')} />
            <Btn small kind="ghost" label="Add a missed day" onPress={() => router.push('/checkin?pick=1')} />
          </View>
        </Card>
      ) : null}
      {open('avg') ? <TCard style={{ marginTop: 16 }}><Txt v="kicker">{first ? 'This week' : 'Last week'}</Txt><Txt v="title" style={{ marginTop: 8 }}>{st.t}</Txt><Txt v="lead" style={{ marginTop: 4 }}>{st.s}</Txt></TCard> : null}
      {showNow && nowRows.some((x) => x.en != null) ? <View style={{ marginTop: 12 }}><Card style={{ padding: 14 }}><Txt v="kicker" style={{ marginBottom: 10 }}>This week so far</Txt><EnergyRow today={ti} rows={nowRows} /></Card></View> : null}
      <View style={{ marginTop: 12 }}>{open('avg') ? <Tiles s={s} /> : <Locked title="Your averages" need={UNLOCK.avg} have={n} />}</View>
      <Sec title="In your words">{open('words') ? <Words s={s} /> : <Locked title="In your words" need={UNLOCK.words} have={n} />}</Sec>
      <View style={{ marginTop: 12 }}>{open('chart') ? <SleepChart s={s} /> : <Locked title="Sleep vs busy hours" need={UNLOCK.chart} have={n} />}</View>
      <View style={{ marginTop: 12 }}><EnergyCard s={s} /></View>
      {open('noticed') ? <Noticed s={s} /> : <Locked title="What we noticed" need={UNLOCK.noticed} have={n} />}
      {common.length ? (
        <Sec title="Most common">
          {open('tags') ? <Chips>{common.map(([t, k]) => <View key={t} style={{ flexDirection: 'row', gap: 5, alignItems: 'center', borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, borderRadius: 100, paddingVertical: 7, paddingHorizontal: 12, marginRight: 6, marginBottom: 6 }}><Txt v="med" style={{ fontSize: 13 }}>{t}</Txt><Txt v="small" style={{ fontSize: 12 }}>×{k}</Txt></View>)}</Chips> : <Locked title="Most common tags" need={UNLOCK.tags} have={n} />}
        </Sec>
      ) : null}
      <Txt v="small" style={{ marginTop: 16 }}>Patterns, not causes. A guide, not a diagnosis.</Txt>
    </View>
  );
}
