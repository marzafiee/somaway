import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, Header, PickRow, Row, Screen, Sec, Seg, Sheet, TimeSheet, Txt, Underlined, toast } from '../src/ui/kit';
import { Initials } from '../src/ui/parts';
import { Icon } from '../src/ui/icons';
import { BuddyArt, MyAvatar, usePal } from '../src/ui/buddies';
import { artBg, avColors, avIs, AV_ART, aicName, cleanUname, initialOf, inkOn, suggestUname } from '../src/logic/profile';
import { usesGooglePhoto } from '../src/logic/google';
import { DAYS, durM, fmtH, type Day } from '../src/logic/dates';
import { initials } from '../src/logic/ask';
import { useNameCheck } from '../src/server';
import { checkNote, type NameCheck } from '../src/logic/namecheck';
import { deleteSup, newSupId, saveSup, setAvatar, update, useStore } from '../src/store';
import type { MyAv, State, Sup } from '../src/logic/types';
import { WorkplacesSec } from '../src/ui/places';
import { AVATAR_MAX } from '../src/logic/web';
import { keepablePhoto } from '../src/photo';
import { SAMPLE_PLACE } from '../src/logic/sample';

const PR: Record<string, [Sup['pr'], Sup['ob']]> = { she: ['she', 'her'], he: ['he', 'him'], they: ['they', 'them'] };

export default function Profile() {
  const s = useStore(), C = useColors();
  const p = useLocalSearchParams<{ add?: string }>();
  const [ed, setEd] = useState<Sup | null>(p.add ? { id: '', name: '', role: '', place: '', phone: '', pr: 'they', ob: 'them' } : null);
  const [cls, setCls] = useState(s.classes || { days: [] as Day[], start: '8:00 AM', end: '11:00 AM' });
  const [tp, setTp] = useState<null | 'start' | 'end'>(null);
  const [pick, setPick] = useState(false);
  const [u0] = useState(s.username); // the username when Profile opened: checked once you change it
  const nc = useNameCheck(s.username, u0, s.demo);
  const set = (k: 'name' | 'lastName' | 'username' | 'school', v: string) => update((d) => { d[k] = k === 'username' ? cleanUname(v) : v; });
  const saveCls = (c: typeof cls) => { setCls(c); update((d) => { d.classes = c.days.length ? c : null; }); };
  const m = durM(cls.start, cls.end);
  return (
    <Screen>
      <Header />
      <Txt v="h1" style={{ marginTop: 6 }}>Profile</Txt>
      <View style={{ alignItems: 'center', marginTop: 18 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change your photo" onPress={() => setPick(true)}>
          <MyAvatar size={104} />
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 38, height: 38, borderRadius: 19, backgroundColor: C.primary, borderWidth: 3, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="cam" size={16} color={C.onPrimary} />
          </View>
        </Pressable>
        <Underlined size={13.5} align="center" style={{ marginTop: 10 }} onPress={() => setPick(true)}>{s.avatar ? 'Change photo' : 'Add a photo'}</Underlined>
      </View>
      <Sec title="About you">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="First name" value={s.name} onChange={(t) => set('name', t)} placeholder="e.g. Efua" /></View>
          <View style={{ flex: 1 }}><Field label="Last name" opt value={s.lastName} onChange={(t) => set('lastName', t)} placeholder="e.g. Mensah" /></View>
        </View>
        <Field label="Username" value={s.username} onChange={(t) => set('username', t)} prefix="@" placeholder={suggestUname(s) || 'yourname'} maxLength={24} />
        <NameLine c={nc} />
        <Row icon="qr" title="My code" sub="Friends scan it to add you" onPress={() => router.push('/code')} />
        <Field label="School" opt value={s.school} onChange={(t) => set('school', t)} placeholder="Your school or university" />
      </Sec>
      <WorkplacesSec />
      <Sec title="Who to message">
        {s.sups.map((x) => <Row key={x.id} sq={<Initials text={initials(x.name)} />} title={x.name} sub={`${x.role}${x.place ? ', ' + x.place : ''}${x.phone ? ' · ' + x.phone : ' · No WhatsApp number'}`} onPress={() => setEd({ ...x })} />)}
        <Row icon="plus" title="Add supervisor" sub="Then pick them on a shift" onPress={() => setEd({ id: '', name: '', role: '', place: s.sups[0]?.place || '', phone: '', pr: 'they', ob: 'them' })} />
        <Txt v="small">Messages open in WhatsApp or your phone's share sheet. SomaWay never sends anything on its own.</Txt>
      </Sec>
      <Sec title="Your classes">
        <Card>
          <Txt v="kicker" style={{ marginBottom: 8 }}>Days</Txt>
          <Chips>{DAYS.map((d) => <Chip key={d} small label={d} on={cls.days.includes(d)} onPress={() => saveCls({ ...cls, days: cls.days.includes(d) ? cls.days.filter((x) => x !== d) : DAYS.filter((x) => cls.days.includes(x) || x === d) })} />)}</Chips>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            <PickRow label="First class" value={cls.start} onPress={() => setTp('start')} />
            <PickRow label="Last class ends" value={cls.end} onPress={() => setTp('end')} />
          </View>
          <Txt v="small" style={{ marginTop: 8 }}>{cls.days.length ? (m ? `${fmtH(m / 60)} of classes a day` : '') : 'No classes added. Pick days to count them in your busy hours.'}</Txt>
        </Card>
      </Sec>
      <PhotoSheet s={s} visible={pick} onClose={() => setPick(false)} />
      <TimeSheet visible={!!tp} title={tp === 'start' ? 'First class' : 'Last class ends'} value={tp ? cls[tp] : ''} onClose={() => setTp(null)} onDone={(t) => { if (t && tp) saveCls({ ...cls, [tp]: t }); }} />
      <Sheet visible={!!ed} onClose={() => setEd(null)} title={ed?.id ? 'Edit supervisor' : 'Add supervisor'}>
        {ed ? <>
          <Field label="Name" value={ed.name} onChange={(t) => setEd({ ...ed, name: t })} placeholder="e.g. Mrs. Boateng" />
          <Field label="Role" opt value={ed.role} onChange={(t) => setEd({ ...ed, role: t })} placeholder="e.g. Shift supervisor" />
          <Field label="Workplace" value={ed.place} onChange={(t) => setEd({ ...ed, place: t })} placeholder={`e.g. ${SAMPLE_PLACE}`} />
          <Field label="WhatsApp number" opt value={ed.phone || ''} onChange={(t) => setEd({ ...ed, phone: t })} placeholder="e.g. 024 123 4567" keyboard="phone-pad" />
          <Txt v="kicker" style={{ marginBottom: 8 }}>In messages, call them</Txt>
          <Seg options={[['she', 'She'], ['he', 'He'], ['they', 'They']]} value={ed.pr} onChange={(v) => setEd({ ...ed, pr: PR[v][0], ob: PR[v][1] })} />
          <Btn style={{ marginTop: 16 }} label="Save" disabled={!ed.name.trim()} onPress={() => { saveSup({ ...ed, id: ed.id || newSupId(s), name: ed.name.trim(), role: ed.role.trim() || 'Supervisor', place: ed.place.trim(), phone: (ed.phone || '').trim() }); setEd(null); toast('Saved'); }} />
          {ed.id ? <Btn kind="danger" style={{ marginTop: 6 }} label="Remove" onPress={() => { deleteSup(ed.id); setEd(null); toast('Removed'); }} /> : null}
          <Txt v="small" style={{ marginTop: 8 }}>Only used to address your messages.</Txt>
        </> : null}
      </Sheet>
    </Screen>
  );
}

/** The line under Username: the usual hint, or whether the username you typed is free.
 *  Android reads the change out (live region). iPhone reads out free or taken once the answer comes. */
function NameLine({ c }: { c: NameCheck }) {
  const C = useColors(), note = checkNote(c), done = c.k === 'free' || c.k === 'taken';
  useEffect(() => { if (done && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(note); }, [done, note]);
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -8, marginBottom: 14 }}>
      {done ? <Icon name={c.k === 'free' ? 'check' : 'x'} size={16} color={c.k === 'free' ? C.ok : C.danger} /> : null}
      <Txt v="small" color={done ? C.text : undefined} style={{ flex: 1 }}>{note}</Txt>
    </View>
  );
}

/** "Your photo": take one, pick one, or use a buddy or your initial */
function PhotoSheet({ s, visible, onClose }: { s: State; visible: boolean; onClose: () => void }) {
  const C = useColors(), v = usePal().pv, a = s.avatar, ini = initialOf(s.name), { width } = useWindowDimensions();
  const D = Math.floor((Math.min(width, 520) - 40 - 30) / 6), inner = D - 11;
  const gp = s.google && !usesGooglePhoto(s) ? s.google.photo : '';
  const photo = async (cam: boolean) => {
    try {
      if (cam) { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) { toast('Camera is off for SomaWay. You can pick a photo instead.'); return; } }
      const o: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] };
      const r = cam ? await ImagePicker.launchCameraAsync({ ...o, cameraType: ImagePicker.CameraType.front }) : await ImagePicker.launchImageLibraryAsync(o);
      const picked = !r.canceled && r.assets && r.assets[0] ? r.assets[0].uri : '';
      if (!picked) return;
      const uri = await keepablePhoto(picked, AVATAR_MAX); // a web browser keeps a small copy
      if (!uri) { toast('We could not open that photo. Try another one.'); return; }
      // TODO(menu-v7): copy the photo into the app's own storage (needs expo-file-system, not installed) so the phone can't clear it
      setAvatar({ k: 'photo', uri }); onClose(); toast('Photo updated');
    } catch { toast('We could not open that photo. Try another one.'); }
  };
  const opt = (key: string, o: MyAv | null, label: string, child: React.ReactNode) => {
    const on = avIs(a, o);
    return (
      <Pressable key={key} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={() => setAvatar(o)}
        style={({ pressed }) => ({ width: D, height: D, borderRadius: D / 2, padding: 3, borderWidth: 2.5, borderColor: on ? C.tabOnIcon : 'transparent', opacity: pressed ? 0.8 : 1 })}>
        <View style={{ width: inner, height: inner, borderRadius: inner / 2, overflow: 'hidden' }}>{child}</View>
      </Pressable>
    );
  };
  const cols = avColors(v);
  return (
    <Sheet visible={visible} onClose={onClose} title="Your photo">
      <View style={{ alignItems: 'center', marginBottom: 16 }}><MyAvatar size={84} /></View>
      <Row icon="cam" title="Take a photo" sub="Opens your front camera" chev={false} onPress={() => photo(true)} />
      <Row icon="grid" title="Choose from your photos" sub="Friends see it next to your moments" chev={false} onPress={() => photo(false)} />
      {gp ? <Row sq={<Image source={{ uri: gp }} accessibilityIgnoresInvertColors style={{ width: 40, height: 40, borderRadius: 11 }} />} title="Use your Google photo" sub={s.google?.email} chev={false}
        onPress={() => { setAvatar({ k: 'photo', uri: gp }); onClose(); toast('Photo updated'); }} /> : null}
      <Txt v="kicker" style={{ fontSize: 15, marginTop: 10, marginBottom: 8 }}>Or pick a buddy</Txt>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {AV_ART.map((id) => opt('a' + id, { k: 'art', id }, aicName(id), <BuddyArt id={id} size={inner} bg={artBg(id, v)} />))}
      </View>
      <Txt v="kicker" style={{ fontSize: 15, marginTop: 16, marginBottom: 8 }}>Or use your initial</Txt>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {cols.map((bg, i) => opt('c' + i, i === 0 ? null : { k: 'ini', c: i }, `Your initial, colour ${i + 1}`,
          <View style={{ flex: 1, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Txt v="med" color={inkOn(bg)} style={{ fontSize: inner * 0.42 }}>{ini}</Txt></View>))}
      </View>
      <Btn style={{ marginTop: 20 }} label="Done" arrow onPress={onClose} />
      {a && a.k === 'photo' ? <Btn kind="ghost" style={{ marginTop: 8 }} label="Remove photo" onPress={() => setAvatar(null)} /> : null}
    </Sheet>
  );
}
