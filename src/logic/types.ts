import type { Day } from './dates';

export type ItemType = 'shift' | 'deadline' | 'activity' | 'other' | 'rest' | 'class';
/** A time you picked for a reminder: "@7:30 PM" on the day, "-1@7:30 PM" the day before */
export type RemAt = `@${string}` | `-1@${string}`;
export type Rem = 'none' | 'start' | '10m' | '30m' | '1h' | 'morning' | '1d' | '2d' | RemAt;
export type Weather = 'Clear' | 'Clearing' | 'Cloudy' | 'Stormy';
export type Dir = 'heavier' | 'lighter';

export interface Item {
  id: number;
  type: ItemType;
  title: string;
  date: string;          // first date (ISO). Repeating items repeat on this weekday.
  start?: string;        // "12:00 PM"
  end?: string;
  due?: string;          // deadlines: "6:00 PM" or ''
  repeat?: boolean;
  skip?: string[];       // repeating items: dates to leave out
  until?: string;        // repeating items: last date
  series?: number;       // items planned together on more than one day share this
  sup?: string;          // shifts: supervisor id
  course?: string;       // deadlines
  done?: boolean;        // deadlines
  rem?: Rem;             // the first reminder, for older code. rems wins when it is set.
  rems?: Rem[];          // every reminder on this item. [] is none.
  note?: string;         // e.g. "Moved from Wednesday"
  gcal?: GcalRef;        // set when the item is a copy of a Google Calendar event (#17)
  color?: ClassColor;    // classes: the course colour. logic/colors.ts turns it into inks.
}

/** A course colour, named like Google Calendar's 11 event colours */
export type ClassColor =
  | 'tomato' | 'flamingo' | 'tangerine' | 'banana' | 'sage' | 'basil'
  | 'peacock' | 'blueberry' | 'lavender' | 'grape' | 'graphite';

export interface Sup {
  id: string; name: string; role: string; place: string; phone?: string;
  pr: 'she' | 'he' | 'they'; ob: 'her' | 'him' | 'them';
}

export interface Classes { days: Day[]; start: string; end: string }

/** Movement on a check-in. min 0: she didn't say how long. 60 means 60 minutes or more. */
export type MoveKind = 'walk' | 'workout' | 'sport' | 'dance' | 'other';
export interface Move { k: MoveKind; min: number }
/** mv: how she moved. null: asked, picked nothing. Missing: not asked (tracking off, or a one tap check-in). wa: glasses of water that day so far. */
export interface Entry { t: string; en: number; tg: string[]; fw: string[]; note: string; mv?: Move | null; wa?: number }
export interface BodyDay { sl: number | null; en: number | null; tg: string[]; fw: string[]; ent?: Entry[]; note?: string }

export interface FcAdj { from: Weather; to: Weather; src?: string; dir: Dir; manual?: boolean }
export interface FcSug { iso: string; from: Weather; to: Weather; src: string; dir: Dir; status: 'pending' | 'yes' | 'kept' | 'undone'; shown: boolean }
export interface Mismatch { dir: Dir; reasons: string[] }

export type AskKind = 'swap' | 'short' | 'light' | 'other';
export interface Req {
  id: number;
  iso: string;               // the heavy day
  kind: 'request' | 'headsup';
  ask: AskKind;
  askOther: string;
  offer: boolean;
  msg: string;
  to: string;                // supervisor id
  status: 'draft' | 'sent';
  at: string;                // "Sun 7:40 PM"
  reply: null | 'agreed' | 'no' | 'none';
  swapTo?: string;
  remindDraft?: boolean;
  sentIso?: string;          // the day it was sent
  askedIso?: string;         // the day we last asked if they replied
  due?: boolean;             // she chose to name what is due that day (never sleep or energy)
  makeUp?: string;           // the day she makes up the hours she offered
}

export interface Moment { id: number; at: string; iso: string; to: string; caption: string; en: number | null; photo?: string }
export interface Group { id: string; name: string; members: string[] }
/** A friend. sid is their account id on SomaWay's server, when they came from there. */
export interface Friend { n: string; u: string; en?: number; t?: string; cap?: string; pic?: string; sid?: string }
/** One chat message. `mom` is the friend (username) whose moment it replies or reacts to. */
export interface Msg { id: number; me?: boolean; from?: string; text?: string; react?: string; mom?: string; at: string }

export type DemoDay = 'sun' | 'mon' | 'tue';
export type Theme = 'light' | 'dark' | 'auto';

export interface State {
  v: number;             // data version. logic/migrate.ts brings older saved data up to date.
  onboarded: boolean;
  demo: boolean;
  demoDay: DemoDay;
  name: string;
  lastName: string;
  username: string;
  school: string;
  items: Item[];
  nextId: number;
  classes: Classes | null;
  sups: Sup[];
  bodyLog: Record<string, BodyDay>;
  sleepGoal: number;                 // hours
  firstUse: string;                  // ISO of the first day using the app
  theme: Theme;
  pal: string;
  remind: { sun: boolean; mon: boolean; pm: boolean; items: boolean; fc: boolean };
  times: { sun: string; mon: string; pm: string };
  notifOK: boolean;
  myWords: string[];
  myTags: string[];
  courses: string[];
  fcAdj: Record<string, FcAdj>;
  fcSug: FcSug | null;
  mm: Record<string, Mismatch>;
  nv: Record<string, 'yes' | 'no' | null>;
  nvNote: Record<string, string>;
  helped: string[];
  reqs: Req[];
  planned: Record<string, boolean>;  // Monday ISO -> planned
  moments: Moment[];
  groups: Group[];
  friends: Friend[];
  freq: Friend[];
  sent: Friend[];                    // friend requests you sent
  chats: Record<string, Msg[]>;      // key: a friend's username, or a group id
  unread: Record<string, number>;
  react: Record<string, string>;     // friend username -> your reaction to their moment
  typing: string | null;             // "chat|name" while a friend is typing
  seenTips: string[];
  // feat/checkin-v7
  naps: Record<string, number>;      // iso -> nap minutes from the full check-in
  rested: Record<string, number>;    // iso -> did you wake up rested? 0 Not really, 1 A bit, 2 Yes
  // feat/onboarding-v7
  places: string[];                  // your workplaces, the main one first
  // feat/menu-v7
  avatar: MyAv | null;               // your picture: a photo, a buddy or your initial. null: your initial in the theme colour
  aic: string;                       // the app icon you picked (the real icon changes in a native build)
  // feat/buddy
  tourDone: boolean;                 // finished or skipped the tour
  tourAsked: boolean;                // asked once after setup if she wants the tour
  bodySeen: boolean;                 // opened the Body tab at least once
  buddy: boolean;                    // show the cloud buddy on the tab bar
  tipRem: Record<string, string>;    // today tip key -> reminder time she picked
  tipNo: Record<string, string[]>;   // today tip key -> why it was not for her
  // Google sign-in (#16) and Google Calendar (#17)
  google: GoogleUser | null;         // the Google account you signed in with. null: not signed in with Google
  gcal: Gcal | null;                 // the Google Calendar import. null: not connected
  // Learn reminders (#18)
  learnRem: Record<string, LearnRem>; // Learn article id -> the reminder she set from it
  // Choose what you track
  track: Track;                      // what she logs when she checks in, besides sleep and energy
  // Classes
  brk?: number;                      // the shortest free time between classes that counts as a break, in minutes. 0: don't count breaks. Missing: 2 hours
  clsMoved?: boolean;                // her class times became class items (data version 4). Your classes says so once.
}

/** What she chose to keep an eye on. Sleep and energy are always on because the forecast uses them. */
export interface Track { mood: boolean; move: boolean; water: boolean }

/** A one-time reminder from a Learn article: the day it goes off and the time she picked */
export interface LearnRem { iso: string; time: string }

// feat/menu-v7
/** Your picture. `c` is a colour slot from the theme, so it follows theme changes. */
export type MyAv = { k: 'photo'; uri: string } | { k: 'art'; id: string } | { k: 'ini'; c: number };

// Google sign-in (#16) and Google Calendar (#17)
/** Your Google account, as Google shares it at sign-in. Kept on this phone only. */
export interface GoogleUser { id: string; email: string; name: string; given: string; family: string; photo: string }
/** What an item copied from Google Calendar remembers. k is one event on one day. up is when Google last changed the event. */
export interface GcalRef { cal: string; k: string; up: string }
/** What a calendar's events become in your week */
export type GcalKind = 'activity' | 'shift' | 'deadline';
export interface GcalCal { id: string; name: string; color: string; on: boolean; kind: GcalKind; primary?: boolean }
export interface Gcal {
  cals: GcalCal[];                   // your Google calendars. on: brought into your week
  last: string;                      // when the last refresh worked (ISO time). '' before the first one
  err: string;                       // why the last refresh failed. '' when it worked
  keys: string[];                    // event keys brought in last time
  gone: string[];                    // event keys you deleted here, so they stay deleted
}
