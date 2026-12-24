import { describe, expect, it } from '@jest/globals';
import { AVATAR_MAX, MOMENT_MAX, PHOTO_QUALITY, confirmText, fitSize, shareClosed, shareText, usernameText } from '../web';

describe('fitSize', () => {
  it('shrinks a wide photo so its width fits', () => {
    expect(fitSize(4000, 3000, 720)).toEqual({ w: 720, h: 540 });
  });
  it('shrinks a tall photo so its height fits', () => {
    expect(fitSize(3000, 4000, 320)).toEqual({ w: 240, h: 320 });
  });
  it('shrinks a square photo to the max on both sides', () => {
    expect(fitSize(1080, 1080, 320)).toEqual({ w: 320, h: 320 });
  });
  it('never makes a small photo bigger', () => {
    expect(fitSize(200, 100, 720)).toEqual({ w: 200, h: 100 });
    expect(fitSize(720, 300, 720)).toEqual({ w: 720, h: 300 });
  });
  it('rounds to whole pixels', () => {
    expect(fitSize(1000, 333, 320)).toEqual({ w: 320, h: 107 });
  });
  it('keeps very thin photos at least 1 pixel wide', () => {
    expect(fitSize(10000, 1, 320)).toEqual({ w: 320, h: 1 });
  });
  it('gives null for sizes that make no sense', () => {
    expect(fitSize(0, 100, 320)).toBeNull();
    expect(fitSize(100, -5, 320)).toBeNull();
    expect(fitSize(NaN, 100, 320)).toBeNull();
    expect(fitSize(100, 100, 0)).toBeNull();
    expect(fitSize(Infinity, 100, 320)).toBeNull();
  });
  it('keeps profile photos smaller than moment photos', () => {
    expect(AVATAR_MAX).toBeLessThan(MOMENT_MAX);
    expect(PHOTO_QUALITY).toBeGreaterThan(0);
    expect(PHOTO_QUALITY).toBeLessThanOrEqual(1);
  });
});

describe('shareClosed', () => {
  it('is true when the share sheet was closed', () => {
    expect(shareClosed({ name: 'AbortError', message: 'Share canceled' })).toBe(true);
  });
  it('is false for real errors and odd values', () => {
    expect(shareClosed(new Error('Share is not supported in this browser'))).toBe(false);
    expect(shareClosed({ name: 'NotAllowedError' })).toBe(false);
    expect(shareClosed(null)).toBe(false);
    expect(shareClosed(undefined)).toBe(false);
    expect(shareClosed('AbortError')).toBe(false);
  });
});

describe('confirmText', () => {
  it('puts the title above the message', () => {
    expect(confirmText('Delete this check-in?', 'This cannot be undone.')).toBe('Delete this check-in?\n\nThis cannot be undone.');
  });
  it('uses just the title when there is no message', () => {
    expect(confirmText('Log out?', '')).toBe('Log out?');
  });
});

describe('usernameText', () => {
  it('names the username once with one @', () => {
    expect(usernameText('ama')).toBe('Add me on SomaWay. My username is @ama.');
    expect(usernameText('@ama')).toBe('Add me on SomaWay. My username is @ama.');
  });
});

describe('shareText', () => {
  it('uses the message alone when there is no link', () => {
    expect(shareText('My week on SomaWay', undefined)).toBe('My week on SomaWay');
  });
  it('puts the link under the message', () => {
    expect(shareText('Try SomaWay', 'https://example.com')).toBe('Try SomaWay\nhttps://example.com');
  });
  it('does not repeat a link that is already in the message', () => {
    expect(shareText('Try SomaWay https://example.com', 'https://example.com')).toBe('Try SomaWay https://example.com');
  });
  it('uses the link alone when there is no message', () => {
    expect(shareText('', 'https://example.com')).toBe('https://example.com');
  });
  it('never copies a photo link', () => {
    expect(shareText('A moment', 'data:image/jpeg;base64,abc')).toBe('A moment');
  });
});
