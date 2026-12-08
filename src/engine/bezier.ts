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
export function svgPathToContours(
  d: string,
  options?: { flipYHeight?: number; scale?: number; offsetX?: number; offsetY?: number }
): Contour[] {
  const scale = options?.scale ?? 1;
  const offsetX = options?.offsetX ?? 0;
  const offsetY = options?.offsetY ?? 0;
  const flipY = options?.flipYHeight;

  const toFont = (x: number, y: number): Vec2 => ({
    x: Math.round(x * scale + offsetX),
    y: Math.round((flipY !== undefined ? flipY - y : y) * scale + offsetY),
  });

  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return [];

  const contours: Contour[] = [];
  let current: Contour | null = null;
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let lastCmd = '';
  let lastC2x = 0;
  let lastC2y = 0;
  let idx = 0;

  const nextNum = () => {
    const val = parseFloat(tokens[idx++] ?? '0');
    return Number.isFinite(val) ? val : 0;
  };
  const isNum = () => idx < tokens.length && !/^[a-zA-Z]$/.test(tokens[idx]);

  const ensureContour = () => {
    if (!current) {
      current = { id: createId('ctr'), closed: false, points: [] };
      contours.push(current);
    }
    return current;
  };

  while (idx < tokens.length) {
    let cmd = tokens[idx];
    if (/^[a-zA-Z]$/.test(cmd)) {
      idx++;
    } else {
      cmd = lastCmd === 'M' ? 'L' : lastCmd === 'm' ? 'l' : lastCmd;
    }

    switch (cmd) {
      case 'M':
      case 'm': {
        let first = true;
        while (isNum()) {
          const x = nextNum() + (cmd === 'm' ? cx : 0);
          const y = nextNum() + (cmd === 'm' ? cy : 0);
          cx = x;
          cy = y;
          const pt = toFont(cx, cy);
          if (first) {
            startX = cx;
            startY = cy;
            current = {
              id: createId('ctr'),
              closed: false,
              points: [{ id: createId('pt'), x: pt.x, y: pt.y, type: 'corner', handleIn: null, handleOut: null }],
            };
            contours.push(current);
            first = false;
          } else {
            ensureContour().points.push({
              id: createId('pt'),
              x: pt.x,
              y: pt.y,
              type: 'corner',
              handleIn: null,
              handleOut: null,
            });
          }
        }
        break;
      }
      case 'L':
      case 'l': {
        while (isNum()) {
          cx = nextNum() + (cmd === 'l' ? cx : 0);
          cy = nextNum() + (cmd === 'l' ? cy : 0);
          const pt = toFont(cx, cy);
          ensureContour().points.push({
            id: createId('pt'),
            x: pt.x,
            y: pt.y,
            type: 'corner',
            handleIn: null,
            handleOut: null,
          });
        }
        break;
      }
      case 'H':
      case 'h': {
        while (isNum()) {
          cx = nextNum() + (cmd === 'h' ? cx : 0);
          const pt = toFont(cx, cy);
          ensureContour().points.push({
            id: createId('pt'),
            x: pt.x,
            y: pt.y,
            type: 'corner',
            handleIn: null,
            handleOut: null,
          });
        }
        break;
      }
      case 'V':
      case 'v': {
        while (isNum()) {
          cy = nextNum() + (cmd === 'v' ? cy : 0);
          const pt = toFont(cx, cy);
          ensureContour().points.push({
            id: createId('pt'),
            x: pt.x,
            y: pt.y,
            type: 'corner',
            handleIn: null,
            handleOut: null,
          });
        }
        break;
      }
      case 'C':
      case 'c': {
        while (isNum()) {
          const baseX = cmd === 'c' ? cx : 0;
          const baseY = cmd === 'c' ? cy : 0;
          const x1 = nextNum() + baseX;
          const y1 = nextNum() + baseY;
          const x2 = nextNum() + baseX;
          const y2 = nextNum() + baseY;
          const x = nextNum() + baseX;
          const y = nextNum() + baseY;

          const ctr = ensureContour();
          const prev = ctr.points[ctr.points.length - 1];
          const cp1 = toFont(x1, y1);
          const cp2 = toFont(x2, y2);
          const end = toFont(x, y);
          if (prev) {
            prev.handleOut = { x: cp1.x - prev.x, y: cp1.y - prev.y };
          }
          ctr.points.push({
            id: createId('pt'),
            x: end.x,
            y: end.y,
            type: 'smooth',
            handleIn: { x: cp2.x - end.x, y: cp2.y - end.y },
            handleOut: null,
          });
          lastC2x = x2;
          lastC2y = y2;
          cx = x;
          cy = y;
        }
        break;
      }
      case 'S':
      case 's': {
        while (isNum()) {
          const baseX = cmd === 's' ? cx : 0;
          const baseY = cmd === 's' ? cy : 0;
          const x1 = ['C', 'c', 'S', 's'].includes(lastCmd) ? 2 * cx - lastC2x : cx;
          const y1 = ['C', 'c', 'S', 's'].includes(lastCmd) ? 2 * cy - lastC2y : cy;
          const x2 = nextNum() + baseX;
          const y2 = nextNum() + baseY;
          const x = nextNum() + baseX;
          const y = nextNum() + baseY;

          const ctr = ensureContour();
          const prev = ctr.points[ctr.points.length - 1];
          const cp1 = toFont(x1, y1);
          const cp2 = toFont(x2, y2);
          const end = toFont(x, y);
          if (prev) {
            prev.handleOut = { x: cp1.x - prev.x, y: cp1.y - prev.y };
          }
          ctr.points.push({
            id: createId('pt'),
            x: end.x,
            y: end.y,
            type: 'smooth',
            handleIn: { x: cp2.x - end.x, y: cp2.y - end.y },
            handleOut: null,
          });
          lastC2x = x2;
          lastC2y = y2;
          cx = x;
          cy = y;
        }
        break;
      }
      case 'Q':
      case 'q': {
        while (isNum()) {
          const baseX = cmd === 'q' ? cx : 0;
          const baseY = cmd === 'q' ? cy : 0;
          const qx = nextNum() + baseX;
          const qy = nextNum() + baseY;
          const x = nextNum() + baseX;
          const y = nextNum() + baseY;

          // Elevate quadratic Bézier (P0, Q, P2) to exact cubic Bézier
          const c1x = cx + (2 / 3) * (qx - cx);
          const c1y = cy + (2 / 3) * (qy - cy);
          const c2x = x + (2 / 3) * (qx - x);
          const c2y = y + (2 / 3) * (qy - y);

          const ctr = ensureContour();
          const prev = ctr.points[ctr.points.length - 1];
          const cp1 = toFont(c1x, c1y);
          const cp2 = toFont(c2x, c2y);
          const end = toFont(x, y);
          if (prev) {
            prev.handleOut = { x: cp1.x - prev.x, y: cp1.y - prev.y };
          }
          ctr.points.push({
            id: createId('pt'),
            x: end.x,
            y: end.y,
            type: 'smooth',
            handleIn: { x: cp2.x - end.x, y: cp2.y - end.y },
            handleOut: null,
          });
          lastC2x = qx;
          lastC2y = qy;
          cx = x;
          cy = y;
        }
        break;
      }
      case 'Z':
      case 'z': {
        if (current && current.points.length > 1) {
          current.closed = true;
          const firstPt = current.points[0];
          const lastPt = current.points[current.points.length - 1];
          if (Math.hypot(firstPt.x - lastPt.x, firstPt.y - lastPt.y) <= 1.5) {
            if (lastPt.handleIn) {
              firstPt.handleIn = { ...lastPt.handleIn };
            }
            current.points.pop();
          }
        }
        cx = startX;
        cy = startY;
        current = null;
        break;
      }
      default:
        break;
    }
    lastCmd = cmd;
  }

  return contours.filter((c) => c.points.length > 0);
}

/** Create a closed rectangular contour in font coordinates (clockwise outer). */
export function createRectContour(x: number, y: number, w: number, h: number, counter = false): Contour {
  const pts: Vec2[] = counter
    ? [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ]
    : [
        { x, y },
        { x, y: y + h },
        { x: x + w, y: y + h },
        { x: x + w, y },
      ];
  return {
    id: createId('ctr'),
    closed: true,
    points: pts.map((p) => ({
      id: createId('pt'),
      x: Math.round(p.x),
      y: Math.round(p.y),
      type: 'corner',
      handleIn: null,
      handleOut: null,
    })),
  };
}

/** Create a closed cubic-Bézier ellipse contour (clockwise outer, CCW if counter=true). */
export function createEllipseContour(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  counter = false
): Contour {
  const k = 0.5522847498;
  const kx = Math.round(rx * k);
  const ky = Math.round(ry * k);

  // Clockwise in Y-up coordinates: Top -> Right -> Bottom -> Left
  const cwPoints: BezierPoint[] = [
    {
      id: createId('pt'),
      x: Math.round(cx),
      y: Math.round(cy + ry),
      type: 'symmetric',
      handleIn: { x: -kx, y: 0 },
      handleOut: { x: kx, y: 0 },
    },
    {
      id: createId('pt'),
      x: Math.round(cx + rx),
      y: Math.round(cy),
      type: 'symmetric',
      handleIn: { x: 0, y: ky },
      handleOut: { x: 0, y: -ky },
    },
    {
      id: createId('pt'),
      x: Math.round(cx),
      y: Math.round(cy - ry),
      type: 'symmetric',
      handleIn: { x: kx, y: 0 },
      handleOut: { x: -kx, y: 0 },
    },
    {
      id: createId('pt'),
      x: Math.round(cx - rx),
      y: Math.round(cy),
      type: 'symmetric',
      handleIn: { x: 0, y: -ky },
      handleOut: { x: 0, y: ky },
    },
  ];

  const base: Contour = { id: createId('ctr'), closed: true, points: cwPoints };
  return counter ? reverseContour(base) : base;
}

/** Apply affine + parametric weight/width/slant transform to contours.
 * Used for deriving Bold/Italic styles and rendering the Variable Font Studio preview.
 */
export function transformContours(
  contours: Contour[],
  opts: {
    scaleX?: number;
    scaleY?: number;
    slantDeg?: number;
    weightOffset?: number; // positive expands outward, negative thins
    translateX?: number;
    translateY?: number;
    pivotY?: number;
  }
): Contour[] {
  const scaleX = opts.scaleX ?? 1;
  const scaleY = opts.scaleY ?? 1;
  const shear = Math.tan(((opts.slantDeg ?? 0) * Math.PI) / 180);
  const weightOffset = opts.weightOffset ?? 0;
  const tx = opts.translateX ?? 0;
  const ty = opts.translateY ?? 0;
  const pivotY = opts.pivotY ?? 0;

  return contours.map((contour) => {
    // Estimate signed area to know whether outward normal is left or right of tangent
    const area = computeContourSignedArea(contour);
    // In Y-up coords, CW has area < 0, outward normal points LEFT of edge direction (-dy, dx)
    const sign = area < 0 ? 1 : -1;
    const pts = contour.points;

    const transformedPoints: BezierPoint[] = pts.map((pt, i) => {
      let ox = 0;
      let oy = 0;
      if (Math.abs(weightOffset) > 0.1 && pts.length >= 2) {
        const prev = pts[(i - 1 + pts.length) % pts.length];
        const next = pts[(i + 1) % pts.length];
        const dx1 = pt.x - prev.x;
        const dy1 = pt.y - prev.y;
        const l1 = Math.hypot(dx1, dy1) || 1;
        const dx2 = next.x - pt.x;
        const dy2 = next.y - pt.y;
        const l2 = Math.hypot(dx2, dy2) || 1;

        const nx1 = (-dy1 / l1) * sign;
        const ny1 = (dx1 / l1) * sign;
        const nx2 = (-dy2 / l2) * sign;
        const ny2 = (dx2 / l2) * sign;
        let nx = nx1 + nx2;
        let ny = ny1 + ny2;
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl;
        ny /= nl;
        // Favor horizontal stem expansion (classic typographic boldening)
        ox = nx * weightOffset;
        oy = ny * weightOffset * 0.45;
      }

      const rawX = pt.x + ox;
      const rawY = pt.y + oy;
      const finalX = Math.round(rawX * scaleX + (rawY - pivotY) * shear + tx);
      const finalY = Math.round(rawY * scaleY + ty);

      const mapHandle = (h?: Vec2 | null): Vec2 | null => {
        if (!h) return null;
        return {
          x: Math.round(h.x * scaleX + h.y * shear),
          y: Math.round(h.y * scaleY),
        };
      };

      return {
        ...pt,
        x: finalX,
        y: finalY,
        handleIn: mapHandle(pt.handleIn),
        handleOut: mapHandle(pt.handleOut),
      };
    });

    return {
      ...contour,
      points: transformedPoints,
    };
  });
}
