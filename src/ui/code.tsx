// Your friend code on screen: the code in your theme colours, with your picture or the cloud buddy in the middle.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BuddyArt, MyAvatar, usePal } from './buddies';
import { useStore } from '../store';
import { artBg, avLook } from '../logic/profile';
import { codeLook, codeXml, HOLE, qrGrid } from '../logic/code';

/** `value` is what the code holds (see addLink). Without a photo or buddy of your own, the cloud buddy sits in the middle. */
export function FriendCode({ value, size, label }: { value: string; size: number; label: string }) {
  const s = useStore(), t = usePal();
  const xml = useMemo(() => { try { return codeXml(qrGrid(value), codeLook(t.art.k, t.pv.btn)); } catch { return ''; } }, [value, t.art.k, t.pv.btn]);
  const b = Math.round(HOLE * size), pic = Math.round(b * 0.86);
  const mine = avLook(s.avatar, s.name, t.pv).k !== 'ini';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size }}>
      {xml ? <SvgXml xml={xml} width={size} height={size} /> : null}
      <View style={{ position: 'absolute', left: (size - b) / 2, top: (size - b) / 2, width: b, height: b, borderRadius: b / 2, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        {mine ? <MyAvatar size={pic} /> : <BuddyArt id="cloud" size={pic} bg={artBg('cloud', t.pv)} />}
      </View>
    </View>
  );
}
