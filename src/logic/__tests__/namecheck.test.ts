import { describe, expect, it } from '@jest/globals';
import { CHECK_MS, checkNote, checkState, NAME_HINT, nameCheckOn, nameToCheck, toAnswer, type NameCheck } from '../namecheck';

describe('where the username check runs', () => {
  it('runs with the server and Google sign-in, signed in or not', () => {
    expect(nameCheckOn({ server: true, demo: false, google: true })).toBe(true);
  });
  it('stays quiet without a server, in the demo, and in a web browser or Expo Go', () => {
    expect(nameCheckOn({ server: false, demo: false, google: true })).toBe(false);
    expect(nameCheckOn({ server: true, demo: true, google: true })).toBe(false);
    expect(nameCheckOn({ server: true, demo: false, google: false })).toBe(false);
  });
  it('waits a moment after the last key', () => {
    expect(CHECK_MS).toBe(600);
  });
});

describe('the username to check', () => {
  it('asks about a new username of 3 to 24 characters', () => {
    expect(nameToCheck('sunny.day', '')).toBe('sunny.day');
    expect(nameToCheck(' @Sunny_Day ', 'old.name')).toBe('sunny_day');
    expect(nameToCheck('a'.repeat(24), '')).toBe('a'.repeat(24));
  });
  it('waits for 3 characters, like search', () => {
    expect(nameToCheck('', '')).toBe('');
    expect(nameToCheck('ab', '')).toBe('');
    expect(nameToCheck('@ab', '')).toBe('');
  });
  it('skips other characters and names over 24', () => {
    expect(nameToCheck('sunny day', '')).toBe('');
    expect(nameToCheck('sunny-day', '')).toBe('');
    expect(nameToCheck('a'.repeat(25), '')).toBe('');
  });
  it('skips the username Profile opened with', () => {
    expect(nameToCheck('sunny.day', 'sunny.day')).toBe('');
    expect(nameToCheck('sunny.day', '@Sunny.Day')).toBe('');
    expect(nameToCheck('sunny.days', 'sunny.day')).toBe('sunny.days');
  });
});

describe("the server's answer", () => {
  it('takes true and false', () => {
    expect(toAnswer(true)).toBe(true);
    expect(toAnswer(false)).toBe(false);
  });
  it('treats anything else as no answer', () => {
    [null, undefined, 'true', 1, 0, {}, [true]].forEach((r) => expect(toAnswer(r)).toBeNull());
  });
});

describe('the line under Username', () => {
  const a = new Map<string, boolean | null>([['sunny.day', true], ['taken.one', false], ['no.answer', null]]);
  it('shows the usual hint with nothing to check', () => {
    expect(checkState('', a)).toEqual({ k: 'quiet' });
    expect(checkNote({ k: 'quiet' })).toBe(NAME_HINT);
  });
  it('says it is checking until the server answers, without the username', () => {
    expect(checkState('new.one', a)).toEqual({ k: 'checking', u: 'new.one' });
    expect(checkNote(checkState('new.one', a))).toBe("Checking if it's free…");
  });
  it('says free or taken', () => {
    expect(checkState('sunny.day', a)).toEqual({ k: 'free', u: 'sunny.day' });
    expect(checkNote(checkState('sunny.day', a))).toBe('@sunny.day is free.');
    expect(checkState('taken.one', a)).toEqual({ k: 'taken', u: 'taken.one' });
    expect(checkNote(checkState('taken.one', a))).toBe('@taken.one is taken. Try another one.');
  });
  it('goes back to the usual hint when there was no answer', () => {
    expect(checkState('no.answer', a)).toEqual({ k: 'quiet' });
  });
  it('works for usernames that look like built-in names', () => {
    expect(checkState('constructor', new Map())).toEqual({ k: 'checking', u: 'constructor' });
    expect(checkState('__proto__', new Map([['__proto__', false]]))).toEqual({ k: 'taken', u: '__proto__' });
  });
  it('has no dashes', () => {
    const all: NameCheck[] = [{ k: 'quiet' }, { k: 'checking', u: 'abc' }, { k: 'free', u: 'abc' }, { k: 'taken', u: 'abc' }];
    all.forEach((c) => expect(checkNote(c)).not.toMatch(/[\u2013\u2014]/));
  });
});
