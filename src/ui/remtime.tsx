// The reminder time chip: a clock, the time and a chevron, so every reminder time looks tappable.
// Chips for a set time open the v7 time picker. Chips for a shift or deadline open its timings.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { F, useColors } from '../theme';
import { addDays, FULL, fmtT, wdOf } from '../logic/dates';
import { itemRemAt, remChoices } from '../logic/remtime';
import { remOpts, tipRemNote, todayTips } from '../logic/content';
import { REMS } from '../logic/labels';
import { remsOf, swapRem } from '../logic/rems';
import { Icon } from './icons';
import { Chip, Chips, Sheet, Txt, toast } from './kit';
import { DEMO_SET } from './notif';
import { TimePicker, type TimePick } from './time';
import { getState, saveItem, setLearnRemTime, setRemindTime, setTipRem, update } from '../store';
import type { Item, Rem, State } from '../logic/types';

type TK = keyof State['times'];
/** What the picker says, without the time */
type PickText = Pick<TimePick, 'title' | 'sub' | 'presets'>;
/** What the picker says for each repeating reminder, with its quick times */
export const REM_TIMES: Record<TK, PickText> = {
  sun: { title: 'Sunday planning reminder', sub: 'Every Sunday. Pick any time.', presets: ['5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'] },
  mon: { title: 'Check-in reminder', sub: 'Every day. Pick any time.', presets: ['6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM', '9:00 AM'] },
  pm: { title: 'Afternoon check-in reminder', sub: 'Every day. Pick any time.', presets: ['1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'] },
};
const SAVED: Record<TK, (t: string) => string> = {
  sun: (t) => `We'll remind you on Sundays at ${t}`,
  mon: (t) => `We'll remind you every day at ${t}`,
  pm: (t) => `We'll ask about your energy at ${t}`,
};

const HINT = 'remtime';
/** She changed a reminder time once, so the hint can go */
function hintSeen(): void { if (!(getState().seenTips || []).includes(HINT)) update((d) => { d.seenTips = [...(d.seenTips || []), HINT]; }); }
/** "Tap the time to change it", until she changes a reminder time for the first time */
export function RemindHint({ s, always }: { s: State; always?: boolean }) {
  const C = useColors();
  if (!always && (s.seenTips || []).includes(HINT)) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
      <Icon name="info" size={15} color={C.muted} /><Txt v="small" style={{ flex: 1 }}>Tap the time to change it.</Txt>
    </View>
  );
}

/** The chip. With pick and onChange it opens the time picker; with onPress it runs that instead. */
export function TimeChip({ time, what, pick, onChange, onPress, dim, ink }: {
  time: string; what: string; pick?: PickText; onChange?: (t: string) => void; onPress?: () => void;
  dim?: boolean; ink?: { bg: string; fg: string };
}) {
  const C = useColors(), [p, setP] = useState<TimePick | null>(null);
  const bg = ink ? ink.bg : C.tint, fg = ink ? ink.fg : C.tintText, shown = fmtT(time);
  const open = () => {
    if (onPress) { onPress(); return; }
    if (pick && onChange) setP({ ...pick, value: time, onDone: (v) => { if (v !== time) { onChange(v); hintSeen(); } } });
  };
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${what}, ${shown}`} accessibilityHint="Changes the time" hitSlop={6} onPress={open}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, minHeight: 34, paddingHorizontal: 11, borderRadius: 100, backgroundColor: bg, opacity: pressed ? 0.75 : dim ? 0.6 : 1 })}>
        <Icon name="clock" size={14} color={fg} />
        <Text style={{ fontFamily: F.med, fontSize: 14, color: fg }}>{shown}</Text>
        <Icon name="chevR" size={13} color={fg} />
      </Pressable>
      {pick ? <TimePicker pick={p} onClose={() => setP(null)} /> : null}
    </>
  );
}

/** A repeating reminder's chip. The new time saves right away, even while the reminder is off. demoSet: in the demo, the toast says DEMO_SET. */
export function SettingTimeChip({ s, k, demoSet }: { s: State; k: TK; demoSet?: boolean }) {
  return <TimeChip time={s.times[k]} what={REM_TIMES[k].title} pick={REM_TIMES[k]} dim={!s.remind[k]}
    onChange={(t) => { setRemindTime(k, t); toast(demoSet && s.demo ? DEMO_SET : s.remind[k] ? SAVED[k](t) : 'Saved. Turn the reminder on to get it'); }} />;
}

// Moving a tip or Learn reminder only changes your state. reschedule() then replaces the notification on the phone.
const moved = (s: State, t: string) => toast(s.demo ? DEMO_SET : `Reminder moved to ${t}. Only you see it`);

/** A reminder from a tip on Today ('night-' or 'rest-' and a date) */
export function TipTimeChip({ s, k, time, what, ink }: { s: State; k: string; time: string; what: string; ink?: { bg: string; fg: string } }) {
  const d = k.slice(k.indexOf('-') + 1), tip = todayTips(s, k.startsWith('night-') ? addDays(d, -1) : d).find((x) => x.k === k), o = tip ? remOpts(tip) : null;
  return <TimeChip time={time} what={what} ink={ink} pick={{ title: 'Remind me at', sub: o?.sub, presets: o?.opts.map((x) => x.t) }}
    onChange={(t) => { if (!tipRemNote(s, k, t)) return; setTipRem(k, t); moved(s, t); }} />;
}

/** What the picker says for a Learn reminder: evening times for the sleep article, daytime for the rest */
export function learnPick(id: string, title: string): PickText {
  return { title, presets: id === 'sleep' ? ['9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM'] : ['7:00 AM', '11:00 AM', '12:00 PM', '5:00 PM'] };
}
/** A reminder you set from a Learn article (id). It stays on its day while the new time is still ahead. */
export function LearnTimeChip({ s, id, time, what }: { s: State; id: string; time: string; what: string }) {
  return <TimeChip time={time} what={what} pick={learnPick(id, what)} onChange={(t) => { setLearnRemTime(id, t); moved(s, t); }} />;
}

/** A reminder row: icon, name, then the time chip. Tapping the words runs onPress. The chip only changes the time. */
export function RemRow({ sq, title, sub, lead, chip, right, onPress }: {
  sq: React.ReactNode; title: string; sub?: string; lead?: string; chip?: React.ReactNode; right?: React.ReactNode; onPress?: () => void;
}) {
  const C = useColors();
  const words = <View style={{ flex: 1, gap: 2 }}><Txt v="med">{title}</Txt>{sub ? <Txt v="small">{sub}</Txt> : null}</View>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 17, padding: 14, marginBottom: 9 }}>
      {sq}
      <View style={{ flex: 1 }}>
        {onPress ? (
          <Pressable accessibilityRole="button" accessibilityLabel={sub ? `${title}, ${sub}` : title} onPress={onPress}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
            {words}{right ? null : <Icon name="chevR" size={16} color={C.muted} />}
          </Pressable>
        ) : words}
        {chip ? <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>{lead ? <Txt v="small">{lead}</Txt> : null}{chip}</View> : null}
      </View>
      {right}
    </View>
  );
}

/** The chip for one reminder on a shift or deadline ("1 hour before"). n is which of its reminders. Opens its timings, each with the time it goes off. */
export function ItemRemChip({ item, on, n = 0 }: { item: Item; on: string; n?: number }) {
  const [open, setOpen] = useState(false), rems = remsOf(item), cur = rems[n] || 'none', w = itemRemAt(item, on, cur);
  if (!w) return null;
  const pick = (r: Rem) => {
    setOpen(false);
    const it = getState().items.find((x) => x.id === item.id);
    if (!it || r === cur) return;
    saveItem({ ...it, ...swapRem(it, n, r) });
    hintSeen();
    const x = itemRemAt(it, on, r);
    toast(x ? `Reminder moved to ${x.label}` : 'Reminder turned off');
  };
  return (
    <>
      <TimeChip time={w.time} what={`Reminder for ${item.title}`} onPress={() => setOpen(true)} />
      <Sheet visible={open} onClose={() => setOpen(false)} title="Remind me" sub={`${item.title}, ${FULL[wdOf(on)]}.${rems.length > 1 ? ' Its other reminders stay.' : ''}${item.repeat ? ' This changes it for every week.' : ''}`}>
        <Chips>
          {remChoices(item).filter((r) => r === cur || !rems.includes(r)).map((r) => { const x = itemRemAt(item, on, r); return <Chip key={r} label={x ? `${REMS[r]} · ${x.label}` : REMS[r]} on={r === cur} onPress={() => pick(r)} />; })}
        </Chips>
      </Sheet>
    </>
  );
}
