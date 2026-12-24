import { describe, expect, it } from '@jest/globals';
import { addNote, applyAsked, cardAction, findMode, findNote, mergeLinks, myProfile, needsRefresh, requestButtons, searchAction, searchTerm, serverConfig, serverMsg, toAsked, toFriend, toSession, type Link } from '../server';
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

describe('findMode and findNote', () => {
  const on = { server: true, signed: false, demo: false, google: true };
  it('only searches for people once you are signed in', () => {
    expect(findMode({ ...on, signed: true })).toBe('search');
    expect(findNote('search')).toBe('');
  });
  it('offers sign-in instead of search when you are signed out and can sign in', () => {
    expect(findMode(on)).toBe('signin');
    expect(findNote('signin')).toBe('Sign in to search for friends by username.');
  });
  it('says finding friends is not available with no server, or with no Google sign-in (a web browser, Expo Go)', () => {
    expect(findMode({ ...on, server: false })).toBe('off');
    expect(findMode({ ...on, server: false, signed: true })).toBe('off');
    expect(findMode({ ...on, google: false })).toBe('off');
    expect(findNote('off')).toBe("Finding friends isn't available in this version.");
  });
  it('keeps the demo apart, even when you are signed in', () => {
    expect(findMode({ ...on, demo: true })).toBe('demo');
    expect(findMode({ ...on, demo: true, signed: true })).toBe('demo');
  });
  it('has no search in the demo, and says so with the same line as a scanned code', () => {
    expect(findNote('demo')).toBe("You can't add friends in the demo.");
    expect(findNote('demo')).toBe(addNote('demo'));
  });
});

describe('cardAction and addNote', () => {
  const d = lists({ friends: [{ n: 'Yaw', u: 'yaw.d' }], sent: [{ n: 'Kofi Asante', u: 'kofi_a' }], freq: [{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }] });
  it('accepts a request or adds someone only with the server', () => {
    expect(cardAction(d, 'ama.k', 'search')).toBe('accept');
    expect(cardAction(d, 'esi.b', 'search')).toBe('add');
    expect(addNote('search')).toBe('');
  });
  it('offers sign-in instead of Accept or Add when you are signed out', () => {
    expect(cardAction(d, 'ama.k', 'signin')).toBe('signin');
    expect(cardAction(d, 'esi.b', 'signin')).toBe('signin');
    expect(addNote('signin')).toBe('Sign in to add friends.');
  });
  it('has no Accept or Add with no server or in the demo, so nothing makes a friend on this phone alone', () => {
    for (const m of ['off', 'demo'] as const) {
      expect(cardAction(d, 'ama.k', m)).toBeNull();
      expect(cardAction(d, 'esi.b', m)).toBeNull();
    }
    expect(addNote('off')).toBe("Adding friends isn't available in this version.");
    expect(addNote('demo')).toBe("You can't add friends in the demo.");
  });
  it('still shows friends and requests you sent the same way everywhere', () => {
    for (const m of ['search', 'signin', 'off', 'demo'] as const) {
      expect(cardAction(d, 'yaw.d', m)).toBe('friends');
      expect(cardAction(d, 'kofi_a', m)).toBe('requested');
    }
  });
});

describe('requestButtons', () => {
  const d = lists({ friends: [{ n: 'Yaw', u: 'yaw.d' }], freq: [{ n: 'Ama Kwarteng', u: 'ama.k', sid: 'id-ama' }] });
  it('shows Accept and Decline only when you are signed in', () => {
    expect(requestButtons(d, 'ama.k', 'search')).toEqual(['accept', 'decline']);
  });
  it('shows only Sign in to accept when you are signed out', () => {
    expect(requestButtons(d, 'ama.k', 'signin')).toEqual(['signin']);
  });
  it('shows no buttons with no server or in the demo', () => {
    expect(requestButtons(d, 'ama.k', 'off')).toEqual([]);
    expect(requestButtons(d, 'ama.k', 'demo')).toEqual([]);
  });
  it('shows no buttons for someone who is already a friend', () => {
    expect(requestButtons(d, 'yaw.d', 'search')).toEqual([]);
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
