import type { BezierPoint, Contour, Vec2 } from '../types/font.ts';

let uidCounter = 1;
export function createId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export interface BBox {
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;
  width: number;
  height: number;
}

/** Evaluate cubic Bézier curve at parameter t in [0, 1]. */
export function evalCubicBezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

/** First derivative (tangent vector) of cubic Bézier at t. */
export function evalCubicDerivative(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: 3 * mt * mt * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * mt * mt * (p1.y - p0.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

/** Exact de Casteljau subdivision of cubic Bézier (p0, p1, p2, p3) at parameter t. */
export function splitCubicBezier(
  p0: Vec2,
  p1: Vec2,
  p2: Vec2,
  p3: Vec2,
  t: number
): { left: [Vec2, Vec2, Vec2, Vec2]; right: [Vec2, Vec2, Vec2, Vec2]; point: Vec2 } {
  const lerp = (a: Vec2, b: Vec2): Vec2 => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const q0 = lerp(p0, p1);
  const q1 = lerp(p1, p2);
  const q2 = lerp(p2, p3);
  const r0 = lerp(q0, q1);
  const r1 = lerp(q1, q2);
  const s = lerp(r0, r1);
  return {
    left: [p0, q0, r0, s],
    right: [s, r1, q2, p3],
    point: s,
  };
}

/** Helper to get the absolute cubic control points for segment [a -> b]. */
export function getSegmentCubics(a: BezierPoint, b: BezierPoint): {
  isCurve: boolean;
  p0: Vec2;
  p1: Vec2;
  p2: Vec2;
  p3: Vec2;
} {
  const p0 = { x: a.x, y: a.y };
  const p3 = { x: b.x, y: b.y };
  const hasOut = !!(a.handleOut && (Math.abs(a.handleOut.x) > 0.01 || Math.abs(a.handleOut.y) > 0.01));
  const hasIn = !!(b.handleIn && (Math.abs(b.handleIn.x) > 0.01 || Math.abs(b.handleIn.y) > 0.01));
  const isCurve = hasOut || hasIn;
  const p1 = hasOut && a.handleOut ? { x: a.x + a.handleOut.x, y: a.y + a.handleOut.y } : p0;
  const p2 = hasIn && b.handleIn ? { x: b.x + b.handleIn.x, y: b.y + b.handleIn.y } : p3;
  return { isCurve, p0, p1, p2, p3 };
}

/** Convert font-space Contours into an SVG path string.
 * If `flipYHeight` is provided, maps font Y (upward) to SVG Y (downward): svgY = flipYHeight - fontY.
 */
