import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Header, Screen, Txt, toast } from '../../src/ui/kit';
import { Initials } from '../../src/ui/parts';
import { first } from '../../src/ui/friends';
import { initials } from '../../src/logic/ask';
import { DIR } from '../../src/logic/demo';
import { validUname } from '../../src/logic/code';
import { unameOf } from '../../src/logic/profile';
import { addNote, cardAction } from '../../src/logic/server';
import { acceptFriend, askFriend, errorMsg, signInForFriends, useFindMode } from '../../src/server';
import { acceptFriendReq, useStore } from '../../src/store';

/** The add-friend card that a friend's code (or a somaway://add/<username> link) opens.
 *  Add and Accept only go through SomaWay's server. Signed out, it offers sign-in instead.
 *  With no server or in the demo, it shows who it is, with no way to add them. */
export default function AddFriend() {
  const s = useStore(), p = useLocalSearchParams<{ u: string }>(), mode = useFindMode(s.demo), [busy, setBusy] = useState(false);
  const u = validUname(String(p.u || ''));
  const known = [...s.friends, ...s.freq, ...s.sent, ...(s.demo ? DIR : [])].find((f) => f.u === u);
  const short = known ? first(known.n) : `@${u}`, asked = s.freq.find((f) => f.u === u);
  const friends = () => router.replace('/home?tab=friends' as never);
  const back = () => (router.canGoBack() ? router.back() : friends());
  /** One tap at a time. Each step goes to the server first. If it fails, nothing changes on this phone. */
  const once = (f: () => Promise<void>) => async () => { if (busy) return; setBusy(true); try { await f(); } finally { setBusy(false); } };
  const yes = once(async () => {
    if (!asked) return;
    if (asked.sid) { try { await acceptFriend(asked); } catch (e) { toast(errorMsg(e)); return; } }
    acceptFriendReq({ n: first(asked.n), u }); toast(`You and ${short} are friends`); friends();
  });
  const add = once(async () => {
    try { toast((await askFriend(known || { n: u, u })) === 'accepted' ? `You and ${short} are friends` : `Request sent to ${short}`); friends(); }
    catch (e) { toast(errorMsg(e)); }
  });
  const signIn = once(async () => { const m = await signInForFriends(); if (m) toast(m); });
  let title = known ? known.n : `@${u}`, sub = `@${u} on SomaWay`, note = '', act: { label: string; go: () => void } | null = null;
  if (!s.onboarded) { title = 'Set up SomaWay first'; sub = "Then scan your friend's code again to add them."; act = { label: 'Set up SomaWay', go: () => router.replace('/') }; }
  else if (!u) { title = "This code doesn't work"; sub = 'Ask your friend to open My code in SomaWay and try again.'; }
  else if (u === unameOf(s)) { title = 'This is your code'; sub = 'Show it to a friend so they can add you.'; act = { label: 'See my code', go: () => router.replace('/code') }; }
  else {
    const a = cardAction(s, u, mode);
    if (a === 'friends') { sub = `You and ${short} are already friends.`; act = { label: 'Say hi', go: () => router.replace(`/chat?k=${u}` as never) }; }
    else if (a === 'requested') { sub = `You asked ${short} to be friends. They show up in Friends when they say yes.`; act = { label: 'Back to Friends', go: friends }; }
    else {
      if (asked) sub = `${short} wants to be friends.`;
      if (a === 'accept') act = { label: 'Accept', go: yes };
      else if (a === 'add') act = { label: 'Add friend', go: add };
      else {
        note = addNote(mode);
        if (a === 'signin') act = { label: busy ? 'Signing in with Google' : 'Sign in with Google', go: signIn };
      }
    }
  }
  const face = !!u && s.onboarded;
  return (
    <Screen>
      <Header title="Add a friend" onBack={back} />
      <Card style={{ alignItems: 'center', marginTop: 16, paddingVertical: 26 }}>
        {face ? <Initials text={initials(known ? known.n : u)} size={72} /> : null}
        <Txt v="title" style={{ marginTop: face ? 12 : 0, textAlign: 'center' }}>{title}</Txt>
        <Txt v="lead" style={{ marginTop: 4, textAlign: 'center' }}>{sub}</Txt>
      </Card>
      {note ? <Txt v="small" style={{ marginTop: 12, textAlign: 'center' }}>{note}</Txt> : null}
      {act ? <Btn label={act.label} style={{ marginTop: 18 }} onPress={act.go} /> : null}
      <Btn kind="ghost" label={act ? 'Not now' : 'Back'} style={{ marginTop: 10 }} onPress={back} />
    </Screen>
  );
}
