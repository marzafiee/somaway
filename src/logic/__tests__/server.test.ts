import { describe, expect, it } from '@jest/globals';
import { applyAsked, mergeLinks, myProfile, needsRefresh, searchAction, searchTerm, serverConfig, serverMsg, toAsked, toFriend, toSession, type Link } from '../server';
import type { Friend } from '../types';

const ama = { id: 'id-ama', username: 'ama.k', display_name: 'Ama Kwarteng' };
const kofi = { id: 'id-kofi', username: 'kofi_a', display_name: 'Kofi Asante' };
const ME = 'id-me';
const lists = (o: { friends?: Friend[]; sent?: Friend[]; freq?: Friend[] } = {}) => ({ friends: [], sent: [], freq: [], ...o });

describe('serverConfig', () => {
  it('is off without a URL or a key', () => {
    expect(serverConfig('', 'k')).toBeNull();
    expect(serverConfig('https://abc.supabase.co', '')).toBeNull();
    expect(serverConfig(undefined, undefined)).toBeNull();
    expect(serverConfig('abc.supabase.co', 'k')).toBeNull();
  });
  it('is on with both, and drops a trailing slash', () => {
    expect(serverConfig(' https://abc.supabase.co/ ', ' sb_publishable_x ')).toEqual({ url: 'https://abc.supabase.co', key: 'sb_publishable_x' });
  });
});

describe('toSession and needsRefresh', () => {
  const now = 1_700_000_000_000;
  it('reads a sign-in reply', () => {
    const s = toSession({ access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { id: 'u1' } }, now);
    expect(s).toEqual({ access: 'a', refresh: 'r', exp: now / 1000 + 3600, id: 'u1' });
    expect(needsRefresh(s!, now)).toBe(false);
    expect(needsRefresh(s!, now + 3550 * 1000)).toBe(true);
  });
  it('uses expires_at when the reply has it', () => {
    expect(toSession({ access_token: 'a', refresh_token: 'r', expires_at: 42, user: { id: 'u1' } }, now)?.exp).toBe(42);
  });
  it('is null when a part is missing', () => {
    expect(toSession({ access_token: 'a', user: { id: 'u1' } }, now)).toBeNull();
    expect(toSession(null, now)).toBeNull();
  });
});

describe('searchTerm', () => {
  it('cleans what you typed', () => {
    expect(searchTerm(' @Ama.K ')).toBe('ama.k');
    expect(searchTerm('a%*,')).toBe('');
    expect(searchTerm('ko fi')).toBe('kofi');
  });
  it('needs 3 username characters, like the server', () => {
    expect(searchTerm('am')).toBe('');
    expect(searchTerm('@a_')).toBe('');
    expect(searchTerm('ama')).toBe('ama');
  });
});

describe('toFriend', () => {
  it('reads a search result, which has no account id', () => {
    expect(toFriend({ username: 'ama.k', display_name: 'Ama Kwarteng' })).toEqual({ n: 'Ama Kwarteng', u: 'ama.k' });
    expect(toFriend({ username: 'kofi_a', display_name: '' })).toEqual({ n: 'kofi_a', u: 'kofi_a' });
  });
});

describe('myProfile', () => {
  it('sends your username and name, nothing else', () => {
    expect(myProfile({ name: 'Efua', lastName: 'Mensah', username: 'efua.m' })).toEqual({ username: 'efua.m', display_name: 'Efua Mensah' });
  });
  it('uses the suggested username when you have not picked one', () => {
    expect(myProfile({ name: 'Efua', lastName: '', username: '' })).toEqual({ username: 'efua.a', display_name: 'Efua' });
  });
  it('is null with no username at all', () => {
    expect(myProfile({ name: '', lastName: '', username: '' })).toBeNull();
  });
});

describe('mergeLinks', () => {
  it('puts requests you got and sent in the right lists', () => {
    const d = lists();
    const rows: Link[] = [
      { requester: ama.id, addressee: ME, status: 'pending', a: ama, b: null },
      { requester: ME, addressee: kofi.id, status: 'pending', a: null, b: kofi },
    ];
    mergeLinks(d, rows, ME);
    expect(d.freq).toEqual([{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }]);
    expect(d.sent).toEqual([{ n: 'Kofi Asante', u: 'kofi_a', sid: 'id-kofi' }]);
    expect(d.friends).toEqual([]);
  });
  it('moves an accepted request into friends, and keeps what this phone has for a friend', () => {
    const d = lists({ sent: [{ n: 'Ama', u: 'ama.k' }] });
    mergeLinks(d, [{ requester: ME, addressee: ama.id, status: 'accepted', a: null, b: ama }], ME);
    expect(d.sent).toEqual([]);
    expect(d.friends).toEqual([{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }]);
    const e = lists({ friends: [{ n: 'Ama', u: 'ama.k', cap: 'hi' }] });
    mergeLinks(e, [{ requester: ama.id, addressee: ME, status: 'accepted', a: ama, b: null }], ME);
    expect(e.friends).toEqual([{ n: 'Ama', u: 'ama.k', cap: 'hi', sid: 'id-ama' }]);
  });
  it('drops server requests that are gone, and keeps people added on this phone', () => {
    const d = lists({ sent: [{ n: 'Kofi', u: 'kofi_a', sid: 'id-kofi' }, { n: 'Esi', u: 'esi.b' }], freq: [{ n: 'Ama', u: 'ama.k', sid: 'id-ama' }], friends: [{ n: 'Yaw', u: 'yaw.d', sid: 'id-yaw' }] });
    mergeLinks(d, [], ME);
    expect(d.sent).toEqual([{ n: 'Esi', u: 'esi.b' }]);
    expect(d.freq).toEqual([]);
    expect(d.friends).toEqual([{ n: 'Yaw', u: 'yaw.d', sid: 'id-yaw' }]);
  });
  it('keeps a request you sent while the server hides who you asked, and drops it once they decline', () => {
    const d = lists({ sent: [{ n: 'Kofi Asante', u: 'kofi_a', sid: 'id-kofi' }] });
    mergeLinks(d, [{ requester: ME, addressee: kofi.id, status: 'pending', a: null, b: null }], ME);
    expect(d.sent).toEqual([{ n: 'Kofi Asante', u: 'kofi_a', sid: 'id-kofi' }]);
    mergeLinks(d, [], ME);
    expect(d.sent).toEqual([]);
  });
});

describe('toAsked and applyAsked', () => {
  const amaF = { n: 'Ama Kwarteng', u: 'ama.k' }, kofiF = { n: 'Kofi Asante', u: 'kofi_a' };
  it('reads what ask_friend did', () => {
    expect(toAsked({ id: 'id-ama', status: 'accepted' })).toEqual({ id: 'id-ama', status: 'accepted' });
    expect(toAsked({ id: 'id-kofi', status: 'pending' })).toEqual({ id: 'id-kofi', status: 'pending' });
    expect(toAsked({ id: 'id-ama', status: 'maybe' })).toBeNull();
    expect(toAsked({ status: 'pending' })).toBeNull();
    expect(toAsked('id-ama')).toBeNull();
    expect(toAsked(null)).toBeNull();
  });
  it('makes you friends when Add says yes to their request, even before the sync brings the request in', () => {
    const d = lists({ freq: [{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }] });
    applyAsked(d, amaF, { id: 'id-ama', status: 'accepted' });
    expect(d.freq).toEqual([]);
    expect(d.sent).toEqual([]);
    expect(d.friends).toEqual([{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }]);
    const e = lists();
    applyAsked(e, amaF, { id: 'id-ama', status: 'accepted' });
    expect(e.friends).toEqual([{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }]);
  });
  it('keeps a new request in sent once, with their account id, and never for a friend', () => {
    const d = lists();
    applyAsked(d, kofiF, { id: 'id-kofi', status: 'pending' });
    applyAsked(d, kofiF, { id: 'id-kofi', status: 'pending' });
    expect(d.sent).toEqual([{ n: 'Kofi Asante', u: 'kofi_a', sid: 'id-kofi' }]);
    const e = lists({ friends: [{ n: 'Kofi', u: 'kofi_a' }] });
    applyAsked(e, kofiF, { id: 'id-kofi', status: 'pending' });
    expect(e.sent).toEqual([]);
    expect(e.friends).toEqual([{ n: 'Kofi', u: 'kofi_a' }]);
  });
});

describe('searchAction', () => {
  const d = lists({ friends: [{ n: 'Yaw', u: 'yaw.d' }], sent: [{ n: 'Kofi Asante', u: 'kofi_a' }], freq: [{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }] });
  it('shows where you stand with each person: Friends, Requested, Accept or Add', () => {
    expect(searchAction(d, 'yaw.d', true)).toBe('friends');
    expect(searchAction(d, 'kofi_a', true)).toBe('requested');
    expect(searchAction(d, 'ama.k', true)).toBe('accept');
    expect(searchAction(d, 'esi.b', true)).toBe('add');
  });
  it('shows no Accept or Add without the server, so nothing becomes a friend or a request on this phone alone', () => {
    expect(searchAction(d, 'yaw.d', false)).toBe('friends');
    expect(searchAction(d, 'kofi_a', false)).toBe('requested');
    expect(searchAction(d, 'ama.k', false)).toBeNull();
    expect(searchAction(d, 'esi.b', false)).toBeNull();
  });
});

describe('serverMsg', () => {
  it('says what went wrong in plain words', () => {
    expect(serverMsg(0)).toMatch(/Couldn't reach/);
    expect(serverMsg(409, '23505')).toMatch(/username is taken/);
    expect(serverMsg(401)).toMatch(/Sign in again/);
    expect(serverMsg(500)).toMatch(/Try again/);
  });
  it('explains the friend request limits calmly', () => {
    expect(serverMsg(400, 'SW001')).toMatch(/20 friend requests waiting/);
    expect(serverMsg(400, 'SW002')).toMatch(/send more tomorrow/);
    expect(serverMsg(400, 'SW003')).toMatch(/No one has that username/);
  });
});
