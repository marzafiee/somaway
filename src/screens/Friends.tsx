import React, { useEffect, useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '../theme';
import { Btn, Chip, Chips, Field, GradBox, Row, Sec, Sheet, Txt, toast } from '../ui/kit';
import { Avatar, Initials } from '../ui/parts';
import { Battery, Icon } from '../ui/icons';
import { AvStack, Badge, FriendPic, Reactions, first } from '../ui/friends';
import { BL } from '../logic/body';
import { acceptFriendReq, reactTo, update } from '../store';
import { initials } from '../logic/ask';
import { andJ } from '../logic/dates';
import { PICS } from '../logic/pics';
import { DIR } from '../logic/demo';
import type { Friend, State } from '../logic/types';
import { TourSpot } from '../ui/tour';
import { askContacts, contactsAccess, invited, loadPeople, type Access, type Person } from '../contacts';
import { inviteMessage } from '../logic/invite';
import { unameOf } from '../logic/profile';
import { InviteSheet } from '../ui/invite';
import { acceptFriend, askFriend, declineFriend, errorMsg, findPeople, signInForFriends, syncFriends, useFindMode } from '../server';
import { cardAction, findNote, searchAction, searchTerm } from '../logic/server';

/** Friends: add people first, then your friends and groups (tap to chat), then the moments feed last.
 *  With no friends yet, the tab only shows ways to find people: people you may know from your contacts, and an invite.
 *  Groups and moments wait for the first friend. Search, Add and Accept only work once you sign in to SomaWay's server
 *  (src/server). Signed out, Add friends offers that sign-in instead. With no server, it says finding friends isn't available.
 *  The demo can search its sample people, with no Add or Accept. The rest stays on this phone like before. */
export default function Friends({ s, onMenu }: { s: State; onMenu: () => void }) {
  const C = useColors();
  const [grp, setGrp] = useState(false), [gName, setGName] = useState(''), [gMem, setGMem] = useState<string[]>([]);
  const [add, setAdd] = useState(false), [q, setQ] = useState('');
  const [acc, setAcc] = useState<Access>('none'), [ppl, setPpl] = useState<Person[]>([]), [more, setMore] = useState(5), [inv, setInv] = useState<string[]>([...invited]);
  const [invOn, setInvOn] = useState(false), [to, setTo] = useState<Person | null>(null);
  const mode = useFindMode(s.demo), live = mode === 'search', canSearch = live || mode === 'demo', note = findNote(mode);
  const [hits, setHits] = useState<Friend[]>([]), [busy, setBusy] = useState(false);
  const last = s.moments[s.moments.length - 1];
  const moments = s.friends.filter((f) => f.cap);
  const me = unameOf(s), meSub = me ? `Your username: @${me}` : 'Pick a username in Profile so friends can find you';
  const msg = inviteMessage(me);
  /** The invite sheet. From the Add friends sheet, that sheet closes first. */
  const invite = () => { setTo(null); if (add) { setAdd(false); setTimeout(() => setInvOn(true), 300); } else setInvOn(true); };
  const chat = (k: string, extra = '') => router.push(`/chat?k=${k}${extra}` as never);
  const low = moments.find((f) => f.en === 0 || f.en === 1);
  const checkOn = low && !(s.chats[low.u] || []).some((m) => m.me && !m.react) ? low : null;
  const has = s.friends.length > 0;
  const dir = s.demo ? DIR : [];
  const found = live ? (searchTerm(q) ? hits : []) : q.trim().length > 1 ? dir.filter((p) => (p.u + ' ' + p.n).toLowerCase().includes(q.trim().toLowerCase().replace(/^@/, ''))) : [];
  useEffect(() => {
    if (has) return;
    let on = true;
    contactsAccess().then(async (a) => { if (!on) return; setAcc(a); if (a === 'on') { const p = await loadPeople(); if (on) setPpl(p); } });
    return () => { on = false; };
  }, [has]);
  useEffect(() => { if (live) syncFriends().catch(() => {}); }, [live]);
  useEffect(() => {
    if (!live || !add) return;
    let on = true;
    const t = setTimeout(() => { findPeople(q).then((r) => { if (on) setHits(r); }, () => { if (on) setHits([]); }); }, 300);
    return () => { on = false; clearTimeout(t); };
  }, [live, add, q]);
  /** Sign in with Google, then to SomaWay's server, so friends can find each other by username */
  const join = async () => {
    if (busy) return;
    setBusy(true);
    const m = await signInForFriends();
    setBusy(false);
    if (m) toast(m);
  };
  // With the server, each step goes there first. If it fails, nothing changes on the phone.
  // Add and Accept only show with the server. If they asked you in the meantime, the server says yes instead, which never counts toward the limits.
  const ask = async (p: Friend) => {
    try { toast((await askFriend(p)) === 'accepted' ? `You and ${first(p.n)} are friends` : `Request sent to ${first(p.n)}`); }
    catch (e) { toast(errorMsg(e)); }
  };
  const accept = async (f: Friend) => {
    if (!live) return;
    if (f.sid) { try { await acceptFriend(f); } catch (e) { toast(errorMsg(e)); return; } }
    acceptFriendReq({ n: first(f.n), u: f.u }); toast(`You and ${first(f.n)} are friends`);
  };
  const decline = async (f: Friend) => {
    if (live && f.sid) { try { await declineFriend(f); } catch (e) { toast(errorMsg(e)); return; } }
    update((d) => { d.freq = d.freq.filter((x) => x.u !== f.u); });
  };
  /** Right of a search result: Friends, Requested, or an Accept or Add button (buttons only with the server) */
  const hitRight = (p: Friend) => {
    const a = searchAction(s, p.u, live), f = s.freq.find((x) => x.u === p.u);
    if (a === 'add') return <Btn small label="Add" onPress={() => ask(p)} />;
    if (a === 'accept' && f) return <Btn small label="Accept" onPress={() => accept(f)} />;
    if (a === 'friends' || a === 'requested') return <Txt v="small">{a === 'friends' ? 'Friends' : 'Requested'}</Txt>;
    return undefined;
  };
  /** A friend request's button: Accept with the server, or sign in first when you can */
  const reqBtn = (f: Friend) => {
    const a = cardAction(s, f.u, mode);
    if (a === 'accept') return <Btn small label="Accept" onPress={() => accept(f)} />;
    return a === 'signin' ? <Btn small label={busy ? 'Signing in' : 'Sign in to accept'} onPress={join} /> : null;
  };
  const showP = acc === 'ask' || acc === 'off' || (acc === 'on' && ppl.length > 0);
  const allow = async () => { const a = await askContacts(); setAcc(a); if (a === 'on') setPpl(await loadPeople()); };
  const sendInvite = (p: Person) => { setTo(p); setInvOn(true); };
  const react = (u: string, n: string, e: string) => toast(reactTo(u, e) ? `${n} will see your ${e}` : 'Reaction removed');
  const reqs = s.freq.length ? (
        <Sec title={s.freq.length > 1 ? 'Friend requests' : 'Friend request'} style={{ marginTop: 14 }}>
          {s.freq.map((f) => (
            <View key={f.u} style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Initials text={initials(f.n)} />
                <View style={{ flex: 1 }}><Txt v="med">{f.n}</Txt><Txt v="small">@{f.u} wants to be friends</Txt></View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                {reqBtn(f)}
                <Btn small kind="ghost" label="Decline" onPress={() => decline(f)} />
              </View>
            </View>
          ))}
        </Sec>
      ) : null;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
        <View style={{ flex: 1 }}><Txt v="kicker">Moments, not data</Txt><Txt v="h1" style={{ marginTop: 4 }}>Friends</Txt></View>
        <Avatar name={s.name} size={44} onPress={onMenu} />
      </View>

      {has ? (<>
      <View style={{ marginTop: 16 }}>
        <Row icon="userplus" title="Add friends" sub="Search by username or invite from your phone" onPress={() => { setQ(''); setAdd(true); }} />
        <TourSpot id="f-need" />
      </View>
      <Row icon="qr" title="My code" sub="Friends scan it to add you" onPress={() => router.push('/code')} />

      {reqs}

      <Sec title={`Friends · ${s.friends.length}`} right={s.friends.length ? <Txt v="small">Tap a friend to chat</Txt> : undefined}>
        {s.friends.length || s.sent.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
            {s.friends.map((f) => {
              const u = s.unread[f.u] || 0;
              return (
                <Pressable key={f.u} accessibilityRole="button" accessibilityLabel={`Chat with ${f.n}${u ? `, ${u} new` : ''}`} onPress={() => chat(f.u)} style={({ pressed }) => ({ alignItems: 'center', width: 60, opacity: pressed ? 0.7 : 1 })}>
                  <View><FriendPic f={f} size={52} />{u ? <View style={{ position: 'absolute', top: -3, right: -5 }}><Badge n={u} /></View> : null}</View>
                  <Txt v="small" color={C.text} style={{ marginTop: 5 }} numberOfLines={1}>{f.n}</Txt>
                </Pressable>
              );
            })}
            {s.sent.map((f) => (
              <View key={f.u} style={{ alignItems: 'center', width: 60 }}>
                <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.muted, alignItems: 'center', justifyContent: 'center' }}><Txt v="med" color={C.muted}>{initials(f.n)}</Txt></View>
                <Txt v="small" color={C.text} style={{ marginTop: 5 }} numberOfLines={1}>{first(f.n)}</Txt>
                <Txt v="small" style={{ fontSize: 10.5, marginTop: -2 }}>Requested</Txt>
              </View>
            ))}
          </View>
        ) : <Txt v="lead" style={{ marginTop: 0, marginBottom: 10 }}>No friends here yet. Add someone by username, or invite them from your phone.</Txt>}
        {checkOn ? <Row sq={<FriendPic f={checkOn} size={40} />} title={`Check in on ${checkOn.n}?`} sub={`${checkOn.n} shared "${BL[checkOn.en ?? 1]}" ${checkOn.t === 'Yesterday' ? 'yesterday' : 'today'}.`} chev={false}
          right={<View style={{ borderWidth: 1, borderColor: C.border, borderRadius: 100, paddingHorizontal: 12, paddingVertical: 7 }}><Txt v="small" color={C.text}>Say hi</Txt></View>} onPress={() => chat(checkOn.u, '&mode=check')} /> : null}
      </Sec>

      <Sec title="Groups">
        {s.groups.map((g) => {
          const L = (s.chats[g.id] || []).slice(-1)[0], u = s.unread[g.id] || 0;
          const sub = L ? `${L.me ? 'You' : L.from}: ${L.react ? 'reacted ' + L.react : L.text}` : g.members.join(', ') || 'No one yet';
          return (
            <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`${g.name} group chat${u ? `, ${u} new` : ''}`} onPress={() => chat(g.id)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9, opacity: pressed ? 0.8 : 1 })}>
              <AvStack s={s} names={g.members} size={32} />
              <View style={{ flex: 1 }}><Txt v="med" numberOfLines={1}>{g.name}</Txt><Txt v="small" numberOfLines={1}>{sub}</Txt></View>
              <View style={{ alignItems: 'flex-end', gap: 5 }}>{L ? <Txt v="small" style={{ fontSize: 11.5 }}>{L.at}</Txt> : null}{u ? <Badge n={u} /> : null}</View>
            </Pressable>
          );
        })}
        <Row icon="plus" title="New group" sub="For close friends, housemates or a study group" onPress={() => { setGName(''); setGMem([]); setGrp(true); }} />
      </Sec>

      <Sec title="Moments">
        <Row icon="cam" title="Share a moment" sub={last ? `Your last moment: ${last.to} · ${last.at}` : 'A photo and a caption. Your sleep and energy stay with you.'} onPress={() => router.push('/share')} />
        {moments.map((f) => (
          <View key={f.u} style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 10, marginBottom: 9 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${f.n}'s moment: ${f.cap}. Open`} onPress={() => router.push(`/moment?u=${f.u}` as never)} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
              {f.pic && PICS[f.pic] ? <Image source={PICS[f.pic]} resizeMode="cover" style={{ width: 72, height: 72, borderRadius: 12 }} /> : <FriendPic f={f} size={56} />}
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Txt v="med" style={{ flex: 1 }}>{f.n}<Txt v="small"> · {f.t || ''}</Txt></Txt>
                  {f.en != null ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Battery n={f.en} size={18} color={C.text} /><Txt v="small" color={C.text} style={{ fontSize: 12 }}>{BL[f.en]}</Txt></View> : null}
                </View>
                <Txt v="body" style={{ fontSize: 14, lineHeight: 19 }}>{f.cap}</Txt>
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: C.border }}>
              <Reactions name={f.n} on={s.react[f.u]} onReact={(e) => react(f.u, f.n, e)} />
              <Pressable accessibilityRole="button" accessibilityLabel={`Reply to ${f.n}'s moment`} onPress={() => chat(f.u, `&mom=${f.u}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.border, borderRadius: 100, paddingHorizontal: 13, paddingVertical: 7, opacity: pressed ? 0.7 : 1 })}>
                <Icon name="msg" size={14} color={C.text} /><Txt v="small" color={C.text}>Reply</Txt>
              </Pressable>
            </View>
          </View>
        ))}
        {moments.length ? <Txt v="small" style={{ textAlign: 'center', marginVertical: 8 }}>You're all caught up</Txt> : null}
      </Sec>
      <Txt v="small" style={{ marginTop: 8, textAlign: 'center' }}>Friends only see what you add to each moment. Chats stay between you and them.</Txt>
      </>) : (<>
        <GradBox g={C.hero} style={{ borderRadius: 22, padding: 18, marginTop: 16 }}>
          {s.sent.length ? (<>
            <Txt v="kicker" color={C.heroMuted}>Requests sent · {s.sent.length}</Txt>
            <Txt v="title" color={C.onPrimary} style={{ marginTop: 6 }}>Waiting on {andJ(s.sent.map((f) => first(f.n)))}</Txt>
            <Txt v="lead" color={C.heroMuted} style={{ marginTop: 4 }}>When someone says yes, your moments, chats and asks show up here.</Txt>
          </>) : (<>
            <Txt v="title" color={C.onPrimary}>Find your people</Txt>
            <Txt v="lead" color={C.heroMuted} style={{ marginTop: 4 }}>Add a few friends you trust. They only see what you choose to send them.</Txt>
            <Btn small kind="light" icon="search" label="Search by username" style={{ marginTop: 12, alignSelf: 'flex-start' }} onPress={() => { setQ(''); setAdd(true); }} />
          </>)}
        </GradBox>
        {reqs}
        {showP ? (
          <Sec title="People you may know" right={acc === 'on' ? <Txt v="small">From your contacts</Txt> : undefined} style={{ marginTop: 14 }}>
            {acc === 'ask' ? <Row icon="people" title="Find friends in your contacts" sub="Your contacts stay on your phone" chev={false} onPress={allow} right={<Btn small label="Allow" onPress={allow} />} /> : null}
            {acc === 'off' ? <Row icon="lock" title="Contacts are off for SomaWay" sub="Turn them on in Settings to see people you may know" onPress={() => Linking.openSettings().catch(() => {})} /> : null}
            {acc === 'on' ? (<>
              {ppl.slice(0, more).map((p) => (
                <Row key={p.id} sq={<Initials text={initials(p.n)} />} title={p.n} sub="In your contacts" chev={false}
                  right={inv.includes(p.id) ? <Txt v="small">Invited</Txt> : <Btn small label="Invite" onPress={() => sendInvite(p)} />} />
              ))}
              {ppl.length > more ? <Btn small kind="ghost" label={`Show more (${ppl.length - more})`} style={{ alignSelf: 'center', marginBottom: 6 }} onPress={() => setMore(more + 10)} /> : null}
              <Txt v="small" style={{ marginTop: 2, marginBottom: 6 }}>Your contacts stay on your phone. SomaWay only reads them to show this list.</Txt>
            </>) : null}
          </Sec>
        ) : null}
        <Sec title="Invite people you know" style={{ marginTop: showP ? 4 : 14 }}>
          <Row icon="userplus" title="Invite from your phone" sub={meSub} onPress={invite} />
        </Sec>
        <Row icon="qr" title="My code" sub="Friends scan it to add you" onPress={() => router.push('/code')} />
        <Txt v="small" style={{ marginTop: 8, textAlign: 'center' }}>Moments, chats and groups show up here after you add your first friend.</Txt>
      </>)}

      <Sheet visible={add} onClose={() => setAdd(false)} title="Add friends" sub="Friends only see the moments you send them.">
        {note ? <Txt v="small" style={{ marginBottom: 12 }}>{note}</Txt> : null}
        {mode === 'signin' ? <Row icon="people" title={busy ? 'Signing in with Google' : 'Find friends on SomaWay'} sub="Sign in with Google so friends can find you by username. Your sleep, energy and plans stay on your phone." chev={false} onPress={join} /> : null}
        {canSearch ? (<>
          <Field value={q} onChange={setQ} placeholder="Search by username" prefix="@" />
          {q.trim().length > 1 ? null : <Row icon="scan" title="Scan their code" sub="Point your camera at their SomaWay code" onPress={() => { setAdd(false); setTimeout(() => router.push('/scan'), 300); }} />}
          {found.map((p) => (
            <Row key={p.u} sq={<Initials text={initials(p.n)} />} title={p.n} sub={`@${p.u}`} chev={false} right={hitRight(p)} />
          ))}
          {q.trim().length > 1 && !found.length ? <Txt v="small" style={{ marginBottom: 12 }}>{live && !searchTerm(q) ? 'Type at least 3 letters of their username.' : 'No one with that username yet. Invite them instead.'}</Txt> : null}
        </>) : null}
        <Row icon="userplus" title="Invite from your phone" sub={meSub} onPress={invite} />
      </Sheet>

      <Sheet visible={grp} onClose={() => setGrp(false)} title="New group">
        <Field label="Name" value={gName} onChange={setGName} placeholder="e.g. Close friends" />
        {s.friends.length ? <><Txt v="kicker" style={{ marginBottom: 8 }}>Who's in it</Txt><Chips>{s.friends.map((f) => <Chip key={f.u} label={f.n} on={gMem.includes(f.n)} onPress={() => setGMem(gMem.includes(f.n) ? gMem.filter((x) => x !== f.n) : [...gMem, f.n])} />)}</Chips></> : null}
        <Btn label="Save group" disabled={!gName.trim()} onPress={() => { update((d) => { d.groups.push({ id: 'g' + Date.now(), name: gName.trim(), members: gMem }); }); setGrp(false); toast('Group saved. Tap it to chat'); }} style={{ marginTop: 8 }} />
      </Sheet>

      <InviteSheet visible={invOn} onClose={() => setInvOn(false)} message={msg} to={to} onSent={() => { if (to) { invited.add(to.id); setInv([...invited]); } }} />
    </View>
  );
}
