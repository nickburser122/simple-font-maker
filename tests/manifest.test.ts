import { describe, expect, it } from 'vitest';
import html from '../index.html?raw';
import manifestText from '../public/manifest.webmanifest?raw';
import icon192 from '../public/icons/icon-192.png?inline';
import icon512 from '../public/icons/icon-512.png?inline';
import iconMaskable from '../public/icons/icon-maskable-512.png?inline';
import appleIcon from '../public/icons/apple-touch-icon.png?inline';
import { THEME_COLORS } from '../src/store/theme';

const manifest = JSON.parse(manifestText) as {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: { src: string; sizes: string; type: string; purpose: string }[];
};

const files: Record<string, string> = {
  'icons/icon-192.png': icon192,
  'icons/icon-512.png': icon512,
  'icons/icon-maskable-512.png': iconMaskable,
  'icons/apple-touch-icon.png': appleIcon,
};

function pngSize(src: string): [number, number] {
  const uri = files[src];
  expect(uri, src).toMatch(/^data:image\/png;base64,/);
  const bytes = Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const v = new DataView(bytes.buffer);
  expect(v.getUint32(0)).toBe(0x89504e47);
  expect(v.getUint32(4)).toBe(0x0d0a1a0a);
  return [v.getUint32(16), v.getUint32(20)];
}

describe('web app manifest', () => {
  it('is installable: names, start url and standalone display', () => {
    expect(manifest.name.length).toBeGreaterThan(0);
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
  });

  it('uses the light page colour so the splash matches the first paint', () => {
    expect(manifest.background_color).toBe(THEME_COLORS.light);
    expect(manifest.theme_color).toBe(THEME_COLORS.light);
  });

  it('lists icons that exist at their declared sizes, including a maskable one', () => {
    expect(manifest.icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'any')).toBe(true);
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const i of manifest.icons) {
      const [w, h] = i.sizes.split('x').map(Number);
      expect(i.type).toBe('image/png');
      expect(pngSize(i.src)).toEqual([w, h]);
    }
  });

  it('ships an apple touch icon of 180 by 180', () => {
    expect(pngSize('icons/apple-touch-icon.png')).toEqual([180, 180]);
  });

  it('is linked from the page with relative urls so subpath hosting works', () => {
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon" href="./icons/apple-touch-icon.png"');
    expect(html).toContain('name="description"');
  });
});
