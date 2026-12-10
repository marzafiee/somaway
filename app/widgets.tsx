// The Widget page from v7: previews of the five widgets with your real week.
// Real home screen widgets need a development build with a widget extension. Expo Go can't add them.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { F, useColors } from '../src/theme';
import { Btn, Card, Header, Round, Row, Screen, Sheet, Sq, Txt } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { AppIcon } from '../src/ui/buddies';
import { FriendW, WeekW, WidgetFor } from '../src/ui/widgets';
import { WIDGETS } from '../src/logic/widgets';
import { useStore } from '../src/store';

const STEPS = ['Touch and hold an empty area of your home screen.', 'Tap Edit, then Add Widget.', 'Search for SomaWay, pick a size and tap Add Widget.'];

export default function Widgets() {
  const s = useStore(), C = useColors();
  const [k, setK] = useState<number | null>(null);
  const w = k == null ? null : WIDGETS[k];
  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Widget</Txt>
      <Txt v="lead" style={{ marginTop: 10 }}>Five widgets in three sizes. Pick the ones you want on your home screen.</Txt>

      <View style={{ marginTop: 18, padding: 14, borderRadius: 26, backgroundColor: C.seg }}>
        <WeekW s={s} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
          <FriendW s={s} />
          <Txt v="small" style={{ flex: 1, fontSize: 13, lineHeight: 19 }}>The Friends widget shows the latest moment from your people.</Txt>
        </View>
      </View>

      <Card style={{ marginTop: 16, flexDirection: 'row', gap: 12 }}>
        <Icon name="info" size={18} color={C.text} />
        <View style={{ flex: 1 }}>
          <Txt v="med">Widgets need the full app</Txt>
          <Txt v="small" style={{ marginTop: 3 }}>Home screen widgets only work in a development build of SomaWay. Expo Go can't add them, so for now you can preview each one here.</Txt>
        </View>
      </Card>

      <View style={{ marginTop: 16 }}>
        {WIDGETS.map((x, i) => <Row key={x.k} sq={<Sq icon={x.ic} />} title={`${x.t} · ${x.sz}`} sub={x.d} onPress={() => setK(i)} />)}
      </View>

      <Txt v="kicker" style={{ marginTop: 14, marginBottom: 10 }}>In the full app</Txt>
      {STEPS.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.med, fontSize: 13, color: C.onPrimary }}>{i + 1}</Text></View>
          <Txt v="body" style={{ flex: 1 }}>{t}</Txt>
        </View>
      ))}
      <Btn style={{ marginTop: 8 }} label="Preview the widgets" arrow onPress={() => setK(0)} />

      <Sheet visible={!!w} onClose={() => setK(null)}>
        {w && k != null ? <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <AppIcon size={30} />
            <Txt v="med" style={{ flex: 1 }}>SomaWay</Txt>
            <Round icon="x" label="Close" size={36} onPress={() => setK(null)} />
          </View>
          <Txt v="h2" style={{ textAlign: 'center' }}>{w.t}</Txt>
          <Txt v="lead" style={{ textAlign: 'center', marginTop: 6 }}>{w.d}</Txt>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 10 }}>
            <Txt v="small">{k + 1} of {WIDGETS.length}</Txt>
            <View style={{ paddingHorizontal: 10, height: 24, borderRadius: 12, backgroundColor: C.tint, justifyContent: 'center' }}><Text style={{ fontFamily: F.med, fontSize: 12, color: C.tintText }}>{w.sz}</Text></View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, minHeight: 200 }}>
            <Arrow icon="chevL" label="Previous widget" off={k === 0} onPress={() => setK(k - 1)} />
            <View style={{ flex: 1, alignItems: w.sz === 'Small' ? 'center' : 'stretch' }}><WidgetFor k={w.k} s={s} /></View>
            <Arrow icon="chevR" label="Next widget" off={k === WIDGETS.length - 1} onPress={() => setK(k + 1)} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 16 }}>
            {WIDGETS.map((x, i) => <View key={x.k} style={{ width: i === k ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === k ? C.primary : C.border }} />)}
          </View>
          <Txt v="small" style={{ textAlign: 'center', marginTop: 14 }}>A preview with your week. Add it from your home screen once your build has widgets.</Txt>
          <Btn style={{ marginTop: 14 }} kind="light" label="Done" onPress={() => setK(null)} />
        </> : null}
      </Sheet>
    </Screen>
  );
}

function Arrow({ icon, label, off, onPress }: { icon: string; label: string; off: boolean; onPress: () => void }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} onPress={onPress} hitSlop={6}
      style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : 1 }}>
      <Icon name={icon} size={18} color={C.text} />
    </Pressable>
  );
}
