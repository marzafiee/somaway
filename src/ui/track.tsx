// "What you track": the same rows in set up and in Settings. Sleep and energy can't be turned off.
import React from 'react';
import { Row, Toggle } from './kit';
import { ALWAYS_ON, TRACK_ROWS, type TrackKey } from '../logic/track';
import type { Track } from '../logic/types';

export function TrackRows({ value, onChange }: { value: Track; onChange: (t: Track) => void }) {
  const flip = (k: TrackKey) => onChange({ ...value, [k]: !value[k] });
  return (
    <>
      <Row icon="moon" title={ALWAYS_ON.title} sub={ALWAYS_ON.sub} />
      {TRACK_ROWS.map(([k, ic, title, sub]) => (
        <Row key={k} icon={ic} title={title} sub={sub} chev={false} onPress={() => flip(k)} right={<Toggle value={value[k]} onChange={() => flip(k)} label={title} />} />
      ))}
    </>
  );
}
