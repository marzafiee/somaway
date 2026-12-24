import React, { useRef, useState } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { Btn, GradBox, Header, Note, Screen, Sec, Txt, toast } from '../src/ui/kit';
import { FriendCode } from '../src/ui/code';
import { usePal } from '../src/ui/buddies';
import { addLink } from '../src/logic/code';
import { fullName, unameOf } from '../src/logic/profile';
import { usernameText } from '../src/logic/web';
import { shareSheet } from '../src/share';
import { useStore } from '../src/store';

/** The card keeps the same colours in light and dark mode, so the saved picture always scans */
const INK = '#132139', MUTED = '#5B6577';
/** A web browser can't make a picture of the code, so it shares the username instead */
const WEB = Platform.OS === 'web';

/** My code: your friend code to show a friend, or to save and share as a picture */
export default function MyCode() {
  const s = useStore(), t = usePal(), { width } = useWindowDimensions();
  const card = useRef<React.ComponentRef<typeof View>>(null), [busy, setBusy] = useState(false);
  const u = unameOf(s), size = Math.min(width - 104, 280);
  const save = async () => {
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available here');
      const uri = await captureRef(card.current, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your SomaWay code' });
    } catch { toast("We couldn't make a picture of your code. Try again."); }
    setBusy(false);
  };
  const shareName = async () => {
    try {
      const r = await shareSheet({ message: usernameText(u) });
      if (r === 'copied') toast('Copied. Paste it in a message to a friend.');
    } catch { toast(`Couldn't open sharing. Tell your friend your username, @${u}.`); }
  };
  return (
    <Screen>
      <Header title="My code" />
      {u ? (<>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <View ref={card} collapsable={false}>
            <GradBox g={t.wel} style={{ borderRadius: 30, padding: 14 }}>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: 22, padding: 18, alignItems: 'center' }}>
                <FriendCode value={addLink(u)} size={size} label={`Your SomaWay code for @${u}`} />
                <Txt v="title" color={INK} style={{ marginTop: 12, maxWidth: size, textAlign: 'center' }} numberOfLines={1}>{fullName(s)}</Txt>
                <Txt v="small" color={MUTED} style={{ marginTop: 2 }}>@{u} on SomaWay</Txt>
              </View>
            </GradBox>
          </View>
        </View>
        <Txt v="lead" style={{ textAlign: 'center', marginTop: 14 }}>Friends scan it in SomaWay to add you. It only holds your username.</Txt>
        {s.username ? null : <Note icon="info">We picked @{u} for you. You can change it in Profile before you share your code.</Note>}
        <Btn icon="scan" label={WEB ? 'Add a friend by username' : "Scan a friend's code"} style={{ marginTop: 18 }} onPress={() => router.push('/scan')} />
        {WEB ? <Btn kind="ghost" icon="send" label="Share my username" style={{ marginTop: 10 }} onPress={shareName} />
          : <Btn kind="ghost" icon="send" label={busy ? 'Getting your picture ready' : 'Save or share my code'} disabled={busy} style={{ marginTop: 10 }} onPress={save} />}
        <Sec title="Can't scan?">
          <Txt v="body">Tell them your username, @{u}. On the scan screen, they can tap Add by username instead.</Txt>
        </Sec>
      </>) : (<>
        <Txt v="title" style={{ marginTop: 20 }}>Pick a username first</Txt>
        <Txt v="lead" style={{ marginTop: 6 }}>Your code holds your username, so friends can add you. Pick one in Profile.</Txt>
        <Btn label="Open Profile" style={{ marginTop: 18 }} onPress={() => router.push('/profile')} />
      </>)}
    </Screen>
  );
}
