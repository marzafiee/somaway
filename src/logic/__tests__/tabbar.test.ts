import { describe, expect, it } from '@jest/globals';
import { ANDROID_GAP, tabBarPad } from '../tabbar';

describe('tabBarPad', () => {
  it('puts the labels above a 3-button navigation bar on Android', () => {
    expect(tabBarPad('android', 48)).toBe(48 + ANDROID_GAP);
  });
  it('puts the labels above the gesture line on Android', () => {
    expect(tabBarPad('android', 24)).toBe(24 + ANDROID_GAP);
  });
  it('never lets an Android navigation bar cover the labels', () => {
    for (const b of [16, 20, 24, 32, 42, 48, 56, 63]) expect(tabBarPad('android', b)).toBeGreaterThan(b);
  });
  it('keeps the iPhone look with a home indicator', () => {
    expect(tabBarPad('ios', 34)).toBe(27);
  });
  it('keeps the web version like the iPhone', () => {
    expect(tabBarPad('web', 34)).toBe(27);
  });
  it('leaves 10 points when there is no inset', () => {
    expect(tabBarPad('android', 0)).toBe(10);
    expect(tabBarPad('ios', 0)).toBe(10);
    expect(tabBarPad('web', 0)).toBe(10);
  });
  it('treats an odd inset as no inset', () => {
    expect(tabBarPad('android', NaN)).toBe(10);
    expect(tabBarPad('ios', -5)).toBe(10);
  });
});
