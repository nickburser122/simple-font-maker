import type { GlyphAdjust, Settings } from './settings.svelte';

export type Range = readonly [number, number];

export const LIMITS = {
  threshold: [30, 230] as Range,
  alphamax: [0, 1.33] as Range,
  turdsize: [0, 30] as Range,
  opttolerance: [0, 5] as Range,
  spacing: [-40, 100] as Range,
  space: [100, 600] as Range,
  kerning: [0, 100] as Range,
  dy: [-150, 150] as Range,
  scale: [0.6, 1.6] as Range,
  bearing: [-200, 600] as Range,
};

export function clamp(v: number, [lo, hi]: Range): number {
  return Math.min(hi, Math.max(lo, v));
}

function glyph(g: GlyphAdjust): GlyphAdjust {
  return {
    ...g,
    dy: clamp(g.dy, LIMITS.dy),
    scale: clamp(g.scale, LIMITS.scale),
    lsb: g.lsb === null ? null : clamp(g.lsb, LIMITS.bearing),
    rsb: g.rsb === null ? null : clamp(g.rsb, LIMITS.bearing),
  };
}

export function clampSettings(s: Settings): Settings {
  const glyphs: Record<number, GlyphAdjust> = {};
  for (const [k, g] of Object.entries(s.glyphs)) glyphs[Number(k)] = glyph(g);
  return {
    ...s,
    threshold: Math.round(clamp(s.threshold, LIMITS.threshold)),
    alphamax: clamp(s.alphamax, LIMITS.alphamax),
    turdsize: Math.round(clamp(s.turdsize, LIMITS.turdsize)),
    opttolerance: clamp(s.opttolerance, LIMITS.opttolerance),
    spacing: clamp(s.spacing, LIMITS.spacing),
    space: clamp(s.space, LIMITS.space),
    kerning: clamp(s.kerning, LIMITS.kerning),
    glyphs,
  };
}
