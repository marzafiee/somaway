import React, { useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useColors } from '../src/theme';
import { Btn, Card, Chip, Chips, Field, Header, Screen, Sec, Toggle, Txt, toast } from '../src/ui/kit';
import { Icon } from '../src/ui/icons';
import { BL } from '../src/logic/body';
import { energyNow, todayIso } from '../src/logic/forecast';
import { MOMENT_MAX } from '../src/logic/web';
import { keepablePhoto } from '../src/photo';
import { shareSheet, type Shared } from '../src/share';
import { stamp, update, useStore } from '../src/store';

export default function ShareMoment() {
  const s = useStore(), C = useColors();
  const [photo, setPhoto] = useState<string | null>(null), [cap, setCap] = useState(''), [en, setEn] = useState(false);
  const [to, setTo] = useState(s.groups[0]?.name || 'Friends');
  const e = energyNow(s);
  const pick = async (cam: boolean) => {
    try {
      if (cam) { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) { toast('Camera is off for SomaWay. You can pick a photo instead.'); return; } }
      const r = cam ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [4, 3] }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [4, 3] });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const kept = await keepablePhoto(r.assets[0].uri, MOMENT_MAX);
      if (!kept) { toast("We couldn't use that photo. Try another one."); return; }
      setPhoto(kept);
    } catch { toast("Couldn't open the camera"); }
  };
  const send = async () => {
    const line = `${cap.trim()}${en && e != null ? ` (energy: ${BL[e]})` : ''}`;
    update((d) => { d.moments.push({ id: d.nextId++, at: stamp(d).replace(/^\w+ /, ''), iso: todayIso(d), to, caption: cap.trim(), en: en ? e : null, photo: photo || undefined }); });
    // a web browser can't share the kept photo, so it shares the caption
    const content = photo && Platform.OS !== 'web' ? { message: line, url: photo } : { message: line || 'A moment from my day' };
    let r: Shared | null = null;
    try { r = await shareSheet(content); } catch { /* no share sheet here */ }
    toast(r === 'copied' ? `Saved for ${to}. Your caption is copied, so you can paste it in your chat.` : `Shared with ${to}`);
    router.back();
  };
  const groups = [...s.groups.map((g) => g.name), 'Friends'];
  return (
    <Screen footer={<Btn label={`Send to ${to}`} icon="send" disabled={!photo && !cap.trim()} onPress={send} />}>
      <Header title="Share a moment" />
      <Txt v="h1">Share a moment</Txt>
      <Txt v="lead">Friends see a photo and a caption. Your sleep and energy stay with you.</Txt>
      <Card style={{ marginTop: 14, alignItems: 'center' }}>
        {photo ? <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 14 }} /> : <View style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: C.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name="cam" size={34} color={C.tintText} /></View>}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Btn small icon="cam" label={photo ? 'Retake' : 'Take a photo'} onPress={() => pick(true)} />
          <Btn small kind="light" label="Pick a photo" onPress={() => pick(false)} />
        </View>
      </Card>
      <Sec title="Caption"><Field value={cap} onChange={setCap} placeholder="e.g. library till 9" maxLength={80} /></Sec>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><Txt v="med">Add my energy</Txt><Txt v="small">{e != null ? `Shows "${BL[e]}" with your moment.` : 'Check in first to add it.'} Off by default.</Txt></View>
        <Toggle label="Add my energy" value={en && e != null} onChange={(v) => setEn(v)} />
      </Card>
      <Sec title="Send to"><Chips>{groups.map((g) => <Chip key={g} label={g} on={to === g} onPress={() => setTo(g)} />)}</Chips></Sec>
      <Card>
        <Txt v="med">They'll see</Txt><Txt v="small">Your photo and caption{en && e != null ? `, and "${BL[e]}"` : ''}</Txt>
        <Txt v="med" style={{ marginTop: 8 }}>Not shared</Txt><Txt v="small">Sleep, your tags, notes</Txt>
      </Card>
      <Txt v="small" style={{ marginTop: 10 }}>Your phone's share sheet opens so you can pick the chat.</Txt>
    </Screen>
  );
}
