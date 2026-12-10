import { describe, expect, it } from '@jest/globals';
import { avColors, avIs, avLook, cleanUname, fullName, inkOn, suggestUname, unameOf } from '../profile';

const PV = { btn: '#6656AE', t: ['#E4F3B8', '#D5ECFA', '#E6E0F7', '#4A4380'] };

describe('names', () => {
  it('joins first and last name, or says You', () => {
    expect(fullName({ name: 'Efua', lastName: 'Mensah' })).toBe('Efua Mensah');
    expect(fullName({ name: ' Efua ', lastName: '' })).toBe('Efua');
    expect(fullName({ name: '', lastName: '' })).toBe('You');
  });
  it('keeps usernames to letters, numbers, dots and underscores', () => {
    expect(cleanUname('Efua M!@ensah_1.')).toBe('efuamensah_1.');
    expect(cleanUname('a'.repeat(30)).length).toBe(24);
  });
  it('suggests a username until you pick one', () => {
    expect(suggestUname({ name: 'Efua', lastName: 'Mensah' })).toBe('efua.m');
    expect(suggestUname({ name: 'Kwame', lastName: '' })).toBe('kwame.a');
    expect(unameOf({ name: 'Efua', lastName: 'Mensah', username: 'efua.codes' })).toBe('efua.codes');
    expect(unameOf({ name: '', lastName: '', username: '' })).toBe('');
  });
});

describe('your picture', () => {
  it('uses your initial in the theme colour when nothing is picked', () => {
    expect(avLook(null, 'efua', PV)).toEqual({ k: 'ini', text: 'E', bg: '#6656AE', ink: '#FFFFFF' });
  });
  it('picks readable text for light colours', () => {
    expect(inkOn('#E4F3B8')).toBe('#1B1B1B');
    expect(inkOn('#3A3A39')).toBe('#FFFFFF');
    expect(avLook({ k: 'ini', c: 4 }, 'Efua', PV)).toMatchObject({ bg: '#E4F3B8', ink: '#1B1B1B' });
  });
  it('has six colours with the theme colour first', () => {
    expect(avColors(PV)).toEqual(['#6656AE', '#4A4380', '#E6E0F7', '#D5ECFA', '#E4F3B8', '#3A3A39']);
  });
  it('draws buddies on their own colour and falls back for unknown ones', () => {
    expect(avLook({ k: 'art', id: 'moon' }, 'Efua', PV)).toEqual({ k: 'art', id: 'moon', bg: '#E6E0F7' });
    expect(avLook({ k: 'art', id: 'nope' }, 'Efua', PV).k).toBe('ini');
  });
  it('knows which option is picked', () => {
    expect(avIs(null, null)).toBe(true);
    expect(avIs({ k: 'ini', c: 0 }, null)).toBe(true);
    expect(avIs({ k: 'art', id: 'sun' }, { k: 'art', id: 'sun' })).toBe(true);
    expect(avIs({ k: 'art', id: 'sun' }, { k: 'art', id: 'moon' })).toBe(false);
    expect(avIs({ k: 'photo', uri: 'x' }, null)).toBe(false);
  });
});
