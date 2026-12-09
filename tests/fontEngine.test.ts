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
  assert.equal(getGlyphNameForUnicode(65), 'A');
  assert.equal(getGlyphNameForUnicode(32), 'space');
  assert.equal(getGlyphNameForUnicode(38), 'ampersand');
  assert.equal(formatUnicodeHex(65), 'U+0041');
  assert.equal(formatUnicodeHex(0x20ac), 'U+20AC');
});

test('Real OTF, TTF, and compressed WOFF compilation pass round-trip binary parsing', () => {
  const [aurelia] = createStarterProjects();
  const regular = aurelia.styles[0];

  // Compile OTF binary
  const otfBytes = compileStyleToBinary(aurelia, regular, 'otf');
  assert.ok(otfBytes.byteLength > 4000, 'OTF binary should contain full glyph outlines');

  // Verify via real opentype.parse
  const parsedOtf = opentype.parse(
    otfBytes.buffer.slice(otfBytes.byteOffset, otfBytes.byteOffset + otfBytes.byteLength)
  );
  const namesObj = parsedOtf.names as unknown as Record<string, Record<string, Record<string, string>>>;
  const parsedFamily =
    namesObj.windows?.fontFamily?.en ||
    namesObj.unicode?.fontFamily?.en ||
    parsedOtf.names.fontFamily?.en;
  assert.equal(parsedFamily, 'Aurelia Sans');
  assert.equal(parsedOtf.unitsPerEm, 1000);
  assert.equal(parsedOtf.ascender, 800);
  assert.equal(parsedOtf.descender, -200);
  assert.ok(parsedOtf.glyphs.length >= 70, 'Should include .notdef + A-Z, a-z, 0-9, punctuation');

  const glyphA = parsedOtf.charToGlyph('A');
  assert.equal(glyphA.unicode, 65);
  assert.equal(glyphA.advanceWidth, 680);
  assert.ok(glyphA.path.commands.length >= 6);

  // Compile compressed WOFF 1.0 binary with zlib
  const woffBytes = compileStyleToBinary(aurelia, regular, 'woff', (data) =>
    new Uint8Array(zlib.deflateSync(data))
  );
  const magic = String.fromCharCode(woffBytes[0], woffBytes[1], woffBytes[2], woffBytes[3]);
  assert.equal(magic, 'wOFF', 'WOFF header must begin with wOFF signature');
  assert.ok(woffBytes.byteLength < otfBytes.byteLength, 'Compressed WOFF should be smaller than SFNT');

  // Round-trip WOFF import back into a TypeFoundry FontProject
  const reimported = parseFontBinaryToProject(woffBytes, 'aurelia-sans.woff', (data) =>
    new Uint8Array(zlib.inflateSync(data))
  );
  assert.equal(reimported.name, 'Aurelia Sans');
  assert.equal(reimported.metrics.unitsPerEm, 1000);
  assert.ok(reimported.styles[0].glyphs['65']?.contours.length >= 2);
});

test('Font validator verifies clean projects and catches open contours and invalid metrics', () => {
  const [aurelia] = createStarterProjects();
  const cleanReport = validateFontProject(aurelia, aurelia.activeStyleId);
  assert.equal(cleanReport.valid, true);
  assert.equal(cleanReport.summary.errors, 0);
  assert.ok(cleanReport.compiledBytes > 4000);
  assert.ok(cleanReport.tableTags.includes('cmap'));
  assert.ok(cleanReport.tableTags.includes('head'));

  // Inject an open contour & invalid ascender to verify error detection
  const broken = structuredClone(aurelia);
  broken.metrics.ascender = -50;
  const openRect = createRectContour(100, 0, 120, 600);
  openRect.closed = false;
  broken.styles[0].glyphs['65'].contours.push(openRect);

  const badReport = validateFontProject(broken, broken.activeStyleId);
  assert.equal(badReport.valid, false);
  assert.ok(badReport.summary.errors >= 2);
  assert.ok(badReport.issues.some((i) => i.category === 'outlines' && i.severity === 'error'));
  assert.ok(badReport.issues.some((i) => i.category === 'metrics' && i.severity === 'error'));
});

test('Parametric contour transform applies weight, width, and slant cleanly', () => {
  const rect = createRectContour(100, 0, 100, 700);
  const transformed = transformContours([rect], {
    scaleX: 1.2,
    slantDeg: 10,
    weightOffset: 15,
    pivotY: 0,
  });
  const bboxOrig = computeContoursBBox([rect]);
  const bboxTrans = computeContoursBBox(transformed);
  assert.ok(bboxTrans.width > bboxOrig.width, 'Scaled/slanted/boldened stem should widen');
});
