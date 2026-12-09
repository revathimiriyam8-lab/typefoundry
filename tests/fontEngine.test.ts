import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import opentype from 'opentype.js';
import {
  computeContourSignedArea,
  computeContoursBBox,
  contoursToSvgPath,
  createEllipseContour,
  createRectContour,
  evalCubicBezier,
  insertPointOnContourSegment,
  reverseContour,
  splitCubicBezier,
  svgPathToContours,
  transformContours,
} from '../src/engine/bezier.ts';
import {
  compileStyleToBinary,
  parseFontBinaryToProject,
  validateFontProject,
} from '../src/engine/fontCompiler.ts';
import { createStarterProjects } from '../src/engine/starterProjects.ts';
import { formatUnicodeHex, getGlyphNameForUnicode } from '../src/engine/unicodeCatalog.ts';

test('Cubic Bézier evaluation and de Casteljau subdivision preserve exact geometry', () => {
  const p0 = { x: 0, y: 0 };
  const p1 = { x: 100, y: 300 };
  const p2 = { x: 400, y: 300 };
  const p3 = { x: 500, y: 0 };

  const mid = evalCubicBezier(p0, p1, p2, p3, 0.5);
  assert.equal(Math.round(mid.x), 250);
  assert.equal(Math.round(mid.y), 225);

  const { left, right, point } = splitCubicBezier(p0, p1, p2, p3, 0.4);
  const direct = evalCubicBezier(p0, p1, p2, p3, 0.4);
  assert.ok(Math.abs(point.x - direct.x) < 1e-6);
  assert.ok(Math.abs(point.y - direct.y) < 1e-6);

  // Midpoint of left sub-curve (u=0.5) must match original curve at t=0.2
  const leftMid = evalCubicBezier(left[0], left[1], left[2], left[3], 0.5);
  const origQuarter = evalCubicBezier(p0, p1, p2, p3, 0.2);
  assert.ok(Math.abs(leftMid.x - origQuarter.x) < 1e-6);
  assert.ok(Math.abs(leftMid.y - origQuarter.y) < 1e-6);

  // Midpoint of right sub-curve (u=0.5) must match original curve at t=0.7
  const rightMid = evalCubicBezier(right[0], right[1], right[2], right[3], 0.5);
  const origRight = evalCubicBezier(p0, p1, p2, p3, 0.7);
  assert.ok(Math.abs(rightMid.x - origRight.x) < 1e-6);
  assert.ok(Math.abs(rightMid.y - origRight.y) < 1e-6);
});

test('Contour winding, bbox, reversal, and curve node insertion work accurately', () => {
  const outer = createEllipseContour(300, 350, 220, 300, false);
  const inner = createEllipseContour(300, 350, 130, 210, true);

  assert.ok(computeContourSignedArea(outer) < 0, 'Outer contour should be CW (negative signed area)');
  assert.ok(computeContourSignedArea(inner) > 0, 'Counter contour should be CCW (positive signed area)');

  const flipped = reverseContour(outer);
  assert.ok(computeContourSignedArea(flipped) > 0, 'Reversed outer contour should flip winding');

  const bbox = computeContoursBBox([outer]);
  assert.ok(Math.abs(bbox.width - 440) <= 4);
  assert.ok(Math.abs(bbox.height - 600) <= 4);

  const { contour: subdivided, insertedPointId } = insertPointOnContourSegment(outer, 0, 0.5);
  assert.equal(subdivided.points.length, outer.points.length + 1);
  assert.ok(subdivided.points.some((p) => p.id === insertedPointId));
});

test('SVG path parsing elevates quadratic curves and round-trips cleanly', () => {
  const quadPath = 'M 100 0 Q 250 500 400 0 Z';
  const contours = svgPathToContours(quadPath);
  assert.equal(contours.length, 1);
  assert.equal(contours[0].closed, true);
  assert.equal(contours[0].points.length, 2);

  const dOut = contoursToSvgPath(contours);
  assert.ok(dOut.includes('M 100 0'));
  assert.ok(dOut.includes('C '));
  assert.ok(dOut.endsWith('Z'));
});

test('Unicode naming and hex formatting follow OpenType conventions', () => {
