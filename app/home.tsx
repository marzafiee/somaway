import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, useColors } from '../src/theme';
import { Btn, Row, Screen, Sheet, Txt, toast } from '../src/ui/kit';
import { Avatar, WxTile } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { fcKeep, fcShown, fcYes, useStore } from '../src/store';
import { FULL, fmtH, wdOf } from '../src/logic/dates';
import { clsH, hours, shiftOn, todayIso, live } from '../src/logic/forecast';
import { lwRows } from '../src/logic/body';
import { PALETTES } from '../src/theme';
import { QuickCheckin } from '../src/ui/quick';
import Today from '../src/screens/Today';
import Week from '../src/screens/Week';
import Body from '../src/screens/Body';
import Friends from '../src/screens/Friends';

type Tab = 'today' | 'week' | 'body' | 'friends';
const TABS: [Tab, string, string][] = [['today', 'Today', 'home'], ['week', 'Week', 'cal'], ['body', 'Body', 'heart'], ['friends', 'Friends', 'people']];

export default function Home() {
  const s = useStore(), C = useColors(), ins = useSafeAreaInsets();
  const p = useLocalSearchParams<{ tab?: string; sug?: string }>();
  const [tab, setTab] = useState<Tab>((p.tab as Tab) || 'today');
  const [view, setView] = useState<'week' | 'month'>('week');
  const [add, setAdd] = useState(false), [menu, setMenu] = useState(false), [sug, setSug] = useState(false);
  useEffect(() => { if (p.tab) setTab(p.tab as Tab); }, [p.tab]);
  const g = s.fcSug;
  // ask about a forecast change when the app opens, not in the middle of something
  useEffect(() => {
    if (g && g.status === 'pending' && (!g.shown || p.sug) && tab === 'today') { const t = setTimeout(() => { setSug(true); fcShown(); }, 500); return () => clearTimeout(t); }
  }, [g?.iso, g?.status, p.sug, tab]);
  if (!s.onboarded) return null;
  const ti = todayIso(s);
  const go = (u: string) => { setAdd(false); setMenu(false); setTimeout(() => router.push(u as never), 60); };
  const src = g ? lwRows(s).find((r) => r.iso === g.src) : null;
  const ctx = g ? (() => { const sh = !!shiftOn(s, g.iso), c = clsH(s, g.iso) > 0; return sh && c ? 'class straight into your shift' : sh ? 'a shift' : fmtH(hours(s, g.iso)) + ' busy'; })() : '';
  const todo = s.items.filter((i) => i.type === 'deadline' && live(i) && i.date >= ti).length;
  const pal = PALETTES.find((x) => x.id === s.pal)?.name || 'Midnight';
  const unread = Object.values(s.unread || {}).reduce((a, b) => a + b, 0);

  return (
    <Screen below={
      <View style={{ flexDirection: 'row', backgroundColor: C.tab, borderTopWidth: 1, borderColor: C.tabBorder, paddingTop: 7, paddingHorizontal: 6, paddingBottom: Math.max(ins.bottom - 7, 10) }}>
        {TABS.map(([k, l, ic], i) => (
          <React.Fragment key={k}>
            {i === 2 ? (
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Check in or add something" onPress={() => setAdd(true)} hitSlop={4}
                  style={({ pressed }) => ({ position: 'absolute', top: -30, width: 58, height: 58, borderRadius: 29, borderWidth: 4, borderColor: C.plusRing, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }],
                    shadowColor: '#14224F', shadowOpacity: 0.28, shadowRadius: 9, shadowOffset: { width: 0, height: 8 }, elevation: 6 })}>
                  <Icon name="plus" size={26} color={C.onPrimary} />
                </Pressable>
              </View>
            ) : null}
            <Pressable accessibilityRole="tab" accessibilityLabel={l} accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', gap: 3, paddingTop: 2, minHeight: 42 }}>
              <View>
                <Icon name={ic} size={23} color={tab === k ? C.tabOnIcon : C.tabOff} />
                {k === 'friends' && unread ? <View accessibilityLabel="New messages" style={{ position: 'absolute', top: -1, right: -3, width: 9, height: 9, borderRadius: 5, backgroundColor: '#D2463C', borderWidth: 1.5, borderColor: C.tab }} /> : null}
              </View>
              <Text style={{ fontFamily: tab === k ? F.med : F.body, fontSize: 12, color: tab === k ? C.tabOn : C.tabOff }}>{l}</Text>
            </Pressable>
          </React.Fragment>
        ))}
      </View>
    }>
      <View style={{ paddingBottom: 90 }}>
        {tab === 'today' ? <Today s={s} onMenu={() => setMenu(true)} /> : tab === 'week' ? <Week s={s} view={view} setView={setView} /> : tab === 'body' ? <Body s={s} onMenu={() => setMenu(true)} /> : <Friends s={s} onMenu={() => setMenu(true)} />}
      </View>

      <Sheet visible={add} onClose={() => setAdd(false)} title="Add">
        <View style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 20, padding: 16 }}>
          <QuickCheckin s={s} inSheet onDone={() => setAdd(false)} />
        </View>
        <Pressable accessibilityRole="button" onPress={() => go('/checkin?pick=1')} style={{ alignSelf: 'center', paddingVertical: 12, marginTop: 2 }}>
          <Txt v="med" style={{ fontSize: 13, textDecorationLine: 'underline' }}>Check in for another day</Txt>
        </Pressable>
        <Txt v="sec" style={{ marginTop: 4, marginBottom: 10, fontFamily: F.body, fontSize: 15 }}>Add to your week</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[['shift', 'Shift', 'shift'], ['deadline', 'Deadline', 'flag'], ['class', 'Class', 'book'], ['activity', 'Activity', 'star']].map(([t, l, ic]) => (
            <Pressable key={t} accessibilityRole="button" onPress={() => go(t === 'class' ? '/profile' : `/edit?type=${t}`)} style={({ pressed }) => ({ width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, opacity: pressed ? 0.8 : 1 })}>
              <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} size={18} color={C.tintText} /></View>
              <Txt v="body">{l}</Txt>
            </Pressable>
          ))}
        </View>
      </Sheet>

      <Sheet visible={menu} onClose={() => setMenu(false)} title="SomaWay">
        <Row sq={<Avatar name={s.name} />} title={s.name || 'You'} sub={`${s.username ? '@' + s.username + ' · ' : ''}Your profile`} onPress={() => go('/profile')} />
        <Txt v="kicker" style={{ marginTop: 10, marginBottom: 8 }}>Your plans</Txt>
        <Row icon="send" title="Your requests" badge={s.reqs.length || undefined} onPress={() => go('/list?kind=requests')} />
        <Row icon="flag" title="Deadlines" badge={todo || undefined} onPress={() => go('/list?kind=deadlines')} />
        <Row icon="shift" title="Shifts" badge={s.items.filter((i) => i.type === 'shift' && i.repeat && !i.until).length || undefined} onPress={() => go('/list?kind=shifts')} />
        <Row icon="star" title="Extracurriculars" onPress={() => go('/list?kind=activities')} />
        <Txt v="kicker" style={{ marginTop: 10, marginBottom: 8 }}>People</Txt>
        <Row icon="user" title="Supervisors" badge={s.sups.length || undefined} onPress={() => go('/profile')} />
        <Row icon="people" title="Friends and groups" onPress={() => { setMenu(false); setTab('friends'); }} />
        <Txt v="kicker" style={{ marginTop: 10, marginBottom: 8 }}>App</Txt>
        <Row icon="palette" title="Theme" sub={pal} onPress={() => go('/themes')} />
        <Row icon="sliders" title="Settings" onPress={() => go('/settings')} />
        <Row icon="book" title="How SomaWay works" onPress={() => go('/learn/about')} />
        <Txt v="small" style={{ textAlign: 'center', marginTop: 10 }}>SomaWay 1.0 · made by SomaLab{s.demo ? ' · Demo week' : ''}</Txt>
      </Sheet>

      <Sheet visible={sug && !!g && g.status === 'pending'} onClose={() => setSug(false)} title={g ? `Update ${FULL[wdOf(g.iso)]}'s forecast?` : ''}>
        {g ? <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, marginVertical: 8 }}>
            <View style={{ alignItems: 'center' }}><WxTile w={g.from} size={56} /><Txt v="med" style={{ marginTop: 6 }}>{g.from}</Txt><Txt v="small">Now</Txt></View>
            <Icon name="arrow" size={22} color={C.muted} />
            <View style={{ alignItems: 'center' }}><WxTile w={g.to} size={56} /><Txt v="med" style={{ marginTop: 6 }}>{g.to}</Txt><Txt v="small">Suggested</Txt></View>
          </View>
          <Txt v="lead" style={{ marginBottom: 16 }}>{FULL[wdOf(g.iso)]} has {ctx}, like last {FULL[wdOf(g.iso)]}. You said that day felt {g.dir} than {src ? src.fc : g.from}.</Txt>
          <Btn label={`Yes, make it ${g.to}`} onPress={() => { fcYes(); setSug(false); toast(`${FULL[wdOf(g.iso)]} is now ${g.to}. Undo it from that day any time.`); }} />
          <Btn kind="light" style={{ marginTop: 10 }} label={`Keep it ${g.from}`} onPress={() => { fcKeep(); setSug(false); toast(`Kept ${FULL[wdOf(g.iso)]} as ${g.from}`); }} />
          <Txt v="small" style={{ textAlign: 'center', marginTop: 12 }}>SomaWay never changes your forecast without asking.</Txt>
        </> : null}
      </Sheet>
    </Screen>
  );
}
