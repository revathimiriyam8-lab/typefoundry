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
export function compileStyleToOpentypeFont(
  project: FontProject,
  style: FontStyleVariant
): opentype.Font {
  const { metrics } = project;
  const glyphs: opentype.Glyph[] = [];

  // Mandatory .notdef glyph at index 0
  const notdefPath = new opentype.Path();
  notdefPath.moveTo(80, 0);
  notdefPath.lineTo(80, 680);
  notdefPath.lineTo(520, 680);
  notdefPath.lineTo(520, 0);
  notdefPath.closePath();
  notdefPath.moveTo(140, 60);
  notdefPath.lineTo(460, 60);
  notdefPath.lineTo(460, 620);
  notdefPath.lineTo(140, 620);
  notdefPath.closePath();

  glyphs.push(
    new opentype.Glyph({
      name: '.notdef',
      unicode: 0,
      advanceWidth: 600,
      path: notdefPath,
    })
  );

  // Ensure space (U+0020) exists
  const hasSpace = Boolean(style.glyphs['32']);
  if (!hasSpace) {
    glyphs.push(
      new opentype.Glyph({
        name: 'space',
        unicode: 32,
        advanceWidth: Math.round(metrics.unitsPerEm * 0.28),
        path: new opentype.Path(),
      })
    );
  }

  // Sort glyphs by Unicode for clean cmap ordering
  const sortedEntries = Object.values(style.glyphs)
    .filter((g) => g.unicode > 0)
    .sort((a, b) => a.unicode - b.unicode);

  const charToGlyphIndex = new Map<string, number>();
  for (const g of sortedEntries) {
    const otPath = contoursToOpentypePath(g.contours);
    const glyphIndex = glyphs.length;
    charToGlyphIndex.set(g.char, glyphIndex);
    glyphs.push(
      new opentype.Glyph({
        name: g.name || `uni${g.unicode.toString(16).toUpperCase().padStart(4, '0')}`,
        unicode: g.unicode,
        advanceWidth: Math.max(0, Math.round(g.advanceWidth)),
        path: otPath,
      })
    );
  }

  const font = new opentype.Font({
    familyName: project.name || 'Untitled',
    styleName: style.name || 'Regular',
    unitsPerEm: metrics.unitsPerEm || 1000,
    ascender: metrics.ascender || 800,
    descender: metrics.descender || -200,
    designer: project.designer || 'TypeFoundry Designer',
    manufacturer: project.foundry || 'TypeFoundry Studio',
    description: project.description || '',
    license: project.license || 'SIL Open Font License 1.1',
    version: `Version ${project.version || '1.000'}`,
    glyphs,
  });

  // Populate OS/2 & post metrics tables accurately
  if (font.tables.os2) {
    font.tables.os2.usWeightClass = style.weightClass || 400;
    font.tables.os2.usWidthClass = style.widthClass || 5;
    font.tables.os2.sxHeight = metrics.xHeight;
    font.tables.os2.sCapHeight = metrics.capHeight;
  }
  if (font.tables.post) {
    font.tables.post.italicAngle = style.italic ? style.italicAngle || -12 : 0;
    font.tables.post.underlinePosition = metrics.underlinePosition;
    font.tables.post.underlineThickness = metrics.underlineThickness;
  }

  // Inject kerning pairs into font.kerningPairs (opentype.js format: "leftIdx,rightIdx": value)
  if (style.kerning && style.kerning.length > 0) {
    const kerningPairs: Record<string, number> = {};
    for (const pair of style.kerning) {
      const leftIdx = charToGlyphIndex.get(pair.left);
      const rightIdx = charToGlyphIndex.get(pair.right);
      if (leftIdx !== undefined && rightIdx !== undefined && pair.value !== 0) {
        kerningPairs[`${leftIdx},${rightIdx}`] = Math.round(pair.value);
      }
    }
    font.kerningPairs = kerningPairs;
  }

  return font;
}

/** Package an SFNT (OTF/TTF) ArrayBuffer into a W3C WOFF 1.0 binary buffer.
 * Accepts an optional synchronous deflate function (e.g. Node's `zlib.deflateSync`).
 * If omitted, stores tables uncompressed (which is 100% valid per WOFF 1.0 spec when compLength === origLength).
 */
export function sfntToWoff(
  sfntBytes: Uint8Array,
  deflateFn?: (data: Uint8Array) => Uint8Array
): Uint8Array {
  const view = new DataView(sfntBytes.buffer, sfntBytes.byteOffset, sfntBytes.byteLength);
  const flavor = view.getUint32(0, false);
  const numTables = view.getUint16(4, false);

  interface TableEntry {
    tag: number;
    checksum: number;
    origOffset: number;
    origLength: number;
    compData: Uint8Array;
    compLength: number;
  }

  const tables: TableEntry[] = [];
  let totalSfntSize = 12 + numTables * 16;

  for (let i = 0; i < numTables; i++) {
    const entryOffset = 12 + i * 16;
    const tag = view.getUint32(entryOffset, false);
    const checksum = view.getUint32(entryOffset + 4, false);
    const origOffset = view.getUint32(entryOffset + 8, false);
    const origLength = view.getUint32(entryOffset + 12, false);
    const raw = sfntBytes.subarray(origOffset, origOffset + origLength);

    let compData = raw;
    if (deflateFn) {
      const compressed = deflateFn(raw);
      if (compressed.byteLength < raw.byteLength) {
        compData = compressed;
      }
    }
    tables.push({
      tag,
      checksum,
      origOffset,
      origLength,
      compData,
      compLength: compData.byteLength,
    });
    totalSfntSize += (origLength + 3) & ~3;
  }

  const headerSize = 44;
  const directorySize = numTables * 20;
  let dataOffset = headerSize + directorySize;
  let totalWoffSize = dataOffset;
  for (const t of tables) {
    totalWoffSize += (t.compLength + 3) & ~3;
  }

  const out = new Uint8Array(totalWoffSize);
  const outView = new DataView(out.buffer);

  // WOFF Header (44 bytes)
  outView.setUint32(0, 0x774f4646, false); // 'wOFF'
  outView.setUint32(4, flavor, false);
  outView.setUint32(8, totalWoffSize, false);
  outView.setUint16(12, numTables, false);
  outView.setUint16(14, 0, false); // reserved
  outView.setUint32(16, totalSfntSize, false);
  outView.setUint16(20, 1, false); // majorVersion
  outView.setUint16(22, 0, false); // minorVersion
  outView.setUint32(24, 0, false); // metaOffset
  outView.setUint32(28, 0, false); // metaLength
  outView.setUint32(32, 0, false); // metaOrigLength
  outView.setUint32(36, 0, false); // privOffset
  outView.setUint32(40, 0, false); // privLength

  for (let i = 0; i < tables.length; i++) {
    const t = tables[i];
    const dirPos = headerSize + i * 20;
    outView.setUint32(dirPos, t.tag, false);
    outView.setUint32(dirPos + 4, dataOffset, false);
    outView.setUint32(dirPos + 8, t.compLength, false);
    outView.setUint32(dirPos + 12, t.origLength, false);
    outView.setUint32(dirPos + 16, t.checksum, false);

    out.set(t.compData, dataOffset);
    dataOffset += (t.compLength + 3) & ~3;
  }

  return out;
}

/** Unpack a WOFF 1.0 buffer back to SFNT (TTF/OTF) if needed before opentype.parse(). */
export function woffToSfnt(
  woffBytes: Uint8Array,
  inflateFn?: (data: Uint8Array) => Uint8Array
): Uint8Array {
  const view = new DataView(woffBytes.buffer, woffBytes.byteOffset, woffBytes.byteLength);
  if (view.getUint32(0, false) !== 0x774f4646) {
    return woffBytes; // already SFNT
  }
  const flavor = view.getUint32(4, false);
  const numTables = view.getUint16(12, false);
  const totalSfntSize = view.getUint32(16, false);

  const out = new Uint8Array(totalSfntSize);
  const outView = new DataView(out.buffer);

  // Write SFNT offset table
  outView.setUint32(0, flavor, false);
  outView.setUint16(4, numTables, false);
  let searchRange = 16;
  let entrySelector = 0;
  while (searchRange * 2 <= numTables * 16) {
    searchRange *= 2;
    entrySelector += 1;
  }
  outView.setUint16(6, searchRange, false);
  outView.setUint16(8, entrySelector, false);
  outView.setUint16(10, numTables * 16 - searchRange, false);

  let sfntDataOffset = 12 + numTables * 16;
  for (let i = 0; i < numTables; i++) {
    const dirPos = 44 + i * 20;
    const tag = view.getUint32(dirPos, false);
    const offset = view.getUint32(dirPos + 4, false);
    const compLength = view.getUint32(dirPos + 8, false);
    const origLength = view.getUint32(dirPos + 12, false);
    const checksum = view.getUint32(dirPos + 16, false);

    const slice = woffBytes.subarray(offset, offset + compLength);
    let raw: Uint8Array;
    if (compLength < origLength) {
      if (!inflateFn) {
        throw new Error('WOFF decompression requires an inflate function.');
      }
      raw = inflateFn(slice);
    } else {
      raw = slice;
    }

    const outDirPos = 12 + i * 16;
    outView.setUint32(outDirPos, tag, false);
    outView.setUint32(outDirPos + 4, checksum, false);
    outView.setUint32(outDirPos + 8, sfntDataOffset, false);
    outView.setUint32(outDirPos + 12, origLength, false);

    out.set(raw, sfntDataOffset);
    sfntDataOffset += (origLength + 3) & ~3;
  }

  return out;
}

/** Compile a style to binary Uint8Array in 'otf', 'ttf', or 'woff' format. */
export function compileStyleToBinary(
  project: FontProject,
  style: FontStyleVariant,
  format: 'otf' | 'ttf' | 'woff',
  deflateFn?: (data: Uint8Array) => Uint8Array
): Uint8Array {
  const font = compileStyleToOpentypeFont(project, style);
  const sfntArrayBuffer = font.toArrayBuffer();
  const sfntBytes = new Uint8Array(sfntArrayBuffer);
  if (format === 'woff') {
    return sfntToWoff(sfntBytes, deflateFn);
  }
  return sfntBytes;
}

/** Parse a binary TTF/OTF/WOFF font file into an editable TypeFoundry FontProject. */
