// Efua's demo week (the prototype's data), so the app can be shown without setting anything up.
import { classItems } from './migrate';
import type { BodyDay, DemoDay, Item, State, Sup } from './types';

export const DEMO_TODAY: Record<DemoDay, string> = { sun: '2026-11-22', mon: '2026-11-23', tue: '2026-11-24' };
export const DEMO_CLOCK: Record<DemoDay, string> = { sun: '7:00 PM', mon: '7:30 AM', tue: '9:00 AM' };
export const DEMO_SLEEP: Record<DemoDay, number> = { sun: 8.4, mon: 340 / 60, tue: 410 / 60 };

export const SUPS0: Sup[] = [
  { id: 'mb', name: 'Mrs. Boateng', role: 'Shift supervisor', place: 'Ashesi Shop', pr: 'she', ob: 'her' },
  { id: 'mo', name: 'Mr. Owusu', role: 'Shop manager', place: 'Ashesi Shop', pr: 'he', ob: 'him' },
];

export function demoItems(): Item[] {
  return [
    { id: 1, type: 'shift', title: 'Ashesi Shop', date: '2026-11-03', start: '12:00 PM', end: '4:30 PM', repeat: true, sup: 'mb', rem: '1h' },
    { id: 2, type: 'shift', title: 'Ashesi Shop', date: '2026-11-04', start: '12:00 PM', end: '4:30 PM', repeat: true, sup: 'mb', rem: '1h' },
    { id: 3, type: 'deadline', title: 'Statistics quiz', course: 'Statistics', date: '2026-11-25', due: '6:00 PM', rem: '1d' },
    { id: 4, type: 'deadline', title: 'HCI quiz', course: 'HCI', date: '2026-11-26', due: '10:30 AM', rem: '1d' },
    { id: 5, type: 'deadline', title: 'Project submission', course: 'HCI', date: '2026-11-26', due: '11:59 PM', rem: '2d' },
    { id: 6, type: 'activity', title: 'Choir rehearsal', date: '2026-11-02', start: '6:00 PM', end: '8:00 PM', repeat: true, rem: 'morning' },
    { id: 7, type: 'deadline', title: 'HCI M2 report', course: 'HCI', date: '2026-11-13', due: '11:59 PM', done: true, rem: '1d' },
    { id: 8, type: 'deadline', title: 'Statistics assignment 3', course: 'Statistics', date: '2026-11-18', due: '5:00 PM', done: true, rem: '1d' },
    { id: 9, type: 'deadline', title: 'Academic writing essay', course: 'Writing', date: '2026-11-30', due: '', rem: '1d' },
    { id: 10, type: 'other', title: 'Hall meeting', date: '2026-12-01', start: '5:00 PM', end: '6:00 PM', rem: '30m' },
    { id: 11, type: 'deadline', title: 'Statistics assignment 4', course: 'Statistics', date: '2026-12-02', due: '5:00 PM', rem: '1d' },
    { id: 12, type: 'deadline', title: 'HCI M3 report', course: 'HCI', date: '2026-12-04', due: '11:59 PM', rem: '2d' },
    { id: 13, type: 'deadline', title: 'HCI reading quiz', course: 'HCI', date: '2026-11-19', due: '10:30 AM', done: true, rem: '1d' },
    { id: 14, type: 'deadline', title: 'Writing draft', course: 'Writing', date: '2026-11-19', due: '11:59 PM', done: true, rem: '1d' },
  ];
}

/** Classes Monday to Friday, 8:00 to 11:00 AM, as one weekly series (ids 20 to 25) */
const DEMO_CLASSES = () => classItems({ days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: '8:00 AM', end: '11:00 AM' }, 20);

const B = (sl: number, en: number | null, tg: string[] = [], fw: string[] = []): BodyDay => ({ sl, en, tg, fw });
export function demoBody(): Record<string, BodyDay> {
  const b: Record<string, BodyDay> = {
    '2026-11-09': B(7.0, 3), '2026-11-10': B(6.5, 2, ['Tired'], ['Drained']), '2026-11-11': B(6.2, 2), '2026-11-12': B(7.1, 3, ['Exercised']),
    '2026-11-13': B(6.0, 2, [], ['Stressed']), '2026-11-14': B(8.0, 4, [], ['Relaxed', 'Happy']), '2026-11-15': B(7.6, 3),
    '2026-11-16': B(7.2, 3, ['Exercised'], ['Calm', 'Focused']), '2026-11-17': B(6.1, 1, ['Tired'], ['Stressed', 'Drained']),
    '2026-11-18': B(5.3, 1, ['Tired', 'Headache'], ['Stressed', 'Drained', 'Nervous']), '2026-11-19': B(5.0, 0, ['Tired', 'Headache'], ['Worried', 'Foggy']),
    '2026-11-20': B(6.4, null), '2026-11-21': B(8.1, 3, ['Tired'], ['Relaxed', 'Happy']), '2026-11-22': B(8.4, 4, [], ['Relaxed', 'Calm']),
  };
  b['2026-11-18'].ent = [
    { t: '7:50 AM', en: 2, tg: ['Tired'], fw: ['Stressed'], note: '' },
    { t: '6:15 PM', en: 1, tg: ['Tired', 'Headache'], fw: ['Drained', 'Nervous'], note: 'Long shift, then the quiz.' },
  ];
  b['2026-11-22'].ent = [{ t: '7:04 PM', en: 4, tg: [], fw: ['Relaxed', 'Calm'], note: '' }];
  return b;
}

export const FRIENDS0 = [
  { n: 'Ama', u: 'ama.k', en: 3, t: '7:10 PM', cap: 'library till 9, pray for me', pic: 'ama' },
  { n: 'Kofi', u: 'kofi.a', en: 2, t: '6:50 PM', cap: 'moving rooms today. send help', pic: 'kofi' },
  { n: 'Esi', u: 'esi.b', en: 1, t: 'Yesterday', cap: 'me opening the stats slides', pic: 'esi' },
  { n: 'Yaw', u: 'yaw.d' },
];
/** People you can find by username in the demo */
export const DIR = [{ n: 'Abena Owusu', u: 'abena.o' }, { n: 'Kwame Asante', u: 'kwame.a' }, { n: 'Nii Armah', u: 'nii.armah' }, { n: 'Akosua Danso', u: 'akosua.d' }];
/** Chats already going in the demo */
export function demoChats(): Pick<State, 'chats' | 'unread' | 'react' | 'sent' | 'typing'> {
  return {
    chats: {
      g1: [{ id: 1001, from: 'Kofi', text: "who's free for waakye after class friday?", at: '5:40 PM' }, { id: 1002, from: 'Ama', text: 'me!! after 2', at: '5:42 PM' }, { id: 1003, from: 'Esi', text: 'if I survive stats 😭', at: '5:51 PM' }],
      g2: [{ id: 1004, from: 'Yaw', text: 'lab report is due thursday, right?', at: 'Yesterday' }],
      'kofi.a': [{ id: 1005, from: 'Kofi', text: 'you coming to the gym tmrw?', at: '6:52 PM' }],
    },
    unread: { g1: 3, 'kofi.a': 1 }, react: {}, sent: [], typing: null,
  };
}

/** Demo state for one of the three demo days. Sunday: last week done, this week not planned yet. */
export function demoPatch(day: DemoDay): Partial<State> {
  const body = demoBody();
  if (day === 'tue') body['2026-11-23'] = { sl: 340 / 60, en: 1, tg: ['Headache'], fw: ['Stressed'], ent: [{ t: '7:30 AM', en: 1, tg: ['Headache'], fw: ['Stressed'], note: '' }] };
  if (day === 'tue') body['2026-11-24'] = { sl: 410 / 60, en: 2, tg: [], fw: ['Focused'], ent: [{ t: '8:40 AM', en: 2, tg: [], fw: ['Focused'], note: '' }] };
  return {
    onboarded: true, demo: true, demoDay: day, name: 'Efua', lastName: 'Mensah', username: 'efua.m', school: '',
    items: [...demoItems(), ...DEMO_CLASSES()], nextId: 26, classes: null,
    sups: SUPS0.map((x) => ({ ...x })), bodyLog: body, firstUse: '2026-11-02',
    courses: ['Statistics', 'HCI', 'Writing'],
    planned: day === 'sun' ? {} : { '2026-11-23': true },
    friends: FRIENDS0.map((x) => ({ ...x })), freq: [{ n: 'Kojo Mensah', u: 'kojo.m' }],
    groups: [{ id: 'g1', name: 'Close friends', members: ['Ama', 'Kofi', 'Esi'] }, { id: 'g2', name: 'Study group', members: ['Yaw', 'Esi'] }],
    reqs: day === 'tue' ? [{ id: 1, iso: '2026-11-25', kind: 'request', ask: 'swap', askOther: '', offer: false, to: 'mb', status: 'sent', at: 'Sun 7:40 PM', reply: null,
      msg: "Hi Mrs. Boateng, it's Efua. Wednesday 25 Nov is a heavy school day for me. Could I swap my 12:00–4:30 PM shift to another day this week? Thank you." }] : [],
    fcAdj: {}, fcSug: null, mm: {}, nv: {}, nvNote: {}, helped: [], moments: [],
    ...demoChats(),
  };
}
