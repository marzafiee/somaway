// Friends on SomaWay's online server (Supabase), the pure parts. src/server/ does the talking.
// The server only gets what friends features need: your username, the name friends see and your friend requests.
// Never your sleep, energy, check-ins, plans, words or tags.
import { validUname } from './code';
import { unameOf } from './profile';
import type { Friend, State } from './types';

export interface ServerConfig { url: string; key: string }
/** The server this build talks to. null when the build has no Supabase settings: the app then stays on the phone, as before. */
export function serverConfig(url?: string, key?: string): ServerConfig | null {
  const u = (url || '').trim().replace(/\/+$/, ''), k = (key || '').trim();
  return /^https?:\/\/[^\s/]+$/.test(u) && k ? { url: u, key: k } : null;
}

/** Your server session. exp is when access stops working, in seconds since 1970. id is your account id. */
export interface ServerSession { access: string; refresh: string; exp: number; id: string }
/** A session from Supabase's sign-in or refresh reply. null when a part is missing. */
export function toSession(r: unknown, nowMs: number): ServerSession | null {
  const x = (r || {}) as { access_token?: string; refresh_token?: string; expires_in?: number; expires_at?: number; user?: { id?: string } };
  if (!x.access_token || !x.refresh_token || !x.user?.id) return null;
  return { access: x.access_token, refresh: x.refresh_token, exp: x.expires_at || Math.floor(nowMs / 1000) + (x.expires_in || 3600), id: x.user.id };
}
/** Refresh a minute early, so a request never leaves with a token that runs out on the way */
export function needsRefresh(s: ServerSession, nowMs: number) { return s.exp - 60 <= nowMs / 1000; }

/** What to search for, from what you typed: lowercase, no @, username characters only.
 *  '' when under 3 characters, because the server won't search for less (supabase/migrations/0002). */
export function searchTerm(q: string) {
  const t = (q || '').trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9._]/g, '');
  return t.length > 2 ? t.slice(0, 24) : '';
}

/** What the server keeps about you. null when you have no username yet. */
export function myProfile(s: Pick<State, 'name' | 'lastName' | 'username'>): { username: string; display_name: string } | null {
  const username = validUname(unameOf(s));
  if (!username) return null;
  const n = [s.name, s.lastName].map((x) => (x || '').trim()).filter(Boolean).join(' ');
  return { username, display_name: (n || username).slice(0, 60) };
}

/** A profile row, with only the public fields. Search leaves out id. */
export interface Profile { id?: string; username: string; display_name: string }
/** Someone on the server, as the Friends tab shows people. sid is their account id. */
export function toFriend(p: Profile): Friend { return { n: p.display_name || p.username, u: p.username, sid: p.id }; }

/** A friendship row, with both people's profiles. a asked, b was asked. */
export interface Link { requester: string; addressee: string; status: 'pending' | 'accepted'; a: Profile | null; b: Profile | null }
type Lists = Pick<State, 'friends' | 'freq' | 'sent'>;
/** Brings your friends and requests from the server into the lists on this phone (d changes in place).
 *  Accepted: a friend. Pending: a request you sent or got. A request from the server that is gone
 *  (declined or cancelled) leaves. Friends and anything added on this phone only stay. */
export function mergeLinks(d: Lists, rows: Link[], me: string): void {
  const ids = new Set<string>();
  for (const r of rows) {
    const out = r.requester === me, p = out ? r.b : r.a;
    ids.add(out ? r.addressee : r.requester);
    if (!p) continue; // The server hides who you asked until they say yes. This phone still has them in sent.
    const f = toFriend(p), drop = (l: Friend[]) => l.filter((x) => x.u !== f.u);
    if (r.status === 'accepted') { d.sent = drop(d.sent); d.freq = drop(d.freq); put(d.friends, f); }
    else if (!d.friends.some((x) => x.u === f.u)) put(out ? d.sent : d.freq, f);
  }
  const keep = (l: Friend[]) => l.filter((x) => !x.sid || ids.has(x.sid));
  d.sent = keep(d.sent); d.freq = keep(d.freq);
}
/** Adds f to the list, or gives the one already there its account id */
function put(l: Friend[], f: Friend) {
  const k = l.findIndex((x) => x.u === f.u);
  if (k < 0) l.push(f); else l[k] = { ...l[k], sid: f.sid };
}

/** What ask_friend did. accepted: they had already asked you, so Add said yes. pending: your request waits for them.
 *  id is their account id. */
export interface Asked { id: string; status: 'pending' | 'accepted' }
/** ask_friend's reply. null when it isn't one. */
export function toAsked(r: unknown): Asked | null {
  const x = (r || {}) as { id?: unknown; status?: unknown };
  return typeof x.id === 'string' && x.id && (x.status === 'pending' || x.status === 'accepted') ? { id: x.id, status: x.status } : null;
}
/** Shows what ask_friend did on this phone, before the sync (d changes in place).
 *  accepted: they move from requests to friends. pending: they wait in sent, with their account id, unless you're friends. */
export function applyAsked(d: Lists, f: Friend, a: Asked): void {
  const g: Friend = { n: f.n, u: f.u, sid: a.id }, drop = (l: Friend[]) => l.filter((x) => x.u !== f.u);
  if (a.status === 'accepted') { d.sent = drop(d.sent); d.freq = drop(d.freq); put(d.friends, g); }
  else if (!d.friends.some((x) => x.u === f.u)) put(d.sent, g);
}

/** What a search result shows for someone: the words Friends or Requested, or an Accept or Add button. null: nothing.
 *  Buttons only show with the server (live), so search never makes a friend or a request on this phone alone. */
export type SearchAction = 'friends' | 'requested' | 'accept' | 'add' | null;
export function searchAction(d: Lists, u: string, live: boolean): SearchAction {
  const on = (l: Friend[]) => l.some((x) => x.u === u);
  if (on(d.friends)) return 'friends';
  if (on(d.freq)) return live ? 'accept' : null;
  if (on(d.sent)) return 'requested';
  return live ? 'add' : null;
}

/** How you can find and add friends right now. search: signed in to the server. demo: the demo week, where you can't add friends.
 *  signin: this build has the server and Google, so you can sign in. off: no way to reach the server (no Supabase settings,
 *  or no Google sign-in, as in a web browser or Expo Go). */
export type FindMode = 'search' | 'demo' | 'signin' | 'off';
export function findMode(o: { server: boolean; signed: boolean; demo: boolean; google: boolean }): FindMode {
  if (o.demo) return 'demo';
  if (!o.server) return 'off';
  if (o.signed) return 'search';
  return o.google ? 'signin' : 'off';
}
const IN_DEMO = "You can't add friends in the demo.";
/** The line in Add friends when search isn't there. '' when it is. Search only shows when you're signed in. */
export function findNote(m: FindMode): string {
  if (m === 'signin') return 'Sign in to search for friends by username.';
  if (m === 'demo') return IN_DEMO;
  return m === 'off' ? "Finding friends isn't available in this version." : '';
}
/** What a friend request or a scanned code offers for u: like searchAction, plus signin when you could sign in to answer or add */
export function cardAction(d: Lists, u: string, m: FindMode): SearchAction | 'signin' {
  const a = searchAction(d, u, m === 'search');
  return a === null && m === 'signin' ? 'signin' : a;
}
/** The buttons on a friend request. Accept and Decline only with the server. Signed out: Sign in to accept. Otherwise none. */
export function requestButtons(d: Lists, u: string, m: FindMode): ('accept' | 'decline' | 'signin')[] {
  const a = cardAction(d, u, m);
  return a === 'accept' ? ['accept', 'decline'] : a === 'signin' ? ['signin'] : [];
}
/** The line on a scanned code's card when it has no Add or Accept. '' when it does. */
export function addNote(m: FindMode): string {
  if (m === 'signin') return 'Sign in to add friends.';
  if (m === 'demo') return IN_DEMO;
  return m === 'off' ? "Adding friends isn't available in this version." : '';
}

/** What to tell you when the server didn't work. status 0: it couldn't be reached. */
export function serverMsg(status: number, code = ''): string {
  if (status === 0) return "Couldn't reach SomaWay's server. Check your connection and try again.";
  if (code === '23505') return 'That username is taken. Pick another one in Profile, then try again.';
  if (code === 'SW001') return 'You have 20 friend requests waiting for an answer. You can ask more people once some of them reply.';
  if (code === 'SW002') return "You've sent 30 friend requests today. You can send more tomorrow.";
  if (code === 'SW003') return 'No one has that username anymore.';
  if (status === 401) return 'Sign in again to find friends.';
  return "Something went wrong on SomaWay's server. Try again.";
}
