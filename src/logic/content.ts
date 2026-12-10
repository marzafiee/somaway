// Learn articles and how-to tips shown on Today ("Picked for your week").
import { andJ, FULL, fmtR, wdOf, weekIsos } from './dates';
import { focusMon, stormDay, shiftOn } from './forecast';
import { lwk } from './body';
import type { State } from './types';

export interface Article { id: string; t: string; r: string; c: string; ic: string; intro: (s: State) => string; tips: [string, string][] }
export const ARTS: Article[] = [
  { id: 'sleep', t: 'Sleep before a stormy day', r: '2 min read', c: '#DCE6FF', ic: 'moon',
    intro: (s) => { const sd = stormDay(s); return sd ? `Your ${FULL[wdOf(sd)]} looks Stormy. A good night before helps more than a late night of prep.` : 'A good night before a full day helps more than a late night of prep.'; },
    tips: [['Pick a lights-out time tonight.', 'Set a reminder for a time that suits you.'], ['Do the hard prep earlier.', 'Your focus drops after midnight anyway.'], ['Phone across the room.', 'Start 30 minutes before bed.']] },
  { id: 'eat', t: 'Eating on shift days', r: '2 min read', c: '#FFE9C7', ic: 'meal',
    intro: (s) => { const sd = weekIsos(focusMon(s)).filter((i) => shiftOn(s, i)); const f = sd[0] && shiftOn(s, sd[0]); return f ? `You work ${fmtR(f.start, f.end)} on ${andJ(sd.map((i) => FULL[wdOf(i)]))}, right through lunch.` : 'Long shifts make it easy to skip a meal.'; },
    tips: [['Eat before you go in.', 'Something small beats nothing until evening.'], ['Pack one thing you can eat in two minutes.', 'Groundnuts, a banana or bread.'], ['Plan dinner before the shift.', 'So you are not deciding when you are tired.']] },
  { id: 'reset', t: 'A 5-minute reset between class and work', r: '1 min read', c: '#D9F2E3', ic: 'leaf',
    intro: () => 'Going straight from class to a shift leaves no room to switch. Five minutes is enough.',
    tips: [['Step outside.', 'Light and fresh air help more than scrolling.'], ['Breathe slowly.', 'In for 4, out for 6, five times.'], ['Name one thing.', 'Pick the one thing that matters most at work today.']] },
  { id: 'empty', t: "Signs you're running on empty", r: '3 min read', c: '#FBE0DD', ic: 'pulse',
    intro: (s) => { const n = lwk(s).filter((x) => !x.fut && x.en != null && x.en <= 1).length; return n ? `Your energy was Low or Empty on ${n} days last week. Here is what to watch for.` : 'Running low often shows up before you feel exhausted.'; },
    tips: [['Watch for early signs.', 'Headaches, snapping at people and losing focus often come first.'], ['Two Low days close together is your cue.', 'Drop or move one thing that week.'], ['If it keeps happening, talk to someone.', 'A friend, a supervisor or a health professional.']] },
];

export interface Tip { id: string; t: string; ic: string; intro?: string; steps: [string, string][]; btn?: string; go?: string }
export const TIPS: Tip[] = [
  { id: 'again', t: 'Energy changed? Check in again', ic: 'reset', intro: 'Your energy can change a lot in one day. Add a check-in whenever it does, so you can see how your day really went.',
    steps: [['Tap Check in again on Today.', 'Or tap +, then tap how you feel now.'], ['Pick how your energy is now.', 'Adding it later? Change the time.'], ['See your whole day.', 'Today lists each check-in. Your week shows your latest.']], btn: 'Check in again', go: '/checkin?again=1' },
  { id: 'missed', t: 'Missed a day? Add it', ic: 'cal',
    steps: [['Tap the button below.', 'Or tap +, then Check in for another day.'], ['Pick your energy for that day.', 'Add tags if something was going on.'], ['Tap Save.', 'It shows up in your Body tab.']], btn: 'Add a missed day', go: '/checkin?pick=1' },
  { id: 'times', t: 'Pick your reminder times', ic: 'clock', intro: 'Reminders work best at times that fit your day.',
    steps: [['Open Settings.', 'Reminders are near the top.'], ['Tap a time.', 'Your Sunday planning time or your check-in time.'], ['Pick any time.', 'Use the quick times or set your own.']], btn: 'Open Settings', go: '/settings' },
  { id: 'theme', t: 'Make SomaWay yours', ic: 'palette', intro: 'Pick colours you like, or switch to dark mode.',
    steps: [['Open Settings.', 'Appearance is near the top.'], ['Pick a mode.', 'Light, dark, or match your phone.'], ['Pick a theme.', 'Every theme works in light and dark mode.']], btn: 'Open Settings', go: '/settings' },
  { id: 'share', t: 'Share a moment with friends', ic: 'cam', intro: 'Send a photo and a caption. Friends never see your sleep or energy unless you add it.',
    steps: [['Take a photo.', 'Or pick one you already have.'], ['Pick who sees it.', 'A friend or a group.'], ['Tap Send.', 'Your phone opens the share sheet.']], btn: 'Share a moment', go: '/share' },
  { id: 'body', t: 'Meet your Body tab', ic: 'heart', intro: 'Your sleep, energy and busy hours side by side. More unlocks as you check in.',
    steps: [['Open the Body tab.', 'It sits next to Friends at the bottom.'], ['Check in for a few days.', 'Averages unlock after 3 days.'], ['Read what we noticed.', 'Patterns, not causes.']], btn: 'Open Body', go: '/home?tab=body' },
];

// feat/checkin-v7: the earlier-days tip follows the day pill on the check-in card
const ADD_DAY: Partial<Tip> = {
  t: 'Add an earlier day', intro: 'Forgot to check in yesterday? You can still add it. Any day you add helps your patterns.',
  steps: [['Tap the Today pill on the check-in card.', "You'll find it on Today and in the + menu."], ['Pick Yesterday or Other day.', 'You can also open a past day in Week.'], ['Tap your energy for that day.', 'That saves it. Add sleep or tags if you want.']],
  btn: 'Add yesterday', go: '/home?tab=today&ci=y',
};
Object.assign(TIPS.find((x) => x.id === 'missed') || {}, ADD_DAY);
