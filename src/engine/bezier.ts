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
export function contoursToSvgPath(contours: Contour[], flipYHeight?: number): string {
  const fy = (y: number) => (flipYHeight !== undefined ? flipYHeight - y : y);
  const fmt = (n: number) => Number(n.toFixed(2));
  const parts: string[] = [];

  for (const contour of contours) {
    const pts = contour.points;
    if (pts.length === 0) continue;

    parts.push(`M ${fmt(pts[0].x)} ${fmt(fy(pts[0].y))}`);
    const segCount = contour.closed ? pts.length : pts.length - 1;

    for (let i = 0; i < segCount; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const { isCurve, p1, p2, p3 } = getSegmentCubics(a, b);
      if (isCurve) {
        parts.push(
          `C ${fmt(p1.x)} ${fmt(fy(p1.y))} ${fmt(p2.x)} ${fmt(fy(p2.y))} ${fmt(p3.x)} ${fmt(fy(p3.y))}`
        );
      } else {
        parts.push(`L ${fmt(p3.x)} ${fmt(fy(p3.y))}`);
      }
    }

    if (contour.closed) {
      parts.push('Z');
    }
  }
  return parts.join(' ');
}

/** Compute tight bounding box across all contours by sampling curves. */
export function computeContoursBBox(contours: Contour[]): BBox {
  let xMin = Infinity;
  let yMin = Infinity;
  let xMax = -Infinity;
  let yMax = -Infinity;

  const include = (x: number, y: number) => {
    if (x < xMin) xMin = x;
    if (y < yMin) yMin = y;
    if (x > xMax) xMax = x;
    if (y > yMax) yMax = y;
  };

  for (const contour of contours) {
    const pts = contour.points;
    if (pts.length === 0) continue;
    if (pts.length === 1) {
      include(pts[0].x, pts[0].y);
      continue;
    }
    const segCount = contour.closed ? pts.length : pts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const { isCurve, p0, p1, p2, p3 } = getSegmentCubics(a, b);
      include(p0.x, p0.y);
      include(p3.x, p3.y);
      if (isCurve) {
        const steps = 20;
        for (let s = 1; s < steps; s++) {
          const pt = evalCubicBezier(p0, p1, p2, p3, s / steps);
          include(pt.x, pt.y);
        }
      }
    }
  }

  if (!Number.isFinite(xMin)) {
    return { xMin: 0, yMin: 0, xMax: 0, yMax: 0, width: 0, height: 0 };
  }
  return {
    xMin: Math.round(xMin),
    yMin: Math.round(yMin),
    xMax: Math.round(xMax),
    yMax: Math.round(yMax),
    width: Math.round(xMax - xMin),
    height: Math.round(yMax - yMin),
  };
}

/** Compute signed polygon area of sampled contour in font coordinates (Y-up).
 * Negative = clockwise (outer contour in TrueType/PS conventions), Positive = counter-clockwise (counter/hole).
 */
export function computeContourSignedArea(contour: Contour): number {
  const pts = contour.points;
  if (pts.length < 2) return 0;
  const sampled: Vec2[] = [];
  const segCount = contour.closed ? pts.length : pts.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const { isCurve, p0, p1, p2, p3 } = getSegmentCubics(a, b);
    sampled.push(p0);
    if (isCurve) {
      for (let s = 1; s < 12; s++) {
        sampled.push(evalCubicBezier(p0, p1, p2, p3, s / 12));
      }
    }
  }
  let area = 0;
  for (let i = 0; i < sampled.length; i++) {
    const p1 = sampled[i];
    const p2 = sampled[(i + 1) % sampled.length];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  return area / 2;
}

/** Reverse contour winding direction cleanly while preserving curve shapes. */
export function reverseContour(contour: Contour): Contour {
  const reversed = [...contour.points].reverse().map((pt) => ({
    ...pt,
    handleIn: pt.handleOut ? { ...pt.handleOut } : null,
    handleOut: pt.handleIn ? { ...pt.handleIn } : null,
  }));
  return {
    ...contour,
    points: reversed,
  };
}

/** Find nearest point along any contour segment to a query point (in font coordinates). */
export function findNearestSegmentHit(
  contours: Contour[],
  target: Vec2,
  maxDistance: number
): {
  contourIndex: number;
  segmentIndex: number;
  t: number;
  point: Vec2;
  distance: number;
} | null {
  let best: {
    contourIndex: number;
    segmentIndex: number;
    t: number;
    point: Vec2;
    distance: number;
  } | null = null;

  for (let ci = 0; ci < contours.length; ci++) {
    const contour = contours[ci];
    const pts = contour.points;
    if (pts.length < 2) continue;
    const segCount = contour.closed ? pts.length : pts.length - 1;

    for (let si = 0; si < segCount; si++) {
      const a = pts[si];
      const b = pts[(si + 1) % pts.length];
      const { isCurve, p0, p1, p2, p3 } = getSegmentCubics(a, b);
      const samples = isCurve ? 32 : 16;

      for (let k = 1; k < samples; k++) {
        const t = k / samples;
        const pt = isCurve
          ? evalCubicBezier(p0, p1, p2, p3, t)
          : { x: p0.x + (p3.x - p0.x) * t, y: p0.y + (p3.y - p0.y) * t };
        const d = Math.hypot(pt.x - target.x, pt.y - target.y);
        if (d <= maxDistance && (!best || d < best.distance)) {
          best = { contourIndex: ci, segmentIndex: si, t, point: pt, distance: d };
        }
      }
    }
  }
  return best;
}

/** Split a contour segment at parameter t, inserting a new anchor point cleanly. */
export function insertPointOnContourSegment(
  contour: Contour,
  segmentIndex: number,
  t: number
): { contour: Contour; insertedPointId: string } {
  const pts: BezierPoint[] = contour.points.map((p) => ({
    ...p,
    handleIn: p.handleIn ? { ...p.handleIn } : null,
    handleOut: p.handleOut ? { ...p.handleOut } : null,
  }));
  const nextIndex = (segmentIndex + 1) % pts.length;
  const a = pts[segmentIndex];
  const b = pts[nextIndex];
  const { isCurve, p0, p1, p2, p3 } = getSegmentCubics(a, b);
  const newId = createId('pt');

  let newPt: BezierPoint;
  if (isCurve) {
    const { left, right, point } = splitCubicBezier(p0, p1, p2, p3, t);
    a.handleOut = { x: Math.round(left[1].x - a.x), y: Math.round(left[1].y - a.y) };
    b.handleIn = { x: Math.round(right[2].x - b.x), y: Math.round(right[2].y - b.y) };
    const px = Math.round(point.x);
    const py = Math.round(point.y);
    newPt = {
      id: newId,
      x: px,
      y: py,
      type: 'smooth',
      handleIn: { x: Math.round(left[2].x - px), y: Math.round(left[2].y - py) },
      handleOut: { x: Math.round(right[1].x - px), y: Math.round(right[1].y - py) },
    };
  } else {
    const px = Math.round(p0.x + (p3.x - p0.x) * t);
    const py = Math.round(p0.y + (p3.y - p0.y) * t);
    newPt = {
      id: newId,
      x: px,
      y: py,
      type: 'corner',
      handleIn: null,
      handleOut: null,
    };
  }

  pts.splice(segmentIndex + 1, 0, newPt);
  return {
    contour: { ...contour, points: pts },
    insertedPointId: newId,
  };
}

/** Parse standard SVG path `d` attribute into font-space Contours.
 * Supports M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, Z/z.
 * If `flipYHeight` is specified, converts SVG Y-down into Font Y-up (`fontY = flipYHeight - svgY`).
 */
