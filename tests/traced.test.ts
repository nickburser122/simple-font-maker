import { describe, expect, it } from 'vitest';
import { buildFont, type BuildGlyph, type BuildSettings } from '../src/font/build';
import { tracedGlyphs } from '../src/font/traced';
import { DEFAULT_TRACE } from '../src/trace/params';

const settings: BuildSettings = { family: 'Traced', designer: '', lsb: 40, rsb: 40, space: 300, trace: DEFAULT_TRACE };

function block(unicode: number, size: number): BuildGlyph {
  const w = 40;
  const h = 300;
  const bitmap = new Uint8Array(w * h);
  for (let y = 100 - size; y < 100; y++) for (let x = 10; x < 10 + size; x++) bitmap[y * w + x] = 1;
  return { unicode, w, h, baseline: 100, bitmap };
}

describe('tracedGlyphs', () => {
  const glyphs = [{ unicode: 65 }, { unicode: 66 }, { unicode: 67 }];

  it('keeps every glyph until a preview has been built', () => {
    expect(tracedGlyphs(glyphs, {}, 0)).toEqual(glyphs);
  });

  it('drops glyphs that have no outline in the built preview', () => {
    expect(tracedGlyphs(glyphs, { 65: {}, 67: {} }, 3)).toEqual([{ unicode: 65 }, { unicode: 67 }]);
  });

  it('returns a copy, never the input array', () => {
    expect(tracedGlyphs(glyphs, {}, 0)).not.toBe(glyphs);
  });
});

describe('a speck removed by the speck filter', () => {
  it('has no outline, so it is not counted as ready', async () => {
    const input = [block(65, 40), block(46, 2)];
    const kept = await buildFont(input, { ...settings, trace: { ...DEFAULT_TRACE, turdsize: 0 } });
    expect(Object.keys(kept.outlines).map(Number).sort()).toEqual([46, 65]);
    const filtered = await buildFont(input, { ...settings, trace: { ...DEFAULT_TRACE, turdsize: 20 } });
    expect(Object.keys(filtered.outlines).map(Number)).toEqual([65]);
    expect(tracedGlyphs(input, filtered.outlines, input.length).map((g) => g.unicode)).toEqual([65]);
  });
});
