// Local reminders. Nothing is sent to a server. Works in Expo Go (local notifications only).
import { Platform } from 'react-native';
import { addDays, dObj, FULL, fmtR, fmtT, localIso, tkey, wdOf } from './logic/dates';
import { itemsOn, fc, hours, stormDay } from './logic/forecast';
import { fmtH } from './logic/dates';
import type { Item, State } from './logic/types';

/* eslint-disable @typescript-eslint/no-explicit-any */
let N: any = null;
function mod(): any {
  if (N !== null) return N || null;
  try { N = require('expo-notifications'); } catch { N = false; }
  return N || null;
}

export async function setupNotifications(onOpen: (url: string) => void) {
  const n = mod(); if (!n) return () => {};
  try {
    n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false, shouldShowAlert: true }) });
    if (Platform.OS === 'android') await n.setNotificationChannelAsync('default', { name: 'Reminders', importance: n.AndroidImportance?.DEFAULT ?? 3 });
    const sub = n.addNotificationResponseReceivedListener((r: any) => { const u = r?.notification?.request?.content?.data?.url; if (typeof u === 'string') onOpen(u); });
    const last = await n.getLastNotificationResponseAsync?.();
    const u = last?.notification?.request?.content?.data?.url; if (typeof u === 'string') setTimeout(() => onOpen(u), 400);
    return () => sub?.remove?.();
  } catch { return () => {}; }
}

export async function askPermission(): Promise<boolean> {
  const n = mod(); if (!n) return false;
  try {
    if (Platform.OS === 'android') await n.setNotificationChannelAsync('default', { name: 'Reminders', importance: n.AndroidImportance?.DEFAULT ?? 3 });
    const cur = await n.getPermissionsAsync();
    if (cur.granted || cur.status === 'granted') return true;
    const r = await n.requestPermissionsAsync();
    return !!(r.granted || r.status === 'granted');
  } catch { return false; }
}

const T = (n: any) => n.SchedulableTriggerInputTypes || {};
function hm(t: string) { const k = tkey(t) ?? 0; return { hour: Math.floor(k / 60) % 24, minute: k % 60 }; }
function at(iso: string, k: number) { const d = dObj(iso); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(k / 60), k % 60, 0); }

/** When to remind about one item on one date */
function itemWhen(i: Item, iso: string): Date | null {
  const r = i.rem || 'none'; if (r === 'none') return null;
  const st = tkey(i.type === 'deadline' ? i.due : i.start);
  if (r === 'morning') return at(iso, 7 * 60);
  if (r === '1d') return at(addDays(iso, -1), st ?? 18 * 60);
  if (r === '2d') return at(addDays(iso, -2), st ?? 18 * 60);
  if (st == null) return at(iso, 7 * 60);
  return at(iso, st - (r === '30m' ? 30 : r === '1h' ? 60 : 0));
}
function itemText(i: Item, iso: string) {
  const day = FULL[wdOf(iso)], when = iso === localIso() ? 'Today' : day;
  if (i.type === 'deadline') return { title: `${when}: ${i.title}`, body: `${i.due ? 'Due ' + fmtT(i.due) : 'Due that day'}. Tap to see your ${day}.` };
  if (i.type === 'shift') return { title: `${when}: ${i.title} shift`, body: `${fmtR(i.start, i.end)}. Tap to see your ${day}.` };
  return { title: `${when}: ${i.title}`, body: `${i.start ? fmtR(i.start, i.end) + '. ' : ''}Tap to see your ${day}.` };
}

let busy = false, again = false;
/** Cancel and re-add every reminder from the current plans. Called after changes. */
export async function reschedule(s: State) {
  const n = mod(); if (!n || !s.onboarded || !s.notifOK) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    if (s.demo) return;            // the demo never touches your real reminders
    await n.cancelAllScheduledNotificationsAsync();
    const ch = Platform.OS === 'android' ? { channelId: 'default' } : {};
    const add = (title: string, body: string, url: string, trigger: any) => n.scheduleNotificationAsync({ content: { title, body, data: { url } }, trigger: { ...trigger, ...ch } }).catch(() => {});
    const tt = T(n);
    if (s.remind.sun) await add('Plan your week', 'Two minutes to see your forecast for the week ahead.', '/plan', { type: tt.WEEKLY ?? 'weekly', weekday: 1, ...hm(s.times.sun) });
    if (s.remind.mon) await add(`Morning${s.name ? ', ' + s.name : ''}`, "How's your body doing? Tap to check in.", '/checkin', { type: tt.DAILY ?? 'daily', ...hm(s.times.mon) });
    if (s.remind.pm) await add('Energy changed?', 'Check in again. It takes a few seconds.', '/checkin?again=1', { type: tt.DAILY ?? 'daily', ...hm(s.times.pm) });
    // the night before a Stormy day
    const sd = stormDay(s);
    if (sd) { const w = at(addDays(sd, -1), 20 * 60); if (w.getTime() > Date.now()) await add(`Your ${FULL[wdOf(sd)]} looks Stormy`, `${fmtH(hours(s, sd))} busy. A good night's sleep helps more than late prep.`, `/day/${sd}`, { type: tt.DATE ?? 'date', date: w }); }
    if (s.remind.fc && s.fcSug && s.fcSug.status === 'pending') {
      // the morning before that day, so it never interrupts you now
      const g = s.fcSug, w = at(addDays(g.iso, -1), tkey(s.times.mon) ?? 450);
      if (w.getTime() > Date.now()) await add(`${FULL[wdOf(g.iso)]} might feel ${g.dir}`, `It looks like last ${FULL[wdOf(g.iso)]}. Open SomaWay to review a forecast change.`, '/home?sug=1', { type: tt.DATE ?? 'date', date: w });
    }
    if (s.remind.items) {
      let c = 0; const now = Date.now(), t0 = localIso();
      for (let k = 0; k < 14 && c < 45; k++) {
        const iso = addDays(t0, k);
        for (const i of itemsOn(s, iso)) {
          if (i.type === 'rest' || (i.type === 'deadline' && i.done)) continue;
          const w = itemWhen(i, iso); if (!w || w.getTime() <= now + 60000) continue;
          const tx = itemText(i, iso); await add(tx.title, tx.body, `/day/${iso}`, { type: tt.DATE ?? 'date', date: w }); c++;
        }
      }
    }
  } catch { /* reminders are best effort */ } finally {
    busy = false;
    if (again) { again = false; reschedule(s); }
  }
}

/** For demos: show what a reminder looks like, 5 seconds from now */
export async function previewReminder(s: State) {
  const n = mod(); if (!n) return false;
  const ok = await askPermission(); if (!ok) return false;
  const sd = stormDay(s);
  const title = sd ? `Your ${FULL[wdOf(sd)]} looks ${fc(s, sd)}` : 'Plan your week';
  const body = sd ? `${fmtH(hours(s, sd))} busy. Tap to plan it.` : 'Two minutes to see your forecast for the week ahead.';
  try {
    await n.scheduleNotificationAsync({ content: { title, body, data: { url: sd ? `/day/${sd}` : '/plan' } }, trigger: { type: T(n).TIME_INTERVAL ?? 'timeInterval', seconds: 5, ...(Platform.OS === 'android' ? { channelId: 'default' } : {}) } });
    return true;
  } catch { return false; }
}
