// Picking days on the add and edit forms: a week of days to tap, and a field that opens a date.
import React from 'react';
import { Pressable, View } from 'react-native';
import { useColors } from '../theme';
import { Round, Txt } from './kit';
import { Icon } from './icons';
import { addDays, dLabel, dLong, dNum, wdOf, weekIsos, wkRange } from '../logic/dates';

/** One week, Monday first, with arrows to the weeks around it. Days before `min` can't be picked. */
export function WeekStrip({ wk, onWeek, on, onPress, past, min }: { wk: string; onWeek: (wk: string) => void; on: (iso: string) => boolean; onPress: (iso: string) => void; past: string; min?: string }) {
  const C = useColors();
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <Round icon="chevL" size={34} label="Earlier week" onPress={() => onWeek(addDays(wk, -7))} />
        <Txt v="med" style={{ flex: 1, textAlign: 'center' }}>{wkRange(wk)}</Txt>
        <Round icon="chevR" size={34} label="Later week" onPress={() => onWeek(addDays(wk, 7))} />
      </View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {weekIsos(wk).map((d) => { const sel = on(d), off = !!min && d < min; return (
          <Pressable key={d} accessibilityRole="button" accessibilityLabel={dLong(d)} accessibilityState={{ selected: sel, disabled: off }} disabled={off} onPress={() => onPress(d)}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: sel ? C.primary : C.border, backgroundColor: sel ? C.primary : C.surface, opacity: off ? 0.4 : 1 }}>
            <Txt v="small" color={sel ? '#FFFFFF' : C.muted} style={{ fontSize: 12 }}>{wdOf(d)[0]}</Txt>
            <Txt v="med" color={sel ? '#FFFFFF' : d < past ? C.muted : C.text}>{dNum(d)}</Txt>
          </Pressable>); })}
      </View>
    </>
  );
}

/** A button showing a date, like TimeField for times */
export function DateField({ label, value, onPress, placeholder = 'Pick a date' }: { label: string; value: string; onPress: () => void; placeholder?: string }) {
  const C = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ? dLong(value) : 'not set'}`} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 48, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.8 : 1 })}>
      <Txt v="body" color={value ? C.text : C.muted} style={{ flex: 1 }}>{value ? `${label} ${dLabel(value)}` : placeholder}</Txt>
      <Icon name="cal" size={18} color={C.muted} />
    </Pressable>
  );
}
