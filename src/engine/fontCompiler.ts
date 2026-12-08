import opentype from 'opentype.js';
import type {
  BezierPoint,
  Contour,
  FontProject,
  FontStyleVariant,
  GlyphData,
  KerningPair,
  ValidationIssue,
  ValidationReport,
} from '../types/font.ts';
import {
  computeContourSignedArea,
  computeContoursBBox,
  createId,
  getSegmentCubics,
} from './bezier.ts';

/** Convert TypeFoundry Contours into an opentype.js Path (font coordinates, Y-up). */
export function contoursToOpentypePath(contours: Contour[]): opentype.Path {
  const path = new opentype.Path();
  for (const contour of contours) {
    const pts = contour.points;
    if (pts.length === 0) continue;
    path.moveTo(Math.round(pts[0].x), Math.round(pts[0].y));
    const segCount = contour.closed ? pts.length : pts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const { isCurve, p1, p2, p3 } = getSegmentCubics(a, b);
      if (isCurve) {
        path.curveTo(
          Math.round(p1.x),
          Math.round(p1.y),
          Math.round(p2.x),
          Math.round(p2.y),
          Math.round(p3.x),
          Math.round(p3.y)
        );
      } else {
        path.lineTo(Math.round(p3.x), Math.round(p3.y));
      }
    }
    if (contour.closed) {
      path.closePath();
    }
  }
  return path;
}

/** Convert an opentype.js Path into editable TypeFoundry Contours. */
export function opentypePathToContours(otPath: opentype.Path): Contour[] {
  const contours: Contour[] = [];
  let current: Contour | null = null;
  let cx = 0;
  let cy = 0;

  for (const cmd of otPath.commands) {
    if (cmd.type === 'M') {
      current = {
        id: createId('ctr'),
        closed: false,
        points: [
          {
            id: createId('pt'),
            x: Math.round(cmd.x),
            y: Math.round(cmd.y),
            type: 'corner',
            handleIn: null,
            handleOut: null,
          },
        ],
      };
      contours.push(current);
      cx = cmd.x;
      cy = cmd.y;
    } else if (cmd.type === 'L' && current) {
      current.points.push({
        id: createId('pt'),
        x: Math.round(cmd.x),
        y: Math.round(cmd.y),
        type: 'corner',
        handleIn: null,
        handleOut: null,
      });
      cx = cmd.x;
      cy = cmd.y;
    } else if (cmd.type === 'C' && current) {
      const prev = current.points[current.points.length - 1];
      if (prev) {
        prev.handleOut = {
          x: Math.round(cmd.x1 - prev.x),
          y: Math.round(cmd.y1 - prev.y),
        };
      }
      const ex = Math.round(cmd.x);
      const ey = Math.round(cmd.y);
      current.points.push({
        id: createId('pt'),
        x: ex,
        y: ey,
        type: 'smooth',
        handleIn: {
          x: Math.round(cmd.x2 - ex),
          y: Math.round(cmd.y2 - ey),
        },
        handleOut: null,
      });
      cx = cmd.x;
      cy = cmd.y;
    } else if (cmd.type === 'Q' && current) {
      // Elevate TrueType quadratic curve to exact cubic Bézier
      const c1x = cx + (2 / 3) * (cmd.x1 - cx);
      const c1y = cy + (2 / 3) * (cmd.y1 - cy);
      const c2x = cmd.x + (2 / 3) * (cmd.x1 - cmd.x);
      const c2y = cmd.y + (2 / 3) * (cmd.y1 - cmd.y);

      const prev = current.points[current.points.length - 1];
      if (prev) {
        prev.handleOut = {
          x: Math.round(c1x - prev.x),
          y: Math.round(c1y - prev.y),
        };
      }
      const ex = Math.round(cmd.x);
      const ey = Math.round(cmd.y);
      current.points.push({
        id: createId('pt'),
        x: ex,
        y: ey,
        type: 'smooth',
        handleIn: {
          x: Math.round(c2x - ex),
          y: Math.round(c2y - ey),
        },
        handleOut: null,
      });
      cx = cmd.x;
      cy = cmd.y;
    } else if (cmd.type === 'Z' && current) {
      current.closed = true;
      if (current.points.length > 1) {
        const first: BezierPoint = current.points[0];
        const last: BezierPoint = current.points[current.points.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) <= 1.5) {
          if (last.handleIn) {
            first.handleIn = { ...last.handleIn };
          }
          current.points.pop();
        }
      }
      current = null;
    }
  }

  return contours.filter((c) => c.points.length > 0);
}

/** Build a genuine binary opentype.Font object from a TypeFoundry project & style. */
