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
      ...serifBar(16, cap - 28, 160, 28),
      ...serifBar(484, cap - 28, 160, 28),
    ]),

    // W
    makeGlyph('W', 900,
      `M 42 ${cap} L 136 ${cap} L 254 148 L 404 ${cap} L 496 ${cap} L 646 148 L 764 ${cap} L 858 ${cap} ` +
        `L 694 0 L 598 0 L 450 536 L 302 0 L 206 0 Z`
    ),

    // X
    makeGlyph('X', 650, [
      ...svgPathToContours(
        `M 58 ${cap} L 166 ${cap} L 328 430 L 490 ${cap} L 594 ${cap} L 384 360 L 604 0 ` +
          `L 494 0 L 324 286 L 154 0 L 46 0 L 266 360 Z`
      ),
    ]),

    // Y
    makeGlyph('Y', 630, [
      ...svgPathToContours(
        `M 42 ${cap} L 146 ${cap} L 315 376 L 484 ${cap} L 588 ${cap} L 360 296 L 360 0 L 270 0 L 270 296 Z`
      ),
      ...serifBar(225, 0, 180, 28),
    ]),

    // Z
    makeGlyph('Z', 600,
      `M 64 ${cap} L 542 ${cap} L 542 624 L 182 78 L 546 78 L 546 0 L 56 0 L 56 76 L 418 622 L 64 622 Z`
    ),

    // --- LOWERCASE a-z ---

    // a
    makeGlyph('a', 550,
      `M 278 512 C 402 512 478 446 478 326 L 478 0 L 398 0 L 398 72 C 364 20 302 -12 224 -12 ` +
        `C 118 -12 52 52 52 146 C 52 246 128 296 270 304 L 394 312 L 394 334 C 394 406 348 444 272 444 ` +
        `C 202 444 156 410 144 352 L 66 366 C 84 460 162 512 278 512 Z ` +
        `M 394 248 L 284 240 C 186 234 138 202 138 148 C 138 92 180 56 244 56 C 334 56 394 116 394 206 Z`
    ),

    // b
    makeGlyph('b', 590, [
      ...svgPathToContours(
        `M 78 0 L 78 ${asc} L 160 ${asc} L 160 434 C 198 486 254 512 324 512 C 454 512 536 406 536 250 ` +
          `C 536 94 454 -12 324 -12 C 254 -12 198 16 160 70 L 160 0 Z ` +
          `M 304 62 C 398 62 450 138 450 250 C 450 362 398 438 304 438 C 212 438 158 362 158 250 ` +
          `C 158 138 212 62 304 62 Z`
      ),
    ]),

    // c
    makeGlyph('c', 530,
      `M 300 512 C 402 512 472 460 498 372 L 420 344 C 402 406 358 438 298 438 ` +
        `C 202 438 144 362 144 250 C 144 138 202 62 298 62 C 362 62 406 96 426 160 ` +
        `L 504 132 C 474 40 402 -12 298 -12 C 152 -12 58 94 58 250 C 58 406 154 512 300 512 Z`
    ),

    // d
    makeGlyph('d', 590,
      `M 512 0 L 512 ${asc} L 430 ${asc} L 430 434 C 392 486 336 512 266 512 C 136 512 54 406 54 250 ` +
        `C 54 94 136 -12 266 -12 C 336 -12 392 16 430 70 L 430 0 Z ` +
        `M 286 62 C 378 62 432 138 432 250 C 432 362 378 438 286 438 C 192 438 140 362 140 250 ` +
        `C 140 138 192 62 286 62 Z`
    ),

    // e
    makeGlyph('e', 560,
      `M 288 512 C 424 512 508 410 508 260 L 508 228 L 142 228 C 150 124 206 60 296 60 ` +
        `C 362 60 406 90 430 144 L 504 114 C 468 34 396 -12 294 -12 C 150 -12 58 94 58 250 ` +
        `C 58 408 152 512 288 512 Z ` +
        `M 144 294 L 424 294 C 418 386 368 442 288 442 C 206 442 154 386 144 294 Z`
    ),

    // f
    makeGlyph('f', 360, [
      ...svgPathToContours(
        `M 132 0 L 132 432 L 48 432 L 48 500 L 132 500 L 132 574 C 132 686 196 746 300 746 ` +
          `C 326 746 346 742 360 736 L 360 664 C 346 668 330 672 312 672 C 246 672 214 636 214 568 ` +
          `L 214 500 L 336 500 L 336 432 L 214 432 L 214 0 Z`
      ),
      ...serifBar(80, 0, 186, 26),
    ]),

    // g
    makeGlyph('g', 590,
      `M 512 ${xh} L 430 ${xh} L 430 432 C 392 486 336 512 266 512 C 136 512 54 406 54 252 ` +
        `C 54 98 136 -6 266 -6 C 336 -6 392 22 430 74 L 430 -18 C 430 -106 376 -148 286 -148 ` +
        `C 214 -148 168 -120 150 -74 L 74 -98 C 102 -176 180 -216 286 -216 C 426 -216 512 -144 512 -12 Z ` +
        `M 286 66 C 378 66 432 142 432 252 C 432 362 378 438 286 438 C 192 438 140 362 140 252 ` +
        `C 140 142 192 66 286 66 Z`
    ),

    // h
    makeGlyph('h', 580, [
      ...svgPathToContours(
        `M 78 0 L 78 ${asc} L 160 ${asc} L 160 426 C 194 484 252 512 324 512 ` +
          `C 438 512 504 436 504 316 L 504 0 L 422 0 L 422 304 C 422 390 378 438 302 438 ` +
          `C 216 438 160 380 160 288 L 160 0 Z`
      ),
      ...serifBar(44, 0, 150, 26),
      ...serifBar(388, 0, 150, 26),
    ]),

    // i
    makeGlyph('i', 250, [
      createRectContour(84, 0, 82, xh),
      createEllipseContour(125, 640, 50, 50, false),
      ...serifBar(46, 0, 158, 26),
    ]),

    // j
    makeGlyph('j', 260, [
      ...svgPathToContours(
        `M 96 ${xh} L 178 ${xh} L 178 -48 C 178 -154 124 -212 24 -212 C 4 -212 -14 -208 -28 -202 ` +
          `L -14 -130 C -2 -134 10 -138 24 -138 C 72 -138 96 -108 96 -46 Z`
      ),
      createEllipseContour(137, 640, 50, 50, false),
    ]),

    // k
    makeGlyph('k', 540, [
      createRectContour(78, 0, 82, asc),
      ...svgPathToContours(
        `M 160 232 L 396 ${xh} L 498 ${xh} L 280 282 L 512 0 L 408 0 L 218 228 L 160 174 Z`
      ),
      ...serifBar(44, 0, 150, 26),
    ]),

    // l
    makeGlyph('l', 250, [
      createRectContour(84, 0, 82, asc),
      ...serifBar(46, 0, 158, 26),
      ...serifBar(46, asc - 26, 120, 26),
    ]),

    // m
    makeGlyph('m', 860,
      `M 78 0 L 78 ${xh} L 156 ${xh} L 156 428 C 188 484 242 512 308 512 C 378 512 428 480 452 422 ` +
        `C 488 482 544 512 612 512 C 720 512 784 438 784 318 L 784 0 L 702 0 L 702 306 ` +
        `C 702 390 662 438 592 438 C 516 438 470 384 470 296 L 470 0 L 388 0 L 388 306 ` +
        `C 388 390 348 438 282 438 C 206 438 160 384 160 296 L 160 0 Z`
    ),

    // n
    makeGlyph('n', 580, [
      ...svgPathToContours(
        `M 78 0 L 78 ${xh} L 156 ${xh} L 156 426 C 192 484 250 512 322 512 ` +
          `C 438 512 504 436 504 316 L 504 0 L 422 0 L 422 304 C 422 390 378 438 302 438 ` +
          `C 216 438 160 380 160 288 L 160 0 Z`
      ),
      ...serifBar(44, 0, 150, 26),
      ...serifBar(388, 0, 150, 26),
    ]),

    // o
    makeGlyph('o', 580, [
      createEllipseContour(290, 250, 232, 262, false),
      createEllipseContour(290, 250, 146, 188, true),
    ]),

    // p
    makeGlyph('p', 590,
      `M 78 ${desc} L 78 ${xh} L 160 ${xh} L 160 434 C 198 486 254 512 324 512 C 454 512 536 406 536 250 ` +
        `C 536 94 454 -12 324 -12 C 254 -12 198 16 160 70 L 160 ${desc} Z ` +
        `M 304 62 C 398 62 450 138 450 250 C 450 362 398 438 304 438 C 212 438 158 362 158 250 ` +
        `C 158 138 212 62 304 62 Z`
    ),

    // q
    makeGlyph('q', 590,
      `M 512 ${desc} L 512 ${xh} L 430 ${xh} L 430 434 C 392 486 336 512 266 512 C 136 512 54 406 54 250 ` +
        `C 54 94 136 -12 266 -12 C 336 -12 392 16 430 70 L 430 ${desc} Z ` +
        `M 286 62 C 378 62 432 138 432 250 C 432 362 378 438 286 438 C 192 438 140 362 140 250 ` +
        `C 140 138 192 62 286 62 Z`
    ),

    // r
    makeGlyph('r', 390, [
      ...svgPathToContours(
        `M 78 0 L 78 ${xh} L 156 ${xh} L 156 416 C 186 478 242 510 314 510 C 332 510 348 508 362 504 ` +
          `L 362 422 C 344 426 326 428 304 428 C 218 428 160 370 160 264 L 160 0 Z`
      ),
      ...serifBar(44, 0, 166, 26),
    ]),

    // s
    makeGlyph('s', 490,
      `M 250 512 C 358 512 432 460 448 378 L 372 362 C 360 414 316 444 248 444 ` +
        `C 182 444 142 414 142 366 C 142 320 180 298 268 278 C 386 250 458 208 458 118 ` +
        `C 458 34 382 -12 256 -12 C 138 -12 64 38 46 126 L 124 142 C 138 86 184 56 258 56 ` +
        `C 332 56 376 84 376 130 C 376 178 334 198 244 218 C 132 244 64 284 64 370 ` +
        `C 64 454 140 512 250 512 Z`
    ),

    // t
    makeGlyph('t', 380,
      `M 118 632 L 200 632 L 200 ${xh} L 336 ${xh} L 336 432 L 200 432 L 200 144 ` +
        `C 200 84 228 60 282 60 C 304 60 322 64 338 70 L 338 -2 C 316 -10 290 -12 262 -12 ` +
        `C 162 -12 118 38 118 142 L 118 432 L 38 432 L 38 ${xh} L 118 ${xh} Z`
    ),

    // u
    makeGlyph('u', 580,
      `M 78 ${xh} L 160 ${xh} L 160 198 C 160 112 204 64 278 64 C 364 64 420 122 420 214 ` +
        `L 420 ${xh} L 502 ${xh} L 502 0 L 424 0 L 424 76 C 388 18 330 -12 258 -12 ` +
        `C 144 -12 78 64 78 184 Z`
    ),

    // v
    makeGlyph('v', 530,
      `M 36 ${xh} L 126 ${xh} L 265 104 L 404 ${xh} L 494 ${xh} L 308 0 L 222 0 Z`
    ),

    // w
    makeGlyph('w', 760,
      `M 36 ${xh} L 122 ${xh} L 220 112 L 340 ${xh} L 420 ${xh} L 540 112 L 638 ${xh} L 724 ${xh} ` +
        `L 584 0 L 498 0 L 380 390 L 262 0 L 176 0 Z`
    ),

    // x
    makeGlyph('x', 520,
      `M 44 ${xh} L 142 ${xh} L 262 316 L 382 ${xh} L 478 ${xh} L 314 256 L 486 0 ` +
        `L 388 0 L 260 196 L 132 0 L 36 0 L 208 256 Z`
    ),

    // y
    makeGlyph('y', 530,
      `M 38 ${xh} L 128 ${xh} L 268 112 L 404 ${xh} L 492 ${xh} L 284 -74 C 242 -176 184 -216 96 -216 ` +
        `C 72 -216 52 -212 36 -206 L 52 -134 C 66 -138 78 -142 94 -142 C 148 -142 180 -114 206 -46 L 224 0 Z`
    ),

    // z
    makeGlyph('z', 490,
      `M 54 ${xh} L 444 ${xh} L 444 432 L 154 70 L 448 70 L 448 0 L 48 0 L 48 68 L 338 430 L 54 430 Z`
    ),

    // --- NUMERALS 0-9 ---

    // 0
    makeGlyph('0', 610, [
      createEllipseContour(305, 350, 246, 362, false),
      createEllipseContour(305, 350, 158, 280, true),
    ]),

    // 1
    makeGlyph('1', 460, [
      ...svgPathToContours(
        `M 206 0 L 206 592 L 94 522 L 94 606 L 226 ${cap} L 294 ${cap} L 294 0 Z`
      ),
      ...serifBar(110, 0, 276, 30),
    ]),

    // 2
    makeGlyph('2', 570,
      `M 62 0 L 62 66 L 314 316 C 394 394 428 446 428 510 C 428 584 374 634 288 634 ` +
        `C 202 634 152 586 140 502 L 58 518 C 76 640 162 712 292 712 C 426 712 514 632 514 516 ` +
        `C 514 426 472 360 368 260 L 182 78 L 520 78 L 520 0 Z`
    ),

    // 3
    makeGlyph('3', 570,
      `M 284 712 C 414 712 498 638 498 526 C 498 444 452 388 380 366 ` +
        `C 464 344 518 282 518 190 C 518 68 422 -12 284 -12 C 154 -12 68 58 52 170 ` +
        `L 136 188 C 148 110 202 66 284 66 C 374 66 430 116 430 194 C 430 278 374 326 276 326 ` +
        `L 216 326 L 216 398 L 274 398 C 360 398 412 444 412 518 C 412 588 362 634 282 634 ` +
        `C 204 634 154 590 144 522 L 62 538 C 78 644 162 712 284 712 Z`
    ),

    // 4
    makeGlyph('4', 600,
      `M 366 0 L 366 164 L 44 164 L 44 236 L 352 ${cap} L 450 ${cap} L 450 240 L 552 240 L 552 164 ` +
        `L 450 164 L 450 0 Z ` +
        `M 134 240 L 366 240 L 366 576 Z`
    ),

    // 5
    makeGlyph('5', 570,
      `M 290 468 C 424 468 518 378 518 232 C 518 82 420 -12 278 -12 C 154 -12 70 54 52 166 ` +
        `L 136 184 C 150 108 202 66 278 66 C 370 66 430 130 430 232 C 430 332 370 392 278 392 ` +
        `C 214 392 166 364 140 318 L 66 334 L 106 ${cap} L 484 ${cap} L 484 622 L 176 622 L 152 426 ` +
        `C 188 454 236 468 290 468 Z`
    ),

    // 6
    makeGlyph('6', 590,
      `M 326 712 C 418 712 484 674 516 604 L 440 564 C 418 610 378 634 324 634 ` +
        `C 208 634 144 532 142 364 C 180 416 240 446 312 446 C 444 446 532 356 532 220 ` +
        `C 532 76 436 -12 300 -12 C 148 -12 58 106 58 328 C 58 574 166 712 326 712 Z ` +
        `M 300 66 C 388 66 444 128 444 218 C 444 310 388 372 300 372 C 212 372 154 310 154 218 ` +
        `C 154 128 212 66 300 66 Z`
    ),

    // 7
    makeGlyph('7', 550,
      `M 60 ${cap} L 504 ${cap} L 504 624 L 222 0 L 128 0 L 408 622 L 60 622 Z`
    ),

    // 8
    makeGlyph('8', 590,
      `M 295 712 C 420 712 504 638 504 528 C 504 448 458 394 394 368 ` +
        `C 474 342 526 278 526 186 C 526 64 430 -12 295 -12 C 160 -12 64 64 64 186 ` +
        `C 64 278 116 342 196 368 C 132 394 86 448 86 528 C 86 638 170 712 295 712 Z ` +
        `M 295 404 C 370 404 418 450 418 520 C 418 590 370 636 295 636 C 220 636 172 590 172 520 ` +
        `C 172 450 220 404 295 404 Z ` +
        `M 295 64 C 384 64 438 116 438 194 C 438 274 384 328 295 328 C 206 328 152 274 152 194 ` +
        `C 152 116 206 64 295 64 Z`
    ),

    // 9
    makeGlyph('9', 590,
      `M 264 -12 C 172 -12 106 26 74 96 L 150 136 C 172 90 212 66 266 66 ` +
        `C 382 66 446 168 448 336 C 410 284 350 254 278 254 C 146 254 58 344 58 480 ` +
        `C 58 624 154 712 290 712 C 442 712 532 594 532 372 C 532 126 424 -12 264 -12 Z ` +
        `M 290 634 C 202 634 146 572 146 482 C 146 390 202 328 290 328 C 378 328 436 390 436 482 ` +
        `C 436 572 378 634 290 634 Z`
    ),

    // --- CORE PUNCTUATION ---

    // .
    makeGlyph('.', 260, [createEllipseContour(130, 56, 56, 56, false)]),

    // ,
    makeGlyph(',', 260, [
      ...svgPathToContours(`M 84 110 L 182 110 L 182 -8 L 106 -140 L 58 -120 L 114 -4 L 84 -4 Z`),
    ]),

    // :
    makeGlyph(':', 260, [
      createEllipseContour(130, 56, 54, 54, false),
      createEllipseContour(130, 408, 54, 54, false),
    ]),

    // ;
    makeGlyph(';', 260, [
      createEllipseContour(130, 408, 54, 54, false),
      ...svgPathToContours(`M 84 110 L 182 110 L 182 -8 L 106 -140 L 58 -120 L 114 -4 L 84 -4 Z`),
    ]),

    // !
    makeGlyph('!', 280, [
      createRectContour(98, 178, 84, 522),
      createEllipseContour(140, 56, 54, 54, false),
    ]),

    // ?
    makeGlyph('?', 530, [
      ...svgPathToContours(
        `M 222 192 L 302 192 L 302 252 C 302 308 332 342 386 382 C 446 426 476 472 476 540 ` +
          `C 476 644 394 712 274 712 C 154 712 76 646 58 544 L 142 528 C 154 596 202 636 272 636 ` +
          `C 344 636 390 598 390 540 C 390 492 366 462 310 420 C 246 372 222 326 222 252 Z`
      ),
      createEllipseContour(262, 56, 54, 54, false),
    ]),

    // -
    makeGlyph('-', 380, [createRectContour(68, 232, 244, 72)]),

    // +
    makeGlyph('+', 560, [
      createRectContour(244, 96, 72, 420),
      createRectContour(70, 270, 420, 72),
    ]),

    // =
    makeGlyph('=', 560, [
      createRectContour(70, 354, 420, 72),
      createRectContour(70, 186, 420, 72),
    ]),

    // /
    makeGlyph('/', 420, `M 326 ${cap} L 408 ${cap} L 106 -64 L 24 -64 Z`),

    // (
    makeGlyph('(', 330,
      `M 226 -110 L 296 -74 C 218 46 178 178 178 310 C 178 442 218 574 296 694 L 226 730 ` +
        `C 132 606 86 466 86 310 C 86 154 132 14 226 -110 Z`
    ),

    // )
    makeGlyph(')', 330,
      `M 104 -110 L 34 -74 C 112 46 152 178 152 310 C 152 442 112 574 34 694 L 104 730 ` +
        `C 198 606 244 466 244 310 C 244 154 198 14 104 -110 Z`
    ),

    // '
    makeGlyph("'", 220, [createRectContour(74, 474, 72, 226)]),

    // "
    makeGlyph('"', 360, [
      createRectContour(74, 474, 72, 226),
      createRectContour(214, 474, 72, 226),
    ]),

    // &
    makeGlyph('&', 690,
      `M 588 0 L 492 0 L 444 58 C 392 10 326 -12 252 -12 C 122 -12 48 64 48 172 ` +
        `C 48 260 98 326 196 374 C 148 424 128 474 128 534 C 128 638 206 712 314 712 ` +
        `C 416 712 486 644 486 550 C 486 468 438 408 330 354 L 440 220 C 464 264 478 310 486 360 ` +
        `L 562 346 C 550 278 528 214 494 158 L 622 0 Z ` +
        `M 312 642 C 250 642 208 598 208 538 C 208 492 228 456 278 412 C 364 456 406 496 406 552 ` +
        `C 406 606 368 642 312 642 Z ` +
        `M 258 62 C 314 62 362 82 398 120 L 244 310 C 166 272 134 230 134 172 C 134 104 184 62 258 62 Z`
    ),
  ];

  const map: Record<string, GlyphData> = {};
  for (const g of glyphs) {
    map[String(g.unicode)] = g;
  }
  return map;
}

/** Derive a transformed style variant (Bold, Italic, Light) cleanly from base glyphs. */
export function deriveStyleGlyphs(
  sourceGlyphs: Record<string, GlyphData>,
  opts: { weightOffset?: number; slantDeg?: number; scaleX?: number }
): Record<string, GlyphData> {
  const out: Record<string, GlyphData> = {};
  for (const [k, glyph] of Object.entries(sourceGlyphs)) {
    const newContours = transformContours(glyph.contours, {
      weightOffset: opts.weightOffset ?? 0,
      slantDeg: opts.slantDeg ?? 0,
      scaleX: opts.scaleX ?? 1,
      pivotY: 250,
    });
    const extraWidth = Math.round((opts.weightOffset ?? 0) * 1.5);
    const newAdvance = Math.max(
      glyph.unicode === 32 ? 220 : 180,
      Math.round(glyph.advanceWidth * (opts.scaleX ?? 1) + extraWidth)
    );
    const bbox = computeContoursBBox(newContours);
    out[k] = {
      ...glyph,
      advanceWidth: newAdvance,
      leftSideBearing: newContours.length > 0 ? bbox.xMin : 0,
      rightSideBearing: newContours.length > 0 ? Math.max(0, newAdvance - bbox.xMax) : 0,
      contours: newContours,
    };
  }
  return out;
}

const DEFAULT_KERNING: Array<[string, string, number]> = [
  ['A', 'V', -65],
  ['A', 'W', -50],
  ['A', 'T', -60],
  ['A', 'Y', -70],
  ['A', 'v', -30],
  ['F', 'A', -55],
  ['F', 'o', -25],
  ['L', 'T', -65],
  ['L', 'V', -55],
  ['L', 'Y', -65],
  ['P', 'A', -60],
  ['P', '.', -80],
  ['T', 'A', -60],
  ['T', 'o', -55],
  ['T', 'e', -50],
  ['T', 'a', -50],
  ['T', 'r', -45],
  ['V', 'A', -65],
  ['V', 'a', -45],
  ['V', 'e', -45],
  ['V', 'o', -45],
  ['W', 'A', -50],
  ['W', 'a', -35],
  ['W', 'e', -35],
  ['W', 'o', -35],
  ['Y', 'A', -70],
  ['Y', 'a', -55],
  ['Y', 'e', -55],
  ['Y', 'o', -55],
  ['f', 'i', -15],
  ['r', 'n', -10],
  ['r', '.', -55],
  ['v', 'o', -20],
  ['w', 'o', -18],
];

function makeKerningPairs(): KerningPair[] {
  return DEFAULT_KERNING.map(([left, right, value]) => ({
    id: createId('kern'),
    left,
    right,
    value,
  }));
}

export function createStarterProjects(): FontProject[] {
  const now = new Date().toISOString();

  // Project 1: Aurelia Sans (Regular + Bold + Italic)
  const sansRegularGlyphs = buildSansGlyphSet(false);
  const sansBoldGlyphs = deriveStyleGlyphs(sansRegularGlyphs, { weightOffset: 24, scaleX: 1.03 });
  const sansItalicGlyphs = deriveStyleGlyphs(sansRegularGlyphs, { slantDeg: 11 });

  const aureliaStyles: FontStyleVariant[] = [
    {
      id: 'aurelia-regular',
      name: 'Regular',
      weightClass: 400,
      widthClass: 5,
      italic: false,
      italicAngle: 0,
      glyphs: sansRegularGlyphs,
      kerning: makeKerningPairs(),
    },
    {
      id: 'aurelia-bold',
      name: 'Bold',
      weightClass: 700,
      widthClass: 5,
      italic: false,
      italicAngle: 0,
      glyphs: sansBoldGlyphs,
      kerning: makeKerningPairs(),
    },
    {
      id: 'aurelia-italic',
      name: 'Italic',
      weightClass: 400,
      widthClass: 5,
      italic: true,
      italicAngle: -11,
      glyphs: sansItalicGlyphs,
      kerning: makeKerningPairs(),
    },
  ];

  // Project 2: Vesper Serif (Regular + Italic)
  const serifRegularGlyphs = buildSansGlyphSet(true);
  const serifItalicGlyphs = deriveStyleGlyphs(serifRegularGlyphs, { slantDeg: 12, scaleX: 0.97 });

  const vesperStyles: FontStyleVariant[] = [
    {
      id: 'vesper-regular',
      name: 'Regular',
      weightClass: 400,
      widthClass: 5,
      italic: false,
      italicAngle: 0,
      glyphs: serifRegularGlyphs,
      kerning: makeKerningPairs(),
    },
    {
      id: 'vesper-italic',
      name: 'Italic',
      weightClass: 400,
      widthClass: 5,
      italic: true,
      italicAngle: -12,
      glyphs: serifItalicGlyphs,
      kerning: makeKerningPairs(),
    },
  ];

  const aurelia: FontProject = {
    id: 'aurelia-sans',
    name: 'Aurelia Sans',
    slug: 'aurelia-sans',
    designer: 'Clara Lindqvist',
    foundry: 'TypeFoundry Atelier',
    license: 'SIL Open Font License 1.1',
    description:
      'A crisp neo-geometric grotesque engineered for editorial headlines, signage, and clean UI typography.',
    version: '1.200',
    classification: 'Sans-Serif',
    createdAt: now,
    updatedAt: now,
    metrics: {
      unitsPerEm: 1000,
      ascender: 800,
      descender: -200,
      capHeight: 700,
      xHeight: 500,
      lineGap: 90,
      underlinePosition: -110,
      underlineThickness: 54,
    },
    activeStyleId: 'aurelia-regular',
    styles: aureliaStyles,
    axes: [
      { tag: 'wght', name: 'Weight', min: 200, defaultValue: 400, max: 800 },
      { tag: 'wdth', name: 'Width', min: 80, defaultValue: 100, max: 125 },
      { tag: 'slnt', name: 'Slant', min: -15, defaultValue: 0, max: 0 },
    ],
    pairingPresets: [
      {
        id: 'preset-editorial',
        name: 'Editorial Broadsheet',
        headingProjectId: 'vesper-serif',
        headingStyleId: 'vesper-regular',
        bodyProjectId: 'aurelia-sans',
        bodyStyleId: 'aurelia-regular',
        headingSize: 54,
        bodySize: 18,
        lineHeight: 1.55,
        letterSpacing: 0.01,
        sampleHeadline: 'Crafted Geometry in Motion',
        sampleSubhead: 'Balancing optical contrast, rhythm, and counterspace across print and screen.',
        sampleBody:
          'Typography succeeds when every curve serves legibility. Adjust kerning pairs, refine Bézier tension, and validate metrics before exporting OpenType binaries.',
      },
      {
        id: 'preset-monograph',
        name: 'Studio Monograph',
        headingProjectId: 'aurelia-sans',
        headingStyleId: 'aurelia-bold',
        bodyProjectId: 'aurelia-sans',
        bodyStyleId: 'aurelia-regular',
        headingSize: 48,
        bodySize: 17,
        lineHeight: 1.6,
        letterSpacing: 0,
        sampleHeadline: 'AVATAR & TYPOGRAPHY 2026',
        sampleSubhead: 'Geometric proportions with calibrated kerning pairs.',
        sampleBody:
          'From hairline crossbars to open counters, disciplined side bearings let words flow cleanly at any optical size.',
      },
    ],
    versions: [
      {
        id: 'ver-100',
        version: '1.000',
        note: 'Initial Latin uppercase, lowercase, numerals, and core punctuation.',
        timestamp: now,
        glyphCount: Object.keys(sansRegularGlyphs).length,
      },
      {
        id: 'ver-120',
        version: '1.200',
        note: 'Added Bold and Italic styles plus 34 optical kerning pairs.',
        timestamp: now,
        glyphCount: Object.keys(sansRegularGlyphs).length,
      },
    ],
  };

  const vesper: FontProject = {
    id: 'vesper-serif',
    name: 'Vesper Serif',
    slug: 'vesper-serif',
    designer: 'Henrik Solberg',
    foundry: 'TypeFoundry Atelier',
    license: 'SIL Open Font License 1.1',
    description:
      'High-contrast editorial serif with sculpted slab terminals designed for book typography and specimen posters.',
    version: '1.050',
    classification: 'Serif',
    createdAt: now,
    updatedAt: now,
    metrics: {
      unitsPerEm: 1000,
      ascender: 800,
      descender: -200,
      capHeight: 700,
      xHeight: 500,
      lineGap: 100,
      underlinePosition: -120,
      underlineThickness: 46,
    },
    activeStyleId: 'vesper-regular',
    styles: vesperStyles,
    axes: [
      { tag: 'wght', name: 'Weight', min: 300, defaultValue: 400, max: 700 },
      { tag: 'wdth', name: 'Width', min: 85, defaultValue: 100, max: 115 },
      { tag: 'slnt', name: 'Slant', min: -14, defaultValue: 0, max: 0 },
    ],
    pairingPresets: [],
    versions: [
      {
        id: 'ver-v105',
        version: '1.050',
        note: 'Complete editorial serif character set with Regular and Italic styles.',
        timestamp: now,
        glyphCount: Object.keys(serifRegularGlyphs).length,
      },
    ],
  };

  return [aurelia, vesper];
}

export function createBlankProject(params: {
  name: string;
  designer: string;
  foundry: string;
  classification: FontProject['classification'];
  unitsPerEm?: number;
  seedTemplate?: 'minimal' | 'sans' | 'serif';
}): FontProject {
  const now = new Date().toISOString();
  const slug =
    params.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'untitled-typeface';
  const id = `${slug}-${Date.now().toString(36)}`;
  const upm = params.unitsPerEm || 1000;
  const scale = upm / 1000;

  let glyphs: Record<string, GlyphData> = {};
  if (params.seedTemplate === 'sans') {
    glyphs = buildSansGlyphSet(false);
  } else if (params.seedTemplate === 'serif') {
    glyphs = buildSansGlyphSet(true);
  } else {
    // Minimal starter: Space + A, H, O, n, o so user starts immediately with guides & reference stems
    const full = buildSansGlyphSet(false);
    for (const ch of [' ', 'A', 'H', 'O', 'n', 'o']) {
      const code = String(ch.codePointAt(0)!);
      if (full[code]) glyphs[code] = full[code];
    }
  }

  // Scale starter outlines if UPM !== 1000
  if (Math.abs(scale - 1) > 0.001) {
    for (const key of Object.keys(glyphs)) {
      const g = glyphs[key];
      glyphs[key] = {
        ...g,
        advanceWidth: Math.round(g.advanceWidth * scale),
        leftSideBearing: Math.round(g.leftSideBearing * scale),
        rightSideBearing: Math.round(g.rightSideBearing * scale),
        contours: transformContours(g.contours, { scaleX: scale, scaleY: scale }),
      };
    }
  }

  const styleId = createId('style');
  return {
    id,
    name: params.name.trim() || 'Untitled Typeface',
    slug,
    designer: params.designer.trim() || 'Studio Designer',
    foundry: params.foundry.trim() || 'TypeFoundry Atelier',
    license: 'SIL Open Font License 1.1',
    description: 'Custom typeface created in TypeFoundry Studio.',
    version: '0.100',
    classification: params.classification,
    createdAt: now,
    updatedAt: now,
    metrics: {
      unitsPerEm: upm,
      ascender: Math.round(800 * scale),
      descender: Math.round(-200 * scale),
      capHeight: Math.round(700 * scale),
      xHeight: Math.round(500 * scale),
      lineGap: Math.round(90 * scale),
      underlinePosition: Math.round(-110 * scale),
      underlineThickness: Math.round(50 * scale),
    },
    activeStyleId: styleId,
    styles: [
      {
        id: styleId,
        name: 'Regular',
        weightClass: 400,
        widthClass: 5,
        italic: false,
        italicAngle: 0,
        glyphs,
        kerning: params.seedTemplate === 'minimal' ? [] : makeKerningPairs(),
      },
    ],
    axes: [
      { tag: 'wght', name: 'Weight', min: 100, defaultValue: 400, max: 900 },
      { tag: 'wdth', name: 'Width', min: 75, defaultValue: 100, max: 125 },
      { tag: 'slnt', name: 'Slant', min: -16, defaultValue: 0, max: 0 },
    ],
    pairingPresets: [],
    versions: [
      {
        id: createId('ver'),
        version: '0.100',
        note: 'Project created.',
        timestamp: now,
        glyphCount: Object.keys(glyphs).length,
      },
    ],
  };
}
