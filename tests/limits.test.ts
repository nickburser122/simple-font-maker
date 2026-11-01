import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/store/defaults';
import { LIMITS, clamp, clampSettings } from '../src/store/limits';
import { isValidVersion } from '../src/store/meta';
import type { Settings } from '../src/store/settings.svelte';

function settings(patch: Partial<Settings>): Settings {
  return { ...structuredClone(DEFAULT_SETTINGS), ...patch };
}

describe('clamp', () => {
  it('keeps values inside the range', () => {
    expect(clamp(5, [0, 10])).toBe(5);
    expect(clamp(-5, [0, 10])).toBe(0);
    expect(clamp(50, [0, 10])).toBe(10);
  });
});

describe('clampSettings', () => {
  it('leaves the defaults untouched', () => {
    expect(clampSettings(settings({}))).toEqual(settings({}));
  });

  it('pulls global values back to what the sliders allow', () => {
    const out = clampSettings(
      settings({ threshold: 999, alphamax: 40, turdsize: 2.6, opttolerance: 90, spacing: -900, space: 1e9, kerning: 400 }),
    );
    expect(out.threshold).toBe(LIMITS.threshold[1]);
    expect(out.alphamax).toBe(LIMITS.alphamax[1]);
    expect(out.turdsize).toBe(3);
    expect(out.opttolerance).toBe(LIMITS.opttolerance[1]);
    expect(out.spacing).toBe(LIMITS.spacing[0]);
    expect(out.space).toBe(LIMITS.space[1]);
    expect(out.kerning).toBe(LIMITS.kerning[1]);
  });

  it('bounds per-glyph adjustments so advances stay inside a font table', () => {
    const out = clampSettings(
      settings({
        glyphs: {
          65: { dy: 1e6, scale: 0, lsb: 1e9, rsb: -1e9, missing: false, source: null, alts: null },
          66: { dy: 10, scale: 1.2, lsb: null, rsb: 20, missing: true, source: 'x', alts: ['y'] },
        },
      }),
    );
    expect(out.glyphs[65]).toMatchObject({
      dy: LIMITS.dy[1],
      scale: LIMITS.scale[0],
      lsb: LIMITS.bearing[1],
      rsb: LIMITS.bearing[0],
    });
    expect(out.glyphs[66]).toEqual({ dy: 10, scale: 1.2, lsb: null, rsb: 20, missing: true, source: 'x', alts: ['y'] });
  });

  it('does not mutate its input', () => {
    const input = settings({ space: 1e9 });
    clampSettings(input);
    expect(input.space).toBe(1e9);
  });
});

describe('isValidVersion', () => {
  it('accepts simple decimal versions with surrounding spaces', () => {
    for (const v of ['1.000', '2.5', ' 10.01 ', '999.999']) expect(isValidVersion(v)).toBe(true);
  });

  it('rejects anything else', () => {
    for (const v of ['', 'v1', '1', '1.', '.5', '1.2.3', '1000.0', '1,5', 'abc']) expect(isValidVersion(v)).toBe(false);
  });
});
