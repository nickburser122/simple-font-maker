export function tracedGlyphs<T extends { unicode: number }>(
  glyphs: readonly T[],
  outlines: Readonly<Record<number, unknown>>,
  built: number,
): T[] {
  return built > 0 ? glyphs.filter((g) => g.unicode in outlines) : [...glyphs];
}
