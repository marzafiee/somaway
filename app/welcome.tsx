import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { enterDemo, skipOnboarding } from '../src/store';
import { HelloStage, IntroStage, PrivacyStage, SignUpStage, WelcomeStage } from '../src/ui/onboarding';
import { toast } from '../src/ui/kit';
import { logBackIn, resetTo } from '../src/session';

// The first run before set up. Each stage is its own screen (?s=), so the phone's back works.
export default function Welcome() {
  const p = useLocalSearchParams<{ s?: string }>();
  const s = p.s || '';
  const go = (x: string) => router.push(`/welcome?s=${x}`);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/welcome'));
  const demo = () => { enterDemo('sun'); router.replace('/home'); };
  // Logging in brings back the week kept on this phone when you logged out. With none kept, it opens the demo week.
  const logIn = async () => {
    try {
      const n = await logBackIn();
      if (n == null) { demo(); toast('Welcome back, Efua'); return; }
      resetTo('/home'); toast(n ? `Welcome back, ${n}` : 'Welcome back');
    } catch { toast("Couldn't log in. Try again."); }
  };

  if (s === 'ob') return <IntroStage onBack={back} onDone={() => go('signup')} />;
  if (s === 'signup' || s === 'login') {
    const login = s === 'login';
    return <SignUpStage login={login} onBack={back} onToggle={() => router.replace(`/welcome?s=${login ? 'signup' : 'login'}`)}
      onDone={() => (login ? logIn() : go('privacy'))} />;
  }
  if (s === 'privacy') return <PrivacyStage onBack={back} onAgree={() => go('hello')} />;
  if (s === 'hello') return <HelloStage onNext={() => router.push('/setup')} onSkip={() => { skipOnboarding(); router.replace('/home'); }} />;
  return <WelcomeStage onStart={() => go('ob')} onLogin={() => go('login')} onDemo={demo} />;
}
