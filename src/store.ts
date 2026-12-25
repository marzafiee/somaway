// One small store for the whole app. Saved on the phone with AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { addDays, fromKey, FULL, localIso, tkey, wdOf, weekIsos, wkOf } from './logic/dates';
import { MAKEUP_H } from './logic/ask';
import { applyMakeUp, applyMove, applyRest, applyShort } from './logic/ask';
import { demoPatch } from './logic/demo';
import { defaults } from './logic/state';
import { migrate } from './logic/migrate';
import { loggedOut, planLogOut, weekToKeep, weekToRestore, type LogOutPlan } from './logic/session';
import { base, fcBase, isClass, shiftOn, todayIso, WORSE, BETTER } from './logic/forecast';
import { courseKey, recolor } from './logic/classes';
import { makeSug, rollUp } from './logic/body';
import { pastToast, savedEn, withEnergy } from './logic/checkin';
import { applySeries, oneOff, type SeriesSave } from './logic/series';
import type { DemoDay, Dir, Entry, Friend, Item, Move, Req, State, Sup } from './logic/types';
import { applySetup, EMPTY_SETUP, makeMain, removePlace, renamePlace, workplaces, type SetupDraft } from './logic/setup';
import type { LearnRem, MyAv } from './logic/types';
import { remNow } from './logic/reminders';
import { learnRemAt } from './logic/schedule';
import { DEMO_ON } from './demo';

const KEY = 'somaway:v1', OWN = 'somaway:own', LIGHT = 'somaway:light-default';

let S: State = defaults();
let hydrated = false;
let own: State | null = null;          // your own data, kept safe while the demo runs
const subs = new Set<() => void>();
const after = new Set<(s: State) => void>();
let saveT: ReturnType<typeof setTimeout> | null = null;

export function getState() { return S; }
export function isHydrated() { return hydrated; }
export function subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }
/** Run something after every change (used for reminders) */
export function onChange(f: (s: State) => void) { after.add(f); return () => { after.delete(f); }; }
export function useStore() { return useSyncExternalStore(subscribe, getState, getState); }

function emit() {
  subs.forEach((f) => f());
  if (saveT) clearTimeout(saveT);
  saveT = setTimeout(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(S)).catch(() => {});
    after.forEach((f) => { try { f(S); } catch { /* ignore */ } });
  }, 600);
}
/** Change the state. fn gets a copy it can change freely. */
export function update(fn: (d: State) => void) {
  const d: State = JSON.parse(JSON.stringify(S));
  fn(d);
  S = d;
  emit();
}

export async function hydrate() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) S = { ...defaults(), ...migrate(JSON.parse(raw)) };
    const o = await AsyncStorage.getItem(OWN);
    if (o) own = { ...defaults(), ...migrate(JSON.parse(o)) };
    // Light mode became the default. Move phones that still have the old default (Match phone) once.
    if (!(await AsyncStorage.getItem(LIGHT))) {
      if (raw && S.theme === 'auto') { S.theme = 'light'; await AsyncStorage.setItem(KEY, JSON.stringify(S)); }
      if (own && own.theme === 'auto') { own.theme = 'light'; await AsyncStorage.setItem(OWN, JSON.stringify(own)); }
      await AsyncStorage.setItem(LIGHT, '1');
    }
    // The demo is only in development builds (src/demo.ts). A phone an older build left in the demo gets its own week back.
    if (!DEMO_ON && S.demo) {
      S = own ? { ...own, theme: S.theme, pal: S.pal } : { ...defaults(), theme: S.theme, pal: S.pal };
      await AsyncStorage.setItem(KEY, JSON.stringify(S));   // before the parked copy goes, so a failed write never loses your week
      own = null; await AsyncStorage.removeItem(OWN);
    }
  } catch { /* first run */ }
  S.typing = null;
  hydrated = true;
  subs.forEach((f) => f());
}

/* ---------- demo ---------- */
export function enterDemo(day: DemoDay = 'sun') {
  if (!S.demo) { own = S; AsyncStorage.setItem(OWN, JSON.stringify(S)).catch(() => {}); }
  const keep = { theme: S.theme, pal: S.pal };
  S = { ...defaults(), ...demoPatch(day), ...keep };
  emit();
}
export function setDemoDay(day: DemoDay) { if (!S.demo) return; const keep = { theme: S.theme, pal: S.pal }; S = { ...defaults(), ...demoPatch(day), ...keep }; emit(); }
export function leaveDemo() {
  const keep = { theme: S.theme, pal: S.pal };
  S = own ? { ...own, ...keep } : { ...defaults(), ...keep };
  own = null; AsyncStorage.removeItem(OWN).catch(() => {});
  emit();
}
export async function resetAll() { own = null; S = defaults(); await Promise.all([AsyncStorage.removeItem(KEY), AsyncStorage.removeItem(OWN)]).catch(() => {}); emit(); }

/* ---------- log out (#15) ---------- */
// Call these through src/session.ts. They only move your week around on this phone.
// The writes that guard your week throw when they fail, so the caller can say so and nothing is lost.
const KEPT = 'somaway:logged-out';
async function keptWeek(): Promise<State | null> {
  const r = await AsyncStorage.getItem(KEPT);
  if (!r) return null;
  try { return JSON.parse(r) as State; } catch { return null; }
}
/** What logging out now would do: keep your week, and maybe replace one kept earlier */
export async function logOutPlan(): Promise<LogOutPlan> { return planLogOut(S, own, await keptWeek()); }
/** Log out on this phone. Your week is kept aside and the app goes back to the first run. true when a week was kept. */
export async function logOutLocal(): Promise<boolean> {
  const keep = weekToKeep(S, own), next = loggedOut(S);
  if (saveT) clearTimeout(saveT);   // a save still waiting would write your week back over the logged out app
  try {
    if (keep) await AsyncStorage.setItem(KEPT, JSON.stringify(keep));   // first, so a failed write never loses your week
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) { emit(); throw e; }   // still logged in, so the save that was waiting goes ahead
  S = next; own = null;
  await AsyncStorage.removeItem(OWN).catch(() => {});
  emit();
  return !!keep;
}
/** Log back in on this phone: the week kept when you logged out comes back. null when there is none. */
export async function logInLocal(): Promise<State | null> {
  const kept = await keptWeek();
  const w = weekToRestore(S, kept && migrate(kept));   // a week kept by an older build comes back up to date, like in hydrate()
  if (!w) return null;
  if (saveT) clearTimeout(saveT);   // a save still waiting would write the logged out app over your week
  await AsyncStorage.setItem(KEY, JSON.stringify(w));   // before the kept copy goes, so a failed write never loses your week
  S = w; own = null;
  await Promise.all([AsyncStorage.removeItem(KEPT), AsyncStorage.removeItem(OWN)]).catch(() => {});
  emit();
  return S;
}
/** Delete my data removes the kept week too */
export async function forgetKeptWeek(): Promise<void> { await AsyncStorage.removeItem(KEPT); }

/* ---------- check-ins ---------- */
export interface CheckinInput { iso: string; idx?: number; t: string; en: number; tg: string[]; fw: string[]; note: string; sl: number | null; mv?: Move | null; wa?: number }
export function saveCheckin(c: CheckinInput) {
  update((d) => {
    const b = d.bodyLog[c.iso], ent: Entry[] = b ? (b.ent && b.ent.length ? b.ent : b.en != null ? [{ t: '', en: b.en, tg: b.tg || [], fw: b.fw || [], note: '' }] : []) : [];
    const e: Entry = { t: c.t, en: c.en, tg: c.tg, fw: c.fw, note: c.note, ...(c.mv !== undefined ? { mv: c.mv } : null), ...(c.wa != null ? { wa: c.wa } : null) };
    if (c.idx != null && ent[c.idx]) ent[c.idx] = e; else ent.push(e);
    d.bodyLog[c.iso] = rollUp(c.sl != null ? c.sl : b ? b.sl : null, ent);
    c.fw.forEach((w) => { if (!d.myWords.includes(w)) d.myWords.push(w); });
    c.tg.forEach((w) => { if (!d.myTags.includes(w)) d.myTags.push(w); });
  });
}
/** One tap on a battery. The first tap of the day is the check-in. A later tap within the hour changes
 *  the last check-in, otherwise it adds a new one. No page opens. */
export type QuickResult = 'new' | 'changed' | 'same' | 'added';
export function quickCheckin(iso: string, en: number, t: string, sl: number | null): QuickResult {
  let r: QuickResult = 'new';
  update((d) => {
    const b = d.bodyLog[iso], ent: Entry[] = b ? (b.ent && b.ent.length ? b.ent : b.en != null ? [{ t: '', en: b.en, tg: b.tg || [], fw: b.fw || [], note: '' }] : []) : [];
    const last = ent[ent.length - 1], a = last ? tkey(last.t) : null, n = tkey(t);
    if (!last) { ent.push({ t, en, tg: [], fw: [], note: '' }); r = 'new'; }
    else if (!last.t || (a != null && n != null && Math.abs(n - a) <= 60)) { r = last.en === en ? 'same' : 'changed'; ent[ent.length - 1] = { ...last, en }; }
    else { ent.push({ t, en, tg: [], fw: [], note: '' }); r = 'added'; }
    d.bodyLog[iso] = rollUp(b && b.sl != null ? b.sl : sl, ent);
  });
  return r;
}
export function deleteCheckin(iso: string, idx: number) {
  update((d) => {
    const b = d.bodyLog[iso]; if (!b) return;
    const ent = (b.ent || []).filter((_, i) => i !== idx);
    if (!ent.length) { delete d.bodyLog[iso]; return; }
    d.bodyLog[iso] = rollUp(b.sl, ent);
  });
}
export function setSleep(iso: string, hours: number) { update((d) => { const b = d.bodyLog[iso] || { sl: null, en: null, tg: [], fw: [], ent: [] }; b.sl = hours; d.bodyLog[iso] = b; }); }

/* ---------- plans ---------- */
/** A class adds its name to your courses. Its colour goes on every class with that name. */
function classSaved(d: State, it: Item) {
  const t = isClass(it) ? (it.title || '').trim() : '';
  if (!t) return;
  if (!d.courses.some((c) => courseKey(c) === courseKey(t))) d.courses.push(t);
  if (it.color) d.items = recolor(d.items, t, it.color);
}
/** scope 'one' changes only this date of a repeating item */
export function saveItem(it: Item, scope: 'all' | 'one' = 'all', iso?: string) {
  update((d) => {
    if (it.type === 'deadline' && it.course && !d.courses.includes(it.course)) d.courses.push(it.course);
    classSaved(d, it);
    if (!it.id) { it.id = d.nextId++; d.items.push(it); return; }
    const k = d.items.findIndex((x) => x.id === it.id);
    if (k < 0) { d.items.push(it); return; }
    const old = d.items[k];
    if (scope === 'one' && old.repeat && iso) {
      old.skip = (old.skip || []).concat(iso);
      d.items.push(oneOff(it, d.nextId++, it.date || iso));
    } else d.items[k] = it;
  });
}
export function deleteItem(id: number, scope: 'all' | 'one' = 'all', iso?: string) {
  update((d) => {
    const it = d.items.find((x) => x.id === id); if (!it) return;
    if (it.repeat && scope === 'one' && iso) { it.skip = (it.skip || []).concat(iso); return; }
    if (it.repeat && iso && iso > it.date) { it.until = addDays(iso, -1); return; }   // keep past weeks as they were
    d.items = d.items.filter((x) => x.id !== id);
  });
}
/** Saves a plan on one or more days. Returns the days saved, earliest first. */
export function saveSeries(x: SeriesSave): Item[] { let out: Item[] = []; update((d) => { classSaved(d, x.base); out = applySeries(d, x); }); return out; }
export function toggleDone(id: number) { update((d) => { const it = d.items.find((x) => x.id === id); if (it) it.done = !it.done; }); }
export function markPlanned(mon: string) { update((d) => { d.planned[mon] = true; }); }
/** How long a free stretch between classes has to be to count as a break, in minutes. 0: breaks don't count. */
export function setBrk(m: number) { update((d) => { d.brk = m; }); }
/** Your classes showed its note about class times becoming classes, so it doesn't show again */
export function clsMovedSeen() { if (S.clsMoved) update((d) => { delete d.clsMoved; }); }

/* ---------- forecast that fits you ---------- */
export function saveMM(iso: string, dir: Dir, reasons: string[]) {
  update((d) => {
    d.mm[iso] = { dir, reasons };
    const g = makeSug(d, iso);
    if (g && (!d.fcSug || d.fcSug.status !== 'pending')) d.fcSug = { ...g, shown: false };
  });
  const g = S.fcSug;
  return g && g.status === 'pending' && g.src === iso ? g : null;
}
export function fcYes() { update((d) => { const g = d.fcSug; if (!g) return; d.fcAdj[g.iso] = { from: g.from, to: g.to, src: g.src, dir: g.dir }; g.status = 'yes'; g.shown = true; }); }
export function fcKeep() { update((d) => { if (d.fcSug) { d.fcSug.status = 'kept'; d.fcSug.shown = true; } }); }
export function fcShown() { update((d) => { if (d.fcSug) d.fcSug.shown = true; }); }
export function fcUndo(iso: string) { update((d) => { delete d.fcAdj[iso]; if (d.fcSug && d.fcSug.iso === iso && d.fcSug.status === 'yes') d.fcSug.status = 'undone'; }); }
export function fcFit(iso: string, dir: Dir) {
  let to = '';
  update((d) => {
    const cur = fcBase(d, iso), t = dir === 'heavier' ? WORSE[cur] : BETTER[cur], b = base(d, iso);
    to = t; if (t === cur) return;
    if (t === b) delete d.fcAdj[iso]; else d.fcAdj[iso] = { from: b, to: t, manual: true, dir };
    if (d.fcSug && d.fcSug.iso === iso && d.fcSug.status === 'pending') d.fcSug.status = 'kept';
  });
  return to;
}
export function nvSet(k: string, v: 'yes' | 'no') { update((d) => { d.nv[k] = d.nv[k] === v ? null : v; }); }
export function nvNote(k: string, t: string) { update((d) => { d.nvNote[k] = t; }); }
export function helpTog(w: string) { update((d) => { d.helped = d.helped.includes(w) ? d.helped.filter((x) => x !== w) : d.helped.concat(w); }); }

/* ---------- requests ---------- */
export function stamp(s: State) {
  if (s.demo) return ({ sun: 'Sun 7:40 PM', mon: 'Mon 7:40 AM', tue: 'Tue 9:05 AM' } as Record<DemoDay, string>)[s.demoDay];
  const n = new Date(), h = n.getHours();
  return `${wdOf(localIso(n))} ${h % 12 || 12}:${String(n.getMinutes()).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
export function saveReq(r: Omit<Req, 'id'> & { id?: number }) {
  let id = r.id || 0;
  update((d) => {
    if (!id) { id = d.nextId++; d.reqs.push({ ...r, id } as Req); return; }
    const k = d.reqs.findIndex((x) => x.id === id);
    if (k >= 0) d.reqs[k] = { ...d.reqs[k], ...r, id } as Req; else d.reqs.push({ ...r, id } as Req);
  });
  return id;
}
export function setReply(id: number, reply: 'agreed' | 'no' | 'none', swapTo?: string, makeUp?: string) {
  update((d) => {
    const r = d.reqs.find((x) => x.id === id); if (!r) return;
    r.reply = reply;
    if (reply === 'agreed' && r.ask === 'short') {
      const sh = shiftOn(d, r.iso), st = tkey(sh?.start), en = tkey(sh?.end);
      if (sh && en != null) {
        const end = fromKey(Math.max(st == null ? 0 : st + 60, en - 120)), note = 'Shorter shift, this week only.';
        if (sh.repeat) { sh.skip = (sh.skip || []).concat(r.iso); d.items.push({ ...sh, id: d.nextId++, date: r.iso, end, repeat: false, skip: [], until: undefined, note }); }
        else { sh.end = end; sh.note = note; }
      }
    }
    if (reply === 'agreed' && makeUp) {
      const sh = shiftOn(d, r.iso), st = sh?.start || '12:00 PM', k = tkey(st) ?? 720;
      const sup = d.sups.find((x) => x.id === r.to);
      r.makeUp = makeUp;
      d.items.push({ id: d.nextId++, type: 'shift', title: sh ? sh.title : 'Make-up hours', date: makeUp, start: st, end: fromKey(k + MAKEUP_H * 60), sup: r.to, rem: '1h',
        note: `Make-up hours you offered${sup ? ' ' + sup.name : ''}, for ${FULL[wdOf(r.iso)]}.` });
    }
    if (reply === 'agreed' && swapTo) {
      const sh = shiftOn(d, r.iso); r.swapTo = swapTo;
      if (sh) {
        if (sh.repeat) sh.skip = (sh.skip || []).concat(r.iso); else sh.date = swapTo;
        if (sh.repeat) d.items.push({ ...sh, id: d.nextId++, date: swapTo, repeat: false, skip: [], until: undefined, note: `${FULL[wdOf(r.iso)]} shift moved here, this week only.` });
        else sh.note = `${FULL[wdOf(r.iso)]} shift moved here, this week only.`;
      }
    }
    if (reply === 'no') d.items.push({ id: d.nextId++, type: 'rest', title: 'Rest block', date: r.iso, start: '7:00 PM', end: '9:00 PM', rem: 'none' });
  });
}
/** The newest request for a day */
export function reqFor(s: State, iso: string) { return s.reqs.filter((r) => r.iso === iso).slice(-1)[0] || null; }

/* ---------- people ---------- */
export function saveSup(x: Sup) { update((d) => { const k = d.sups.findIndex((y) => y.id === x.id); if (k >= 0) d.sups[k] = x; else d.sups.push(x); }); }
export function deleteSup(id: string) { update((d) => { d.sups = d.sups.filter((x) => x.id !== id); d.items.forEach((i) => { if (i.sup === id) i.sup = undefined; }); }); }
export function newSupId(s: State) { let i = s.sups.length + 1; while (s.sups.some((x) => x.id === 's' + i)) i++; return 's' + i; }

/* ---------- friends: reactions and chat ----------
 * Chats are saved on this phone only. Sending to a friend's phone needs a server (see README).
 * Demo friends answer, so the chat can be tried in testing. */
const REPLIES: Record<string, string[]> = {
  'ama.k': ['haha thank you 🙏 one more chapter then home', 'yes please. 9:15 at the café?'],
  'kofi.a': ["the mattress won't fit through the door 😭", 'ok 6am. no excuses'],
  'esi.b': ['thank you, I needed that 😭', 'coffee after class tomorrow?'],
  'yaw.d': ['all good, just lab reports this week'],
  'kojo.m': ['hey! thanks for adding me'],
};
const GREPLIES: Record<string, [string, string][]> = { g1: [['Ama', 'same 😂 count me in'], ['Kofi', 'bet. 2:30 at the night market']], g2: [['Esi', 'yes, thursday 11:59']] };
const replied: Record<string, number> = {};
let openChat: string | null = null;
const timeNow = (s: State) => stamp(s).replace(/^\w+ /, '');
export function chatName(s: State, k: string) { const g = s.groups.find((x) => x.id === k); if (g) return g.name; const f = s.friends.find((x) => x.u === k) || s.freq.find((x) => x.u === k); return f ? f.n.split(' ')[0] : k; }
export function sendMsg(k: string, text: string, mom?: string) {
  const t = text.trim(); if (!t) return;
  update((d) => { (d.chats[k] = d.chats[k] || []).push({ id: d.nextId++, me: true, text: t, mom, at: timeNow(d) }); d.unread[k] = 0; });
  if (!S.demo) return;
  const g = S.groups.some((x) => x.id === k), i = replied[k] || 0, r = g ? GREPLIES[k]?.[i] : REPLIES[k]?.[i];
  if (!r) return;
  replied[k] = i + 1;
  const [from, msg] = g ? (r as [string, string]) : [chatName(S, k), r as string];
  setTimeout(() => update((d) => { d.typing = `${k}|${from}`; }), 900);
  setTimeout(() => update((d) => { d.typing = null; (d.chats[k] = d.chats[k] || []).push({ id: d.nextId++, from, text: msg, at: timeNow(d) }); if (openChat !== k) d.unread[k] = (d.unread[k] || 0) + 1; }), 2600);
}
/** The chat on screen, so new messages there don't count as unread */
export function setOpenChat(k: string | null) { openChat = k; if (k && S.unread[k]) update((d) => { d.unread[k] = 0; }); }
/** React to a friend's moment. The reaction also shows in your chat with them. Tap the same one again to take it back. */
export function reactTo(u: string, e: string): boolean {
  let added = false;
  update((d) => {
    const arr = (d.chats[u] = d.chats[u] || []), was = d.react[u], i = arr.findIndex((m) => m.me && m.react && m.mom === u);
    if (i >= 0) arr.splice(i, 1);
    if (was === e) { delete d.react[u]; return; }
    d.react[u] = e; arr.push({ id: d.nextId++, me: true, react: e, mom: u, at: timeNow(d) }); added = true;
  });
  return added;
}
export function sendFriendReq(f: Friend) { update((d) => { if (!d.sent.some((x) => x.u === f.u) && !d.friends.some((x) => x.u === f.u)) d.sent.push({ n: f.n, u: f.u }); }); }
/** Says yes to their friend request: they move from requests to friends */
export function acceptFriendReq(f: Friend) { update((d) => { d.freq = d.freq.filter((x) => x.u !== f.u); if (!d.friends.some((x) => x.u === f.u)) d.friends.push({ n: f.n, u: f.u }); }); }

/* ---------- setup ---------- */
export interface SetupData { name: string; places: { place: string; sup: string; role: string; phone: string; days: string[]; start: string; end: string }[]; classes: State['classes']; remind: State['remind']; times: State['times'] }
export function finishSetup(x: SetupData) {
  update((d) => {
    const today = localIso();
    d.onboarded = true; d.demo = false; d.name = x.name.trim(); d.firstUse = today; d.classes = x.classes; d.remind = x.remind; d.times = x.times;
    x.places.forEach((p, i) => {
      let supId: string | undefined;
      if (p.sup.trim()) { supId = 's' + (d.sups.length + 1); d.sups.push({ id: supId, name: p.sup.trim(), role: p.role.trim() || 'Supervisor', place: p.place.trim(), phone: p.phone.trim(), pr: 'they', ob: 'them' }); }
      weekIsos(wkOf(today)).forEach((iso) => {
        if (p.days.includes(wdOf(iso))) d.items.push({ id: d.nextId++, type: 'shift', title: p.place.trim() || `Workplace ${i + 1}`, date: iso, start: p.start, end: p.end, repeat: true, sup: supId, rem: '1h' });
      });
    });
  });
}
export function today() { return todayIso(S); }

// ---------- feat/checkin-v7 ----------
/** One tap on the energy of an earlier day. Changes that day's last check-in or saves the first one. Returns the toast. */
export function setDayEnergy(iso: string, en: number): string {
  const b = S.bodyLog[iso] || null, m = pastToast(todayIso(S), iso, en, savedEn(b) != null);
  update((d) => { d.bodyLog[iso] = withEnergy(d.bodyLog[iso] || null, en); });
  return m;
}
/** Nap and "did you wake up rested?" from the full check-in. null clears it. */
export function setNapRested(iso: string, nap: number | null, rested: number | null) {
  update((d) => {
    d.naps = d.naps || {}; d.rested = d.rested || {};
    if (nap == null) delete d.naps[iso]; else d.naps[iso] = nap;
    if (rested == null) delete d.rested[iso]; else d.rested[iso] = rested;
  });
}

// ---------- feat/onboarding-v7 ----------
/** Finish the first run: your answers become your week. notifOK is what the phone said. */
export function finishOnboarding(x: SetupDraft, notifOK: boolean) {
  update((d) => { applySetup(d, x, todayIso(d)); d.notifOK = notifOK; });
}
/** Skip set up and go straight in. Nothing is added and reminders stay off. */
export function skipOnboarding() { finishOnboarding(EMPTY_SETUP, S.notifOK); }
/** See the first run again (for Settings > Demo). Your own data is kept safe, like the demo week. */
export function replayFirstRun() {
  if (!S.demo) { own = S; AsyncStorage.setItem(OWN, JSON.stringify(S)).catch(() => {}); }
  const keep = { theme: S.theme, pal: S.pal };
  S = { ...defaults(), ...keep, demo: true, demoDay: 'sun', remind: { sun: false, mon: false, pm: false, items: false, fc: true } };
  emit();
}
/** Rename a workplace (its shifts and supervisors move with it), and make it your main one if asked */
export function saveWorkplace(orig: string, name: string, main = false) {
  update((d) => { const nm = name.trim(); if (orig) renamePlace(d, orig, nm); else if (!workplaces(d).includes(nm)) d.places = [...workplaces(d), nm]; if (main) makeMain(d, nm); });
}
/** Remove a workplace and its shifts. Supervisors stay. */
export function removeWorkplace(p: string) { update((d) => removePlace(d, p)); }
// ---------- feat/week-v7 ----------
// Replies from a supervisor. Marking the reply never changes her week; each change below runs only after she taps yes.
export function replyAgreed(id: number) { update((d) => { const r = d.reqs.find((x) => x.id === id); if (r) r.reply = 'agreed'; }); }
export function replyNo(id: number) { update((d) => { const r = d.reqs.find((x) => x.id === id); if (r) r.reply = 'no'; }); }
/** No reply yet: we ask again tomorrow */
export function askAgain(id: number) { update((d) => { const r = d.reqs.find((x) => x.id === id); if (r) r.askedIso = todayIso(d); }); }
export function moveShift(id: number, to: string) { update((d) => applyMove(d, id, to)); }
export function shortenShift(id: number) { update((d) => applyShort(d, id)); }
export function addMakeUp(id: number, day: string) { update((d) => applyMakeUp(d, id, day)); }
export function addRestBlock(iso: string) { update((d) => applyRest(d, iso)); }
// ---------- feat/menu-v7 ----------
/** Your picture: a photo, a buddy, or your initial in a colour. null goes back to the default. */
export function setAvatar(a: MyAv | null) { update((d) => { d.avatar = a; }); }
/** The app icon you picked. The icon on your home screen changes in a native build. */
export function setAic(id: string) { update((d) => { d.aic = id; }); }
/** Turn one reminder on or off. It only turns on once the phone allows notifications (`allowed`). */
export function setRemind(k: keyof State['remind'], on: boolean, allowed: boolean) {
  update((d) => { if (on) d.notifOK = allowed; d.remind[k] = on && allowed; });
}
export function setRemindTime(k: keyof State['times'], t: string) { update((d) => { d.times[k] = t; }); }
// ---------- feat/buddy ----------
/** The tour was finished or skipped. Asking about it again is not needed. */
export function setTourDone() { update((d) => { d.tourDone = true; d.tourAsked = true; }); }
export function setTourAsked() { update((d) => { d.tourAsked = true; }); }
export function setBodySeen() { if (!S.bodySeen) update((d) => { d.bodySeen = true; }); }
export function setBuddy(on: boolean) { update((d) => { d.buddy = on; }); }
/** A reminder she set from a tip on Today. Only she sees it. */
export function setTipRem(k: string, t: string) { update((d) => { d.tipRem = { ...(d.tipRem || {}), [k]: t }; }); }
export function clearTipRem(k: string) { update((d) => { const r = { ...(d.tipRem || {}) }; delete r[k]; d.tipRem = r; }); }
/** A reminder from a Learn article (id) at `time`, the next time it comes round. Replaces the one she had for it. */
export function setLearnRem(id: string, time: string) {
  const r = learnRemAt(time, remNow(S)); if (r) update((d) => { d.learnRem = { ...(d.learnRem || {}), [id]: r }; });
}
/** A new time for a Learn reminder she has. It stays on its day while that time is still ahead. */
export function setLearnRemTime(id: string, time: string) {
  const cur = S.learnRem?.[id], r = cur ? learnRemAt(time, remNow(S), cur.iso) : null;
  if (r) update((d) => { d.learnRem = { ...(d.learnRem || {}), [id]: r }; });
}
export function clearLearnRem(id: string) { update((d) => { const r = { ...(d.learnRem || {}) }; delete r[id]; d.learnRem = r; }); }
/** Learn reminders SomaWay 1.1 set on the phone, moved into your state once. Ones already in your state stay as they are. */
export function adoptLearnRems(r: Record<string, LearnRem>) { update((d) => { d.learnRem = { ...r, ...(d.learnRem || {}) }; }); }
/** "Not for me" on a tip, with the reasons she picked (or 'skip') */
export function setTipNo(k: string, why: string[]) { update((d) => { d.tipNo = { ...(d.tipNo || {}), [k]: why.length ? why : ['skip'] }; }); }
