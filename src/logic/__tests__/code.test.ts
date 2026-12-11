import { describe, expect, it } from '@jest/globals';
import { addLink, codeLook, codeXml, HOLE, qrGrid, unameFromLink, validUname, type Grid } from '../code';

describe('the link in your code', () => {
  it('holds only your username', () => {
    expect(addLink('efua.m')).toBe('somaway://add/efua.m');
    expect(addLink('Efua M!')).toBe('somaway://add/efuam');
  });
  it('reads the username back from a scanned code or link', () => {
    expect(unameFromLink('somaway://add/efua.m')).toBe('efua.m');
    expect(unameFromLink('  somaway://add/kofi_a.99/  ')).toBe('kofi_a.99');
    expect(unameFromLink('somaway:///add/efua.m')).toBe('efua.m');
    expect(unameFromLink('SOMAWAY://add/Efua.M')).toBe('efua.m');
    expect(unameFromLink('somaway://add/%40efua.m')).toBe('efua.m');
    expect(unameFromLink('somaway://add/efua%2Em?from=code')).toBe('efua.m');
    expect(unameFromLink(addLink('ama.k'))).toBe('ama.k');
  });
  it('checks a username from an opened link', () => {
    expect(validUname(' @Kofi_A.99 ')).toBe('kofi_a.99');
    ['', '@', 'efua m', 'efua/m', 'efua-m', 'a'.repeat(25)].forEach((x) => expect(validUname(x)).toBe(''));
  });
  it('turns down other codes and broken links', () => {
    ['', 'efua.m', '@efua.m', 'https://somaway.app/add/efua.m', 'whatsapp://send?text=hi', 'somaway://chat/efua.m',
      'somaway://add/', 'somaway://add', 'somaway://add/efua.m/extra', 'somaway://add/efua m', 'somaway://add/efua%20m',
      'somaway://add/%E0%A4%A', 'somaway://add/<script>', 'somaway://add/efua!', 'somaway://add/📚', 'somaway://add/%F0%9F%93%9A',
      `somaway://add/${'a'.repeat(25)}`, 'xsomaway://add/efua.m',
    ].forEach((x) => expect(unameFromLink(x)).toBe(''));
  });
});

/** A fake grid where every square is dark */
const full = (n: number): Grid => ({ size: n, get: () => 1 });
const dots = (xml: string) => (/<path d="([^"]*)"/.exec(xml)?.[1].match(/M/g) || []).length;
const look = { ink: '#132139', eye: '#6656AE', bg: '#FFFFFF' };

describe('drawing your code', () => {
  it('makes a real QR grid with high error correction', () => {
    const g = qrGrid(addLink('efua.m'));
    expect(g.size).toBeGreaterThanOrEqual(25);
    expect((g.size - 17) % 4).toBe(0);
    expect(g.get(0, 0)).toBeTruthy(); // corner eye
    expect(g.get(7, 7)).toBeFalsy();  // the blank line around it
  });
  it('draws round dots, three eyes and a quiet edge', () => {
    const xml = codeXml(full(25), look);
    expect(xml).toContain('viewBox="0 0 29 29"');
    expect(xml.match(/stroke="#6656AE"/g)?.length).toBe(3);
    expect(xml).toContain('fill="#132139"');
    expect(xml).toContain('a0.43 0.43');
  });
  it('keeps the middle clear for your picture, and only the middle', () => {
    const n = 25, W = n + 4, mid = W / 2, r = (HOLE * W) / 2 + 0.5;
    const xml = codeXml(full(n), look);
    const centres = [...xml.matchAll(/M([\d.]+) ([\d.]+)a/g)].map((x) => [Number(x[1]) + 0.43, Number(x[2])]);
    expect(centres.every(([x, y]) => Math.hypot(x - mid, y - mid) >= r - 0.01)).toBe(true);
    const eyes = 3 * 64, cleared = n * n - eyes - dots(xml);
    expect(cleared / (n * n)).toBeLessThan(0.15);
  });
  it('uses the theme colours when they scan well, and navy when they are too light', () => {
    expect(codeLook('#162540', '#6656AE')).toEqual({ ink: '#162540', eye: '#6656AE', bg: '#FFFFFF' });
    expect(codeLook('#E4F3B8', '#D5ECFA')).toEqual({ ink: '#132139', eye: '#132139', bg: '#FFFFFF' });
    expect(codeLook('rgba(0,0,0,1)', 'oops')).toEqual({ ink: '#132139', eye: '#132139', bg: '#FFFFFF' });
  });
});
