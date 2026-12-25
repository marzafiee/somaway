// Google Calendar import (#17). Reads the calendars you pick, read only, and copies their events
// into your week as items you can edit. The copies stay on this phone. Rules live in logic/gcal.ts.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { getState, update } from './store';
import { googleError, googleLib, saveGoogle, toUser, type GUser } from './google';
import { localIso } from './logic/dates';
import { applyGcal, dropCal, freshItems, gcalWindow, mergeCals, removeGcal, type GCalEntry, type GEvent, type GWin } from './logic/gcal';
import type { GcalKind } from './logic/types';

/** Read only: your list of calendars, and their events. Asked for when you connect, never at sign-in. */
export const GCAL_SCOPES = [
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.events.readonly',
];
const API = 'https://www.googleapis.com/calendar/v3';
const STALE_MS = 10 * 60 * 1000;     // refresh when you come back after this long
const NET = "Couldn't reach Google. Check your connection and try again.";
export const AGAIN = 'Google needs you to connect your calendar again.';

/** ok: it worked. msg: what to tell you when it didn't, '' when you cancelled. */
export interface CalResult { ok: boolean; msg: string }

class ApiErr extends Error { constructor(public status: number) { super('Google Calendar ' + status); } }
function calError(e: unknown) {
  if (e instanceof ApiErr) return e.status === 401 || e.status === 403 ? AGAIN : "Couldn't load your calendar. Try again in a bit.";
  if (e instanceof TypeError) return NET;
  return googleError(e);
}

function qs(q: Record<string, string | number | boolean>) {
  return Object.keys(q).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(String(q[k]))).join('&');
}
/** GET from the Calendar API. A stale token gets cleared and tried once more. */
async function api<T>(path: string, q: Record<string, string | number | boolean>): Promise<T> {
  const m = googleLib(); if (!m) throw new ApiErr(0);
  const url = API + path + '?' + qs(q);
  const get = async () => {
    const t = (await m.GoogleSignin.getTokens()).accessToken;
    return { t, r: await fetch(url, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' } }) };
  };
  let { t, r } = await get();
  if (r.status === 401) { await m.GoogleSignin.clearCachedAccessToken(t); ({ t, r } = await get()); }
  if (!r.ok) throw new ApiErr(r.status);
  return (await r.json()) as T;
}
/** Every page of a list, up to max pages */
async function pages<T>(path: string, q: Record<string, string | number | boolean>, max: number): Promise<T[]> {
  const out: T[] = [];
  let page = '';
  for (let n = 0; n < max; n++) {
    const r = await api<{ items?: T[]; nextPageToken?: string }>(path, page ? { ...q, pageToken: page } : q);
    out.push(...(r.items || []));
    if (!r.nextPageToken) break;
    page = r.nextPageToken;
  }
  return out;
}
const calList = () => pages<GCalEntry>('/users/me/calendarList', { minAccessRole: 'reader', maxResults: 250, fields: 'nextPageToken,items(id,summary,summaryOverride,backgroundColor,primary,accessRole)' }, 4);
/** Midnight on this phone, in the format Google wants */
const midnight = (iso: string) => { const [y, mo, d] = iso.split('-').map(Number); return new Date(y, mo - 1, d).toISOString(); };
const events = (cal: string, w: GWin) => pages<GEvent>(`/calendars/${encodeURIComponent(cal)}/events`, {
  timeMin: midnight(w.from), timeMax: midnight(w.to), singleEvents: true, orderBy: 'startTime', maxResults: 250,
  fields: 'nextPageToken,items(id,status,summary,start,end,updated,eventType,colorId)',
}, 8);

const canRead = (u: GUser | null) => !!u && GCAL_SCOPES.every((x) => u.scopes.includes(x));

/** The signed-in account without showing anything. null when there is none. */
async function quietUser(): Promise<GUser | null> {
  const m = googleLib(); if (!m) return null;
  const now = m.GoogleSignin.getCurrentUser();
  if (now) return now;
  const r = await m.GoogleSignin.signInSilently();
  return r.type === 'success' ? r.data : null;
}

/** Connect: signs in if needed, asks for read-only calendar access, then loads your calendars and their events */
export async function connectCalendar(): Promise<CalResult> {
  const m = googleLib();
  if (!m) return { ok: false, msg: "Google Calendar isn't available in this version of the app." };
  if (getState().demo) return { ok: false, msg: 'Leave the demo to connect your own calendar.' };
  try {
    let u = await quietUser().catch(() => null);
    if (!u) {
      await m.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const r = await m.GoogleSignin.signIn();
      if (!m.isSuccessResponse(r)) return { ok: false, msg: '' };
      u = r.data;
    }
    if (!canRead(u)) {
      const r = await m.GoogleSignin.addScopes({ scopes: GCAL_SCOPES });
      if (!r || !m.isSuccessResponse(r)) return { ok: false, msg: '' };
      if (!canRead(r.data)) return { ok: false, msg: 'Tick both calendar boxes on the Google screen so SomaWay can read your calendar.' };
      u = r.data;
    }
    saveGoogle(toUser(u));
    const list = await calList();
    update((d) => {
      const g = d.gcal || { cals: [], last: '', err: '', keys: [], gone: [] };
      g.cals = mergeCals(g.cals, list);
      g.err = '';
      d.gcal = g;
    });
    await refreshCalendar();
    return { ok: true, msg: '' };
  } catch (e) { return { ok: false, msg: calError(e) }; }
}

let running: Promise<CalResult> | null = null;
/** Copy the latest from Google. One refresh at a time. The demo never refreshes. */
export function refreshCalendar(): Promise<CalResult> {
  if (!running) running = refresh().finally(() => { running = null; });
  return running;
}
async function refresh(): Promise<CalResult> {
  const s = getState();
  if (s.demo || !s.gcal || !googleLib()) return { ok: false, msg: '' };
  const win = gcalWindow(localIso());
  try {
    if (!canRead(await quietUser())) throw new ApiErr(401);
    const list = await calList();
    const on = mergeCals(getState().gcal?.cals || [], list).filter((c) => c.on);
    const got: { cal: string; evs: GEvent[] }[] = [];
    let failed = 0;
    for (const c of on) {
      try { got.push({ cal: c.id, evs: await events(c.id, win) }); } catch (e) {
        if (e instanceof ApiErr && e.status === 401) throw e;
        failed++;
      }
    }
    const err = failed ? `Couldn't load ${failed === 1 ? 'one calendar' : failed + ' calendars'}. The rest are up to date.` : '';
    update((d) => {
      if (d.demo || !d.gcal) return;
      d.gcal.cals = mergeCals(d.gcal.cals, list);
      applyGcal(d, freshItems(d.gcal.cals, got, win), win, got.map((g) => g.cal));
      d.gcal.last = new Date().toISOString();
      d.gcal.err = err;
    });
    return { ok: !failed, msg: err };
  } catch (e) {
    const msg = calError(e);
    update((d) => { if (d.gcal && !d.demo) d.gcal.err = msg; });
    return { ok: false, msg };
  }
}

/** Turn a calendar on or off. Off takes its events out of your week straight away. */
export function setCalOn(id: string, on: boolean) {
  update((d) => {
    const c = d.gcal?.cals.find((x) => x.id === id); if (!c) return;
    c.on = on;
    if (!on) dropCal(d, id);
  });
  if (on) refreshCalendar();
}

/** What a calendar's events become. They come back fresh as the new kind. */
export function setCalKind(id: string, kind: GcalKind) {
  update((d) => {
    const c = d.gcal?.cals.find((x) => x.id === id); if (!c || c.kind === kind) return;
    c.kind = kind;
    dropCal(d, id);
  });
  refreshCalendar();
}

/**
 * Disconnect: SomaWay's access at Google is taken back. keep: the imported events stay in your week
 * as your own plans. Otherwise they leave your week. Google can only take back all of SomaWay's
 * access at once, so this signs you out of Google too. Your name and photo stay.
 */
export async function disconnectCalendar(keep: boolean) {
  update((d) => {
    if (keep) d.items.forEach((i) => { delete i.gcal; });
    removeGcal(d);
    d.google = null;
  });
  const m = googleLib(); if (!m) return;
  try { await m.GoogleSignin.revokeAccess(); } catch { /* already gone at Google */ }
  try { await m.GoogleSignin.signOut(); } catch { /* already signed out */ }
}

/** "Updated 5 min ago" */
export function lastLine(last: string, now = Date.now()) {
  if (!last) return 'Not updated yet';
  const min = Math.round((now - new Date(last).getTime()) / 60000);
  if (min < 1) return 'Updated just now';
  if (min < 60) return `Updated ${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `Updated ${h} h ago` : `Updated ${Math.round(h / 24)} d ago`;
}

/** From the root layout: keeps the calendar fresh when the app opens and each time you come back.
 *  Log out keeps the imported events with the rest of your week. After you log back in, the next
 *  refresh asks you to connect again if Google signed you out. */
export function useCalendarSync(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const go = () => {
      const g = getState().gcal;
      if (!g || !g.cals.some((c) => c.on) || (g.last && Date.now() - new Date(g.last).getTime() < STALE_MS)) return;
      refreshCalendar();
    };
    go();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') go(); });
    return () => sub.remove();
  }, [ready]);
}
