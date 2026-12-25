// Friends on SomaWay's online server (Supabase), part 1: your account and username search.
// Off unless the build has EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY (see docs/supabase-setup.md).
// Off, signed out or in the demo, no one can be added as a friend. Add and Accept only work through the server.
// It only sends your username, the name friends see and friend requests. Never sleep, energy, check-ins, plans, words or tags.
// Profile asks if a username is free while you type it, signed in or out (useNameCheck). That sends only the username.
// It calls Supabase's REST API with fetch, so it needs no new packages.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getState, update } from '../store';
import { onDeleteData, onSignOut } from '../session';
import { googleAvailable, googleSignIn, saveGoogle } from '../google';
import { applyAsked, findMode, mergeLinks, myProfile, needsRefresh, searchTerm, serverConfig, serverMsg, toAsked, toFriend, toSession, type Asked, type FindMode, type Link, type Profile, type ServerSession } from '../logic/server';
import type { Friend } from '../logic/types';
import { CHECK_MS, checkState, nameCheckOn, nameToCheck, toAnswer, type Answers, type NameCheck } from '../logic/namecheck';

const ids = (Constants.expoConfig?.extra?.supabase || {}) as { url?: string; anonKey?: string };
const CFG = serverConfig(ids.url, ids.anonKey);
const KEY = 'somaway:server', WAIT_MS = 15000;
/** Does this build have a server? */
export const serverOn = () => !!CFG;

class ServerError extends Error { constructor(readonly status: number, readonly code = '') { super(`server ${status} ${code}`); } }
/** What to tell you when a server call failed */
export const errorMsg = (e: unknown) => (e instanceof ServerError ? serverMsg(e.status, e.code) : serverMsg(-1));

let ses: ServerSession | null = null, loading: Promise<void> | null = null, refreshing: Promise<void> | null = null;
const subs = new Set<() => void>();
/** Keeps your session, or forgets it (null). Done once storage has it too. */
function setSession(s: ServerSession | null): Promise<void> {
  ses = s; subs.forEach((f) => f());
  return (s ? AsyncStorage.setItem(KEY, JSON.stringify(s)) : AsyncStorage.removeItem(KEY)).catch(() => {});
}
/** Your session from the last time the app ran, read once */
function load(): Promise<void> {
  if (!loading) loading = AsyncStorage.getItem(KEY).then((r) => { if (r && !ses) { ses = JSON.parse(r) as ServerSession; subs.forEach((f) => f()); } }).catch(() => {});
  return loading;
}
/** Server calls only run with a server, a session, and outside the demo */
const live = () => !!CFG && !!ses && !getState().demo;

/** Are you signed in to the server? Always false when this build has none. */
export function useServer(): boolean {
  return useSyncExternalStore((f) => { subs.add(f); load(); return () => { subs.delete(f); }; }, () => !!CFG && !!ses);
}
/** How you can find and add friends right now: search, demo, signin or off (see findMode) */
export function useFindMode(demo: boolean): FindMode {
  return findMode({ server: !!CFG, signed: useServer(), demo, google: googleAvailable() });
}

/** One call to Supabase. Sends your session unless auth is false. */
async function call<T = unknown>(path: string, o: { method?: string; body?: unknown; auth?: boolean; prefer?: string } = {}): Promise<T> {
  if (!CFG) throw new ServerError(-1, 'off');
  const h: Record<string, string> = { apikey: CFG.key, 'Content-Type': 'application/json' };
  if (o.auth !== false) h.Authorization = `Bearer ${await token()}`;
  if (o.prefer) h.Prefer = o.prefer;
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), WAIT_MS);
  let r: Response;
  try { r = await fetch(CFG.url + path, { method: o.method || 'GET', headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body), signal: ac.signal }); }
  catch { throw new ServerError(0); }
  finally { clearTimeout(t); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new ServerError(r.status, String(j?.code || j?.error_code || ''));
  return j as T;
}

/** Your access token, refreshed first when it is about to run out. A refresh the server turns down signs you out.
 *  A refresh that finishes after you signed out or deleted your account changes nothing. */
async function token(): Promise<string> {
  await load();
  const old = ses;
  if (old && needsRefresh(old, Date.now())) {
    refreshing = refreshing || call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: old.refresh }, auth: false })
      .then((r) => { if (ses === old) return setSession(toSession(r, Date.now())); })
      .catch((e) => { if (!(e instanceof ServerError && e.status >= 400 && e.status < 500)) throw e; if (ses === old) return setSession(null); })
      .finally(() => { refreshing = null; });
    await refreshing;
  }
  if (!ses) throw new ServerError(401);
  return ses.access;
}

/** Signs in to the server with the ID token from Google sign-in, then saves your username and name there.
 *  '' when it worked, or what to tell you. */
export async function serverSignIn(idToken: string): Promise<string> {
  if (!CFG || getState().demo) return '';
  if (!myProfile(getState())) return 'Pick a username in Profile first, so friends can find you.';
  try {
    const s = toSession(await call('/auth/v1/token?grant_type=id_token', { method: 'POST', body: { provider: 'google', id_token: idToken }, auth: false }), Date.now());
    if (!s) return serverMsg(-1);
    setSession(s);
    try { await saveProfile(); } catch (e) { setSession(null); throw e; }
    await syncFriends().catch(() => {});
    return '';
  } catch (e) { return errorMsg(e); }
}

/** Signs in with Google, then to the server, so friends can find you by username.
 *  What to tell you, or '' when you closed Google's sheet. */
export async function signInForFriends(): Promise<string> {
  const g = await googleSignIn();
  if (!g.user) return g.msg;
  saveGoogle(g.user);
  if (!g.idToken) return "Couldn't sign in with Google. Try again.";
  return (await serverSignIn(g.idToken)) || 'Signed in. Friends can find you by your username now.';
}

/** Saves your username and the name friends see: changes your profile, or adds it the first time */
async function saveProfile(): Promise<void> {
  const p = myProfile(getState()), id = ses?.id;
  if (!p || !id || !live()) return;
  const done = await call<unknown[]>(`/rest/v1/profiles?id=eq.${id}&select=id`, { method: 'PATCH', body: p, prefer: 'return=representation' });
  if (!done.length) await call('/rest/v1/profiles', { method: 'POST', body: { id, ...p }, prefer: 'return=minimal' });
  update((d) => { if (!d.username) d.username = p.username; });
}

/** People whose username starts with what you typed (3 or more characters), not counting you. At most 10. */
export async function findPeople(q: string): Promise<Friend[]> {
  const t = searchTerm(q);
  if (!t || !live()) return [];
  const rows = await call<Profile[]>('/rest/v1/rpc/search_profiles', { method: 'POST', body: { q: t } });
  return rows.map(toFriend);
}

/** Asks the server if username u is free: true, false, or null when it gives no answer (supabase/migrations/0003).
 *  Signed in, it sends your session. Signed out, only the app's key, because you pick your username before you sign in. */
async function nameFree(u: string): Promise<boolean | null> {
  await load();
  return toAnswer(await call('/rest/v1/rpc/username_free', { method: 'POST', body: { u }, auth: !!ses }));
}
/** Is the username you're typing free? Asks CHECK_MS after you stop typing, once per username while the screen is open.
 *  start is the username when Profile opened, which needs no check. Quiet with no server, in the demo, in a web browser
 *  or Expo Go, offline, and when the server gives no answer. Saving still says when a username is taken. */
export function useNameCheck(typed: string, start: string, demo: boolean): NameCheck {
  const u = nameCheckOn({ server: !!CFG, demo, google: googleAvailable() }) ? nameToCheck(typed, start) : '';
  const [ans, setAns] = useState<Answers>(() => new Map());
  const asking = useRef(new Set<string>());
  useEffect(() => {
    if (!u || ans.has(u) || asking.current.has(u)) return;
    const t = setTimeout(() => {
      asking.current.add(u);
      nameFree(u).catch(() => null).then((a) => { asking.current.delete(u); setAns((m) => new Map(m).set(u, a)); });
    }, CHECK_MS);
    return () => clearTimeout(t);
  }, [u, ans]);
  return checkState(u, ans);
}

const PAIR = 'requester,addressee,status,a:profiles!friendships_requester_fkey(id,username,display_name),b:profiles!friendships_addressee_fkey(id,username,display_name)';
/** Brings your friends and requests from the server into the Friends tab, and keeps your username there up to date */
export async function syncFriends(): Promise<void> {
  const me = ses?.id;
  if (!me || !live()) return;
  await saveProfile().catch(() => {});
  const rows = await call<Link[]>(`/rest/v1/friendships?select=${PAIR}`);
  update((d) => { if (!d.demo) mergeLinks(d, rows, me); });
}

/** Asks f to be friends, by username. If f already asked you, this says yes instead, which never counts toward the limits.
 *  'accepted' when you're friends now, 'pending' when your request waits for them. The server checks the limits. */
export async function askFriend(f: Friend): Promise<Asked['status']> {
  await load();
  if (!live()) throw new ServerError(401);
  const a = toAsked(await call('/rest/v1/rpc/ask_friend', { method: 'POST', body: { target: f.u } }));
  if (!a) throw new ServerError(-1);
  update((d) => { if (!d.demo) applyAsked(d, f, a); });
  await syncFriends().catch(() => {});
  return a.status;
}
/** Says yes to f's request */
export async function acceptFriend(f: Friend): Promise<void> {
  const me = ses?.id;
  if (!me || !f.sid || !live()) return;
  await call(`/rest/v1/friendships?requester=eq.${f.sid}&addressee=eq.${me}`, { method: 'PATCH', body: { status: 'accepted' }, prefer: 'return=minimal' });
}
/** Says no to f's request, which removes it from the server */
export async function declineFriend(f: Friend): Promise<void> {
  const me = ses?.id;
  if (!me || !f.sid || !live()) return;
  await call(`/rest/v1/friendships?requester=eq.${f.sid}&addressee=eq.${me}`, { method: 'DELETE', prefer: 'return=minimal' });
}

/** Delete all my data: deletes your account on the server, with your profile, friendships and requests.
 *  Runs even in the demo, as the account is real. '' when it worked or there is no account here, or what to tell you. */
async function deleteAccount(): Promise<string> {
  await load();
  if (!CFG || !ses) return '';
  try { await call('/rest/v1/rpc/delete_my_account', { method: 'POST', body: {} }); }
  catch (e) { return e instanceof ServerError && e.status === 401 ? 'Your sign-in to find friends ran out. Sign in again in Friends, then delete.' : errorMsg(e); }
  // The account is gone, so sign out here before this phone is wiped: no tokens left for a refresh to try
  await setSession(null);
  return '';
}
onDeleteData(deleteAccount);

// Log out, and Delete my data once the account is gone, also sign you out of the server on this phone.
onSignOut(async () => {
  await load();
  const s = ses;
  await setSession(null);
  if (s && CFG) await fetch(`${CFG.url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: CFG.key, Authorization: `Bearer ${s.access}` } }).catch(() => {});
});
