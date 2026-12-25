import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { enterDemo, getState, skipOnboarding } from '../src/store';
import { HelloStage, IntroStage, PrivacyStage, SignUpStage, WelcomeStage } from '../src/ui/onboarding';
import { toast } from '../src/ui/kit';
import { logBackIn, resetTo } from '../src/session';
import { googleAvailable, googleSignIn, saveGoogle } from '../src/google';
import { DEMO_ON } from '../src/demo';

// The first run before set up. Each stage is its own screen (?s=), so the phone's back works.
export default function Welcome() {
  const p = useLocalSearchParams<{ s?: string }>();
  const [busy, setBusy] = useState(false);
  const s = p.s || '';
  const go = (x: string) => router.push(`/welcome?s=${x}`);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/welcome'));
  const demo = () => { enterDemo('sun'); router.replace('/home'); };
  // Logging in brings back the week kept on this phone when you logged out. With none kept, a development build
  // opens the demo week, and other builds carry on to set up like a new account.
  const logIn = async () => {
    try {
      const n = await logBackIn();
      if (n == null && DEMO_ON) { demo(); toast('Welcome back, Efua'); return; }
      if (n == null) { go('privacy'); toast("There's no week saved on this phone yet. Let's set up yours."); return; }
      resetTo('/home'); toast(n ? `Welcome back, ${n}` : 'Welcome back');
    } catch { toast("Couldn't log in. Try again."); }
  };
  // Continue with Google. Log in brings back the week kept on this phone; with none kept, or on sign up,
  // you carry on to set up with your name from Google. A replay of the first run (Settings > Demo) only pretends.
  const google = async (login: boolean, pretend: () => void) => {
    if (getState().demo) { pretend(); return; }
    setBusy(true);
    const r = await googleSignIn();
    if (!r.user) { setBusy(false); if (r.msg) toast(r.msg); return; }
    const n = login ? await logBackIn() : null;
    saveGoogle(r.user);
    setBusy(false);
    if (n == null) { go('privacy'); toast("You're signed in. Let's set up your week."); return; }
    resetTo('/home'); toast(n ? `Welcome back, ${n}` : 'Welcome back');
  };

  if (s === 'ob') return <IntroStage onBack={back} onDone={() => go('signup')} />;
  if (s === 'signup' || s === 'login') {
    const login = s === 'login';
    const done = () => (login ? logIn() : go('privacy'));
    return <SignUpStage login={login} onBack={back} onToggle={() => router.replace(`/welcome?s=${login ? 'signup' : 'login'}`)}
      onDone={done} onGoogle={googleAvailable() ? () => google(login, done) : undefined} busy={busy} demo={DEMO_ON} />;
  }
  if (s === 'privacy') return <PrivacyStage onBack={back} onAgree={() => go('hello')} />;
  if (s === 'hello') return <HelloStage onNext={() => router.push('/setup')} onSkip={() => { skipOnboarding(); router.replace('/home'); }} />;
  return <WelcomeStage onStart={() => go('ob')} onLogin={() => go('login')} onDemo={DEMO_ON ? demo : undefined} accounts={googleAvailable()} />;
}
