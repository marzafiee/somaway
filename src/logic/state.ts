// Fresh state for a new student, and the demo week on top of it.
// Kept out of the store so the rules can be tested without React Native.
import { localIso } from './dates';
import { demoPatch } from './demo';
import type { DemoDay, State } from './types';

export function defaults(): State {
  return {
    v: 1, onboarded: false, demo: false, demoDay: 'sun', name: '', lastName: '', username: '', school: '',
    items: [], nextId: 1, classes: null, sups: [], bodyLog: {}, sleepGoal: 7, firstUse: localIso(), theme: 'light', pal: 'midnight',
    remind: { sun: true, mon: true, pm: false, items: true, fc: true }, times: { sun: '7:00 PM', mon: '7:30 AM', pm: '3:00 PM' }, notifOK: false,
    myWords: [], myTags: [], courses: [], fcAdj: {}, fcSug: null, mm: {}, nv: {}, nvNote: {}, helped: [], reqs: [], planned: {},
    moments: [], groups: [], friends: [], freq: [], sent: [], chats: {}, unread: {}, react: {}, typing: null, seenTips: [],
    // feat/checkin-v7
    naps: {}, rested: {},
    // feat/onboarding-v7
    places: [],
    // feat/menu-v7
    avatar: null, aic: 'sunny',
    // Learn reminders (#18)
    learnRem: {},
    // feat/buddy
    tourDone: false, tourAsked: false, bodySeen: false, buddy: true, tipRem: {}, tipNo: {},
    // Google sign-in (#16) and Google Calendar (#17)
    google: null, gcal: null,
  };
}

/** Efua's demo week on a given day */
export function demoState(day: DemoDay): State {
  return { ...defaults(), ...demoPatch(day) };
}
