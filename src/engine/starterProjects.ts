import type {
  Contour,
  FontProject,
  FontStyleVariant,
  GlyphData,
  KerningPair,
} from '../types/font.ts';
import {
  computeContoursBBox,
  createEllipseContour,
  createId,
  createRectContour,
  svgPathToContours,
  transformContours,
} from './bezier.ts';
import { getGlyphNameForUnicode } from './unicodeCatalog.ts';

/**
 * Helper to create a clean geometric glyph from raw font-space SVG path(s) (Y-up, baseline=0, capHeight=700, xHeight=500)
 * or direct Contour arrays.
 */
function makeGlyph(
  char: string,
  advanceWidth: number,
  source: string | Contour[]
): GlyphData {
  const unicode = char.codePointAt(0)!;
  const contours = typeof source === 'string' ? svgPathToContours(source) : source;
  const bbox = computeContoursBBox(contours);
  const lsb = contours.length > 0 ? bbox.xMin : 0;
  const rsb = contours.length > 0 ? Math.max(0, advanceWidth - bbox.xMax) : 0;

  return {
    unicode,
    char,
    name: getGlyphNameForUnicode(unicode),
    advanceWidth,
    leftSideBearing: lsb,
    rightSideBearing: rsb,
    contours,
    updatedAt: '2026-11-15T10:00:00.000Z',
  };
}

/** Build a clean, geometrically consistent humanist-sans alphabet (A-Z, a-z, 0-9, punctuation).
 * Coordinate system: UPM=1000, Ascender=800, CapHeight=700, xHeight=500, Baseline=0, Descender=-200.
 * Outer contours are Clockwise; inner counters are Counter-Clockwise.
 */
function buildSansGlyphSet(serif = false): Record<string, GlyphData> {
  const s = serif ? 84 : 88; // vertical stem thickness
  const h = serif ? 46 : 74; // horizontal bar thickness (higher contrast for serif!)
  const cap = 700;
  const xh = 500;
  const asc = 740;
  const desc = -190;

  // Optional subtle horizontal serif slab helper (CW rect)
  const serifBar = (x: number, y: number, w: number, thickness = 30) =>
    serif ? [createRectContour(x, y, w, thickness)] : [];

  const glyphs: GlyphData[] = [
    // Space
    makeGlyph(' ', 280, []),

    // A
    makeGlyph('A', 680, [
      ...svgPathToContours(
        `M 45 0 L 285 ${cap} L 395 ${cap} L 635 0 L 538 0 L 478 182 L 202 182 L 142 0 Z ` +
          `M 228 260 L 452 260 L 340 598 Z`
      ),
      ...serifBar(15, 0, 165, 28),
      ...serifBar(500, 0, 165, 28),
    ]),

    // B
    makeGlyph('B', 640, [
      ...svgPathToContours(
        `M 80 0 L 80 ${cap} L 365 ${cap} C 495 ${cap} 568 632 568 525 C 568 446 520 390 448 368 ` +
          `C 535 348 592 284 592 190 C 592 68 504 0 365 0 Z ` +
          `M 168 398 L 350 398 C 435 398 480 442 480 515 C 480 584 434 624 350 624 L 168 624 Z ` +
          `M 168 76 L 360 76 C 452 76 502 122 502 198 C 502 276 452 324 360 324 L 168 324 Z`
      ),
      ...serifBar(40, 0, 140, 28),
      ...serifBar(40, cap - 28, 140, 28),
    ]),

    // C
    makeGlyph('C', 670,
      `M 378 712 C 498 712 582 652 620 554 L 534 516 C 505 588 452 630 376 630 ` +
        `C 242 630 164 522 164 350 C 164 178 242 70 376 70 C 458 70 514 114 542 192 ` +
        `L 626 154 C 586 50 498 -12 374 -12 C 184 -12 72 132 72 350 C 72 568 186 712 378 712 Z`
    ),

    // D
    makeGlyph('D', 690, [
      ...svgPathToContours(
        `M 80 0 L 80 ${cap} L 320 ${cap} C 520 ${cap} 628 564 628 350 C 628 136 520 0 320 0 Z ` +
          `M 168 78 L 312 78 C 460 78 536 184 536 350 C 536 516 460 622 312 622 L 168 622 Z`
      ),
      ...serifBar(40, 0, 140, 28),
      ...serifBar(40, cap - 28, 140, 28),
    ]),

    // E
    makeGlyph('E', 580, [
      createRectContour(80, 0, s, cap),
      createRectContour(80, cap - h, 445, h),
      createRectContour(80, 326, 395, h),
      createRectContour(80, 0, 455, h),
      ...serifBar(40, 0, 140, 28),
      ...serifBar(40, cap - 28, 140, 28),
    ]),

    // F
    makeGlyph('F', 550, [
      createRectContour(80, 0, s, cap),
      createRectContour(80, cap - h, 425, h),
      createRectContour(80, 326, 365, h),
      ...serifBar(40, 0, 170, 28),
      ...serifBar(40, cap - 28, 140, 28),
    ]),

    // G
    makeGlyph('G', 710,
      `M 382 712 C 504 712 590 650 626 556 L 540 520 C 512 588 458 630 380 630 ` +
        `C 242 630 164 522 164 350 C 164 176 244 70 384 70 C 482 70 546 128 552 246 ` +
        `L 378 246 L 378 324 L 638 324 L 638 0 L 566 0 L 554 88 C 512 24 446 -12 368 -12 ` +
        `C 184 -12 72 132 72 350 C 72 568 188 712 382 712 Z`
    ),

    // H
    makeGlyph('H', 690, [
      createRectContour(80, 0, s, cap),
      createRectContour(610 - s, 0, s, cap),
      createRectContour(80, 326, 530, h),
      ...serifBar(40, 0, 170, 28),
      ...serifBar(40, cap - 28, 170, 28),
      ...serifBar(480, 0, 170, 28),
      ...serifBar(480, cap - 28, 170, 28),
    ]),

    // I
    makeGlyph('I', serif ? 340 : 280, [
      createRectContour(serif ? 128 : 96, 0, s, cap),
      ...serifBar(54, 0, 232, 30),
      ...serifBar(54, cap - 30, 232, 30),
    ]),

    // J
    makeGlyph('J', 490, [
      ...svgPathToContours(
        `M 326 ${cap} L 414 ${cap} L 414 218 C 414 68 332 -12 204 -12 C 110 -12 46 34 26 108 ` +
          `L 106 138 C 122 92 156 68 206 68 C 284 68 326 122 326 222 Z`
      ),
      ...serifBar(268, cap - 28, 186, 28),
    ]),

    // K
    makeGlyph('K', 640, [
      createRectContour(80, 0, s, cap),
      ...svgPathToContours(
        `M 168 336 L 478 ${cap} L 586 ${cap} L 288 370 L 604 0 L 490 0 L 222 310 L 168 250 Z`
      ),
      ...serifBar(40, 0, 170, 28),
      ...serifBar(40, cap - 28, 170, 28),
    ]),

    // L
    makeGlyph('L', 550, [
      createRectContour(80, 0, s, cap),
      createRectContour(80, 0, 425, h),
      ...serifBar(40, 0, 140, 28),
      ...serifBar(40, cap - 28, 170, 28),
    ]),

    // M
    makeGlyph('M', 820, [
      ...svgPathToContours(
        `M 80 0 L 80 ${cap} L 200 ${cap} L 410 218 L 620 ${cap} L 740 ${cap} L 740 0 L 652 0 ` +
          `L 652 536 L 448 82 L 372 82 L 168 536 L 168 0 Z`
      ),
      ...serifBar(40, 0, 168, 28),
      ...serifBar(612, 0, 168, 28),
    ]),

    // N
    makeGlyph('N', 700, [
      ...svgPathToContours(
        `M 80 0 L 80 ${cap} L 182 ${cap} L 532 162 L 532 ${cap} L 620 ${cap} L 620 0 L 520 0 ` +
          `L 168 540 L 168 0 Z`
      ),
      ...serifBar(40, 0, 168, 28),
      ...serifBar(492, cap - 28, 168, 28),
    ]),

    // O
    makeGlyph('O', 740, [
      createEllipseContour(370, 350, 306, 362, false),
      createEllipseContour(370, 350, 306 - s - (serif ? 12 : 4), 362 - h - 8, true),
    ]),

    // P
    makeGlyph('P', 620, [
      ...svgPathToContours(
        `M 80 0 L 80 ${cap} L 352 ${cap} C 492 ${cap} 574 620 574 494 C 574 368 492 288 352 288 ` +
          `L 168 288 L 168 0 Z ` +
          `M 168 366 L 344 366 C 436 366 484 416 484 494 C 484 572 436 622 344 622 L 168 622 Z`
      ),
      ...serifBar(40, 0, 170, 28),
      ...serifBar(40, cap - 28, 140, 28),
    ]),

    // Q
    makeGlyph('Q', 740, [
      createEllipseContour(370, 350, 306, 362, false),
      createEllipseContour(370, 350, 306 - s - (serif ? 12 : 4), 362 - h - 8, true),
      ...svgPathToContours(`M 438 118 L 516 118 L 692 -72 L 606 -72 Z`),
    ]),

    // R
    makeGlyph('R', 650, [
      ...svgPathToContours(
        `M 80 0 L 80 ${cap} L 356 ${cap} C 494 ${cap} 574 622 574 500 C 574 402 522 332 430 306 ` +
          `L 596 0 L 494 0 L 342 292 L 168 292 L 168 0 Z ` +
          `M 168 368 L 348 368 C 438 368 484 418 484 498 C 484 576 438 622 348 622 L 168 622 Z`
      ),
      ...serifBar(40, 0, 170, 28),
      ...serifBar(40, cap - 28, 140, 28),
    ]),

    // S
    makeGlyph('S', 600,
      `M 306 712 C 438 712 528 650 546 544 L 460 526 C 446 594 392 632 304 632 ` +
        `C 214 632 162 590 162 526 C 162 464 210 434 328 408 C 472 376 562 322 562 198 ` +
        `C 562 66 462 -12 308 -12 C 164 -12 68 58 48 176 L 136 196 C 152 114 216 68 310 68 ` +
        `C 412 68 472 114 472 190 C 472 260 420 294 298 320 C 156 350 74 402 74 518 ` +
        `C 74 638 170 712 306 712 Z`
    ),

    // T
    makeGlyph('T', 600, [
      createRectContour(300 - s / 2, 0, s, cap),
      createRectContour(36, cap - h, 528, h),
      ...serifBar(212, 0, 176, 28),
      ...(serif
        ? [createRectContour(36, cap - 95, 28, 95), createRectContour(536, cap - 95, 28, 95)]
        : []),
    ]),

    // U
    makeGlyph('U', 700, [
      ...svgPathToContours(
        `M 82 ${cap} L 170 ${cap} L 170 256 C 170 132 238 70 350 70 C 462 70 530 132 530 256 ` +
          `L 530 ${cap} L 618 ${cap} L 618 252 C 618 82 510 -12 350 -12 C 190 -12 82 82 82 252 Z`
      ),
      ...serifBar(44, cap - 28, 168, 28),
      ...serifBar(488, cap - 28, 168, 28),
    ]),

    // V
    makeGlyph('V', 660, [
      ...svgPathToContours(`M 42 ${cap} L 140 ${cap} L 330 120 L 520 ${cap} L 618 ${cap} L 382 0 L 278 0 Z`),
