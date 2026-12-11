import { describe, expect, it } from '@jest/globals';
import { DOWNLOAD_URL, inviteMessage, smsLink, waLink } from '../invite';

/** The text WhatsApp or the messages app will type in, read back out of a link */
const textOf = (url: string, key: string) => decodeURIComponent(new RegExp(`[?&]${key}=([^&]*)`).exec(url)?.[1] ?? '');

describe('the invite message', () => {
  it('has a friendly line, your username and the download link', () => {
    const m = inviteMessage('efua.m');
    expect(m).toContain("I'm using SomaWay");
    expect(m).toContain('@efua.m');
    expect(m).toContain(DOWNLOAD_URL);
    expect(DOWNLOAD_URL).toBe('https://github.com/marzafiee/somaway/releases/latest');
  });
  it('still reads well before you have a username', () => {
    const m = inviteMessage('');
    expect(m).not.toContain('@');
    expect(m).toContain(DOWNLOAD_URL);
  });
  it('uses no em dashes', () => {
    expect(inviteMessage('efua.m')).not.toMatch(/\u2014/);
  });
});

describe('WhatsApp links', () => {
  const m = inviteMessage('efua.m');
  it('puts the whole message in text, so WhatsApp opens with it typed in', () => {
    const url = waLink(m);
    expect(url.startsWith('whatsapp://send?text=')).toBe(true);
    expect(textOf(url, 'text')).toBe(m);
  });
  it('opens the chat with a contact when there is a number', () => {
    const url = waLink(m, '024 123 4567');
    expect(url.startsWith('whatsapp://send?phone=233241234567&text=')).toBe(true);
    expect(textOf(url, 'text')).toBe(m);
  });
  it('encodes new lines, ampersands, question marks, hashes and plus signs', () => {
    const tricky = 'Line one\nA & B? #1 + 2 = 3 100% sure';
    const url = waLink(tricky);
    expect(url).not.toMatch(/[\n &#+]/);
    expect(textOf(url, 'text')).toBe(tricky);
  });
  it('keeps emoji', () => {
    const url = waLink('Come study 📚☁️');
    expect(url).toContain('%F0%9F%93%9A');
    expect(textOf(url, 'text')).toBe('Come study 📚☁️');
  });
  it('keeps usernames with dots and underscores', () => {
    expect(textOf(waLink(inviteMessage('kofi_a.99')), 'text')).toContain('@kofi_a.99');
  });
});

describe('text message links', () => {
  const m = inviteMessage('efua.m');
  it('uses &body on iOS and ?body on Android', () => {
    expect(smsLink(m, '+233 24 123 4567', true).startsWith('sms:+233241234567&body=')).toBe(true);
    expect(smsLink(m, '024-123-4567', false).startsWith('sms:0241234567?body=')).toBe(true);
  });
  it('carries the same message', () => {
    expect(textOf(smsLink(m, '0241234567', false), 'body')).toBe(m);
    expect(textOf(smsLink(m, '0241234567', true), 'body')).toBe(m);
  });
});
