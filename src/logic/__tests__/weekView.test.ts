import { describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteMyData } from '../../session';
import { loadWeekView, saveWeekView } from '../../weekView';
import { PREFS0, PREFS_KEY } from '../calview';

// Saved data lives in memory here. Clearing everything, removing several keys at once
// or listing keys (needed to clear by prefix) fails, so only single named keys can go.
jest.mock('@react-native-async-storage/async-storage', () => {
  const m = new Map<string, string>();
  const no = async () => { throw new Error('Delete all my data removes named keys one at a time'); };
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => m.get(k) ?? null,
      setItem: async (k: string, v: string) => { m.set(k, v); },
      removeItem: async (k: string) => { m.delete(k); },
      clear: no, multiRemove: no, getAllKeys: no,
    },
  };
});
// Only the Week view part of Delete all my data is checked here
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('../../store', () => ({ forgetKeptWeek: async () => {}, resetAll: async () => {} }));
jest.mock('../../notify', () => ({ cancelAllReminders: async () => {} }));
jest.mock('../../ui/kit', () => ({ toast: () => {} }));

describe('Delete all my data', () => {
  it('forgets the Week view and filter, and only that key', async () => {
    saveWeekView({ view: 'month', cats: ['school'] });
    await AsyncStorage.setItem('somaway:light-default', '1');
    expect(await loadWeekView()).toEqual({ view: 'month', cats: ['school'] });
    expect(await AsyncStorage.getItem(PREFS_KEY)).toBe(JSON.stringify({ view: 'month', cats: ['school'] }));

    await deleteMyData();

    expect(await AsyncStorage.getItem(PREFS_KEY)).toBeNull();
    expect(await AsyncStorage.getItem('somaway:light-default')).toBe('1');
    expect(await loadWeekView()).toEqual(PREFS0);
  });
});

