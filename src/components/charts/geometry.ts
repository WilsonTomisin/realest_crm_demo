/**
 * A bar with a 4px rounded data-end and a square baseline end. Rounding both ends
 * detaches the mark from its baseline, so the rounding is applied on one side only.
 */
export function barPath(
  x: number,
  y: number,
  width: number,
  height: number,
  end: 'top' | 'right',
  radius = 4,
): string {
  const r = Math.max(0, Math.min(radius, end === 'top' ? height : width, (end === 'top' ? width : height) / 2));
  if (height <= 0 || width <= 0) return '';

  if (end === 'top') {
    return [
      `M${x},${y + height}`,
      `V${y + r}`,
      `Q${x},${y} ${x + r},${y}`,
      `H${x + width - r}`,
      `Q${x + width},${y} ${x + width},${y + r}`,
      `V${y + height}`,
      'Z',
    ].join(' ');
  }

  return [
    `M${x},${y}`,
    `H${x + width - r}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `V${y + height - r}`,
    `Q${x + width},${y + height} ${x + width - r},${y + height}`,
    `H${x}`,
    'Z',
  ].join(' ');
}

/**
 * Clean axis ticks: 0 / 2 / 4 … chosen so the top tick sits at or above the max.
 * `allowFraction` stays off for counts — "2.5 deals" is not a readable tick.
 */
export function niceTicks(max: number, count = 5, allowFraction = false): number[] {
  if (max <= 0) return [0];
  const rough = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const candidates = allowFraction ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10];
  const step = candidates.map((m) => m * magnitude).find((s) => s >= rough) ?? magnitude * 10;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Number(v.toFixed(6)));
  return ticks;
}
