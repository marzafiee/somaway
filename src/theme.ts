// Colours and type from the v7 prototype. Midnight is the default theme.
// Fraunces is only for the big page titles; everything else is Rubik 400 or 500.
import { useColorScheme } from 'react-native';
import { useStore } from './store';
import { colorsFor } from './theme/build';

export * from './theme/build';
export * from './theme/type';

export function useColors() {
  const sys = useColorScheme();
  const s = useStore();
  const dark = s.theme === 'auto' ? sys === 'dark' : s.theme === 'dark';
  return colorsFor(s.pal, dark);
}

export const F = { serif: 'Fraunces_500Medium', body: 'Rubik_400Regular', med: 'Rubik_500Medium', semi: 'Rubik_600SemiBold' };
