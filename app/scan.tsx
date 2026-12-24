import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Field, Header, Round, Screen, Sheet, Txt, toast } from '../src/ui/kit';
import { cleanUname } from '../src/logic/profile';
import { unameFromLink } from '../src/logic/code';

/** Scan a friend's code to open their add-friend card, or type their username instead. A web browser only has the username. */
export default function Scan() {
  return Platform.OS === 'web' ? <ByName /> : <ScanCamera />;
}

/** In a web browser: add a friend by username. Scanning codes needs the Android app. */
function ByName() {
  const [u, setU] = useState('');
  return (
    <Screen>
      <Header title="Add a friend" />
      <Txt v="title" style={{ marginTop: 12 }}>Add them by username</Txt>
      <Txt v="lead" style={{ marginTop: 6, marginBottom: 16 }}>Scanning codes needs the Android app. Ask your friend for their username instead.</Txt>
      <Field value={u} onChange={(t) => setU(cleanUname(t))} placeholder="Their username" prefix="@" maxLength={24} />
      <Btn label="Find them" disabled={!u} onPress={() => router.replace(`/add/${u}` as never)} />
    </Screen>
  );
}

function ScanCamera() {
  const [perm, ask, check] = useCameraPermissions(), ins = useSafeAreaInsets(), { width } = useWindowDimensions();
  const [typing, setTyping] = useState(false), [u, setU] = useState('');
  const lock = useRef(false), bad = useRef('');
  // coming back from Settings after turning the camera on
  useEffect(() => { const sub = AppState.addEventListener('change', (a) => { if (a === 'active') check().catch(() => {}); }); return () => sub.remove(); }, [check]);
  const open = (x: string) => router.replace(`/add/${x}` as never);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home?tab=friends' as never));
  const scanned = ({ data }: BarcodeScanningResult) => {
    if (lock.current || data === bad.current) return; // the same wrong code stays in view: say it once
    lock.current = true;
    const x = unameFromLink(data);
    if (x) { open(x); return; }
    bad.current = data;
    toast("That isn't a SomaWay code. Ask your friend to open My code.");
    setTimeout(() => { lock.current = false; }, 2500);
  };
  const byName = (<>
    <Field value={u} onChange={(t) => setU(cleanUname(t))} placeholder="Their username" prefix="@" maxLength={24} />
    <Btn label="Find them" disabled={!u} onPress={() => { setTyping(false); open(u); }} />
  </>);
  if (!perm?.granted) {
    const off = !!perm && !perm.canAskAgain;
    return (
      <Screen>
        <Header title="Scan a code" />
        <Txt v="title" style={{ marginTop: 12 }}>{off ? 'The camera is off for SomaWay' : "Scan a friend's code"}</Txt>
        <Txt v="lead" style={{ marginTop: 6 }}>{off ? 'Turn it on in Settings to scan codes.' : 'SomaWay uses the camera only while you scan. Nothing is saved.'}</Txt>
        {perm ? <Btn label={off ? 'Open Settings' : 'Allow camera'} style={{ marginTop: 16 }} onPress={off ? () => { Linking.openSettings().catch(() => {}); } : () => { ask().catch(() => {}); }} /> : null}
        <Txt v="kicker" style={{ marginTop: 26, marginBottom: 8 }}>Or add them by username</Txt>
        {byName}
      </Screen>
    );
  }
  const frame = Math.min(width - 80, 280);
  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      <StatusBar style="light" />
      <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={typing ? undefined : scanned} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 20, paddingHorizontal: 20, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row' }}><Round icon="x" label="Close" onPress={close} /></View>
        <View pointerEvents="none" style={{ alignItems: 'center' }}>
          <View style={{ width: frame, height: frame, borderRadius: 28, borderWidth: 3, borderColor: '#FFFFFF' }} />
          <View style={{ marginTop: 16, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 }}>
            <Txt v="med" color="#FFFFFF" style={{ textAlign: 'center' }}>Point your camera at a friend's SomaWay code</Txt>
          </View>
        </View>
        <Btn kind="light" icon="user" label="Add by username instead" onPress={() => setTyping(true)} />
      </View>
      <Sheet visible={typing} onClose={() => setTyping(false)} title="Add by username" sub="Type the username your friend uses in SomaWay.">{byName}</Sheet>
    </View>
  );
}
