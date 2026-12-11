/**
 * Stepped outlines for the Flow tokens (16-bit style, DESIGN.md "Jetons"):
 * corners and slants drawn as stairs of whole units instead of arcs and
 * diagonals, like the tiles of the plot plan.
 */

/** Height of one stair, in SVG units. */
const RISE = 2;

/** Corner insets, row by row from the edge: a tile or a segment, and the stepped end of a value pill (24 high). */
export const CORNER = [3, 1] as const;
export const ROUND = [7, 4, 2, 1] as const;

type Point = readonly [number, number];

function path(points: readonly Point[]): string {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

/** A rectangle whose four corners are stairs: `corner[i]` is the inset of the i-th row of `RISE` units. */
export function steppedRect(x: number, y: number, w: number, h: number, corner: readonly number[] = CORNER): string {
  const n = corner.length;
  const at = (i: number): number => corner[i] ?? 0;
  const pts: Point[] = [];
  // Row i of a corner runs from inset at(i) to at(i + 1); past the last row the edge is full.
  for (let i = 0; i < n; i++) pts.push([x + w - at(i), y + i * RISE], [x + w - at(i), y + (i + 1) * RISE]);
  pts.push([x + w, y + n * RISE], [x + w, y + h - n * RISE]);
  for (let i = n - 1; i >= 0; i--) pts.push([x + w - at(i), y + h - (i + 1) * RISE], [x + w - at(i), y + h - i * RISE]);
  for (let i = 0; i < n; i++) pts.push([x + at(i), y + h - i * RISE], [x + at(i), y + h - (i + 1) * RISE]);
  pts.push([x, y + h - n * RISE], [x, y + n * RISE]);
  for (let i = n - 1; i >= 0; i--) pts.push([x + at(i), y + (i + 1) * RISE], [x + at(i), y + i * RISE]);
  return path(pts);
}

/** Stairs from one point to another, `RISE` units at a time, each step vertical then horizontal. */
function stairs(from: Point, to: Point): Point[] {
  const n = Math.max(1, Math.round(Math.abs(to[1] - from[1]) / RISE));
  const dx = (to[0] - from[0]) / n;
  const dy = (to[1] - from[1]) / n;
  const pts: Point[] = [];
  for (let i = 1; i <= n; i++) pts.push([from[0] + (i - 1) * dx, from[1] + i * dy], [from[0] + i * dx, from[1] + i * dy]);
  return pts;
}

/** A document: square corners, its top-right corner folded down in stairs of `fold` units. */
export function docPath(x: number, y: number, w: number, h: number, fold = 6): string {
  return path([[x, y], [x + w - fold, y], ...stairs([x + w - fold, y], [x + w, y + fold]), [x + w, y + h], [x, y + h]]);
}

/** A card (label): its left end cut in stairs of `cut` units, its right corners stepped. */
export function cardPath(x: number, y: number, w: number, h: number, cut = 6): string {
  const r = x + w;
  const b = y + h;
  return path([
    [x + cut, y],
    [r - 3, y],
    [r - 3, y + 2],
    [r - 1, y + 2],
    [r - 1, y + 4],
    [r, y + 4],
    [r, b - 4],
    [r - 1, b - 4],
    [r - 1, b - 2],
    [r - 3, b - 2],
    [r - 3, b],
    [x + cut, b],
    ...stairs([x + cut, b], [x, b - cut]),
    [x, y + cut],
    ...stairs([x, y + cut], [x + cut, y]),
  ]);
}

/**
 * Whole-unit edges of a pollution bar: `loads` laid end to end on a bar of
 * width `w`, full at `full`, cut where the bar ends; each segment starts
 * where the previous one stops.
 */
export function barSegments<T>(loads: readonly (readonly [T, number])[], w: number, full: number): { key: T; x: number; w: number }[] {
  const out: { key: T; x: number; w: number }[] = [];
  let sum = 0;
  for (const [key, v] of loads) {
    const x0 = Math.round((Math.min(sum, full) / full) * w);
    sum += v;
    const x1 = Math.round((Math.min(sum, full) / full) * w);
    if (x1 > x0) out.push({ key, x: x0, w: x1 - x0 });
  }
  return out;
}
