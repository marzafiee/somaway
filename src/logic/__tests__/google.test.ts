import { describe, expect, it } from '@jest/globals';
import { usesGooglePhoto, withGoogle } from '../google';
import { defaults } from '../state';
import type { GoogleUser } from '../types';

const efua: GoogleUser = { id: '1', email: 'efua@gmail.com', name: 'Efua Mensah', given: 'Efua', family: 'Mensah', photo: 'https://lh3.googleusercontent.com/a/efua' };

describe('withGoogle', () => {
  it('fills in your name and photo on a fresh start', () => {
    const d = defaults();
    withGoogle(d, efua);
    expect(d).toMatchObject({ google: efua, name: 'Efua', lastName: 'Mensah', avatar: { k: 'photo', uri: efua.photo } });
    expect(usesGooglePhoto(d)).toBe(true);
  });
  it('keeps the name and picture you picked', () => {
    const d = { ...defaults(), name: 'Fifi', lastName: 'M', avatar: { k: 'art' as const, id: 'sunny' } };
    withGoogle(d, efua);
    expect(d).toMatchObject({ name: 'Fifi', lastName: 'M', avatar: { k: 'art', id: 'sunny' } });
    expect(usesGooglePhoto(d)).toBe(false);
  });
  it('uses the first word of the full name when Google has no first name', () => {
    const d = defaults();
    withGoogle(d, { ...efua, given: '', family: '', photo: '' });
    expect(d).toMatchObject({ name: 'Efua', lastName: '', avatar: null });
  });
});
