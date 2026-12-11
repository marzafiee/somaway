import { describe, expect, it, jest } from '@jest/globals';
import { ARTS, TIPS, tipView, todayTips } from '../content';
import { demoState } from '../state';
import { todayIso } from '../forecast';
import { ART_H, ART_IDS, ART_W, artAlt, hasArt, learnXml } from '../../ui/learnArt';

// the pictures are plain SVG strings; nothing here needs to draw them
jest.mock('react-native-svg', () => ({ SvgXml: () => null }));

const TIP_IDS = ['tour', 'missed', 'again', 'storm', 'theme', 'times', 'share', 'body'];

describe('Learn pictures', () => {
  it('has one for every article, tip and Today tip, and for How SomaWay works', () => {
    const s = demoState('sun');
    TIP_IDS.forEach((id) => expect(tipView(s, id)).not.toBeNull());
    const want = [...ARTS.map((a) => a.id), ...TIPS.map((t) => t.id), ...TIP_IDS, ...todayTips(s, todayIso(s)).map((t) => t.kind), 'about'];
    want.forEach((id) => expect([id, hasArt(id)]).toEqual([id, true]));
    expect(hasArt('nope')).toBe(false);
    expect(learnXml('nope')).toBe('');
  });
  it('gives every picture words for screen readers', () => {
    ART_IDS.forEach((id) => {
      const a = artAlt(id);
      expect(a.length).toBeGreaterThan(20);
      expect(a).toMatch(/^[A-Z].*\.$/);
      expect(a).not.toMatch(/—|–/);
      const sh = artAlt(id, true);
      expect(sh.length).toBeGreaterThan(8);
      expect(sh.length).toBeLessThanOrEqual(40);
      expect(sh).toMatch(/^[A-Z][^.—–]*[a-z]$/);
    });
    expect(artAlt('nope')).toBe('');
  });
  it('keeps every picture small, so the app stays light', () => {
    ART_IDS.forEach((id) => expect([id, learnXml(id).length < 8000]).toEqual([id, true]));
  });
  it('draws shapes only, never words', () => {
    ART_IDS.forEach((id) => {
      const x = learnXml(id);
      expect(x.startsWith('<svg')).toBe(true);
      expect(x).toContain(`viewBox="0 0 ${ART_W} ${ART_H}"`);
      expect(x).not.toMatch(/<text|<tspan|<image/);
    });
  });
  it('keeps gradient ids apart, so two pictures on one web page never mix colours', () => {
    const ids = ART_IDS.flatMap((id) => [...learnXml(id).matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('crops small squares inside the picture', () => {
    ART_IDS.forEach((id) => {
      const m = learnXml(id, true).match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
      expect(m).not.toBeNull();
      const [x, y, w, h] = (m as RegExpMatchArray).slice(1).map(Number);
      expect(w).toBe(h);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(ART_W);
      expect(y + h).toBeLessThanOrEqual(ART_H);
    });
  });
});
