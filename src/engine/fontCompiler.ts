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
export function parseFontBinaryToProject(
  bytes: Uint8Array,
  fallbackName = 'Imported Typeface',
  inflateFn?: (data: Uint8Array) => Uint8Array
): FontProject {
  const sfnt = woffToSfnt(bytes, inflateFn);
  const ab = sfnt.buffer.slice(sfnt.byteOffset, sfnt.byteOffset + sfnt.byteLength);
  const font = opentype.parse(ab);

  const readName = (field: string): string => {
    const namesAny = font.names as unknown as Record<string, Record<string, Record<string, string> | string> | undefined>;
    const candidates = [
      (namesAny?.windows?.[field] as Record<string, string> | undefined)?.en,
      (namesAny?.unicode?.[field] as Record<string, string> | undefined)?.en,
      (namesAny?.macintosh?.[field] as Record<string, string> | undefined)?.en,
      (namesAny?.[field] as Record<string, string> | undefined)?.en,
    ];
    for (const c of candidates) {
      if (typeof c === 'string' && c.trim()) return c.trim();
    }
    return '';
  };

  const familyName =
    readName('fontFamily') ||
    readName('fullName') ||
    fallbackName.replace(/\.(ttf|otf|woff2?)$/i, '');
  const styleName = readName('fontSubfamily') || 'Regular';
  const designer = readName('designer') || 'Imported Designer';
  const foundry = readName('manufacturer') || 'Imported Foundry';
  const license = readName('license') || 'Custom / Imported';
  const description = readName('description') || `Imported from ${fallbackName}`;
  const versionRaw = readName('version') || '1.000';
  const version = versionRaw.replace(/^Version\s*/i, '').split(';')[0].trim() || '1.000';

  const unitsPerEm = font.unitsPerEm || 1000;
  const ascender = font.ascender || Math.round(unitsPerEm * 0.8);
  const descender = font.descender || -Math.round(unitsPerEm * 0.2);
  const os2 = font.tables?.os2;
  const xHeight = os2?.sxHeight || Math.round(ascender * 0.65);
  const capHeight = os2?.sCapHeight || Math.round(ascender * 0.9);
  const weightClass = os2?.usWeightClass || 400;
  const italicAngle = font.tables?.post?.italicAngle || 0;

  const glyphsMap: Record<string, GlyphData> = {};
  const indexToChar = new Map<number, string>();

  // Import up to 320 glyphs so large fonts remain fast & snappy in the studio
  const maxGlyphs = Math.min(font.glyphs.length, 320);
  for (let i = 0; i < maxGlyphs; i++) {
    const g = font.glyphs.get(i);
    if (!g || !g.unicode || g.unicode < 32) continue;
    const char = String.fromCodePoint(g.unicode);
    const contours = opentypePathToContours(g.path);
    const bbox = computeContoursBBox(contours);
    const adv = Math.round(g.advanceWidth || unitsPerEm * 0.5);
    const lsb = contours.length > 0 ? bbox.xMin : 0;
    const rsb = contours.length > 0 ? Math.max(0, adv - bbox.xMax) : 0;

    glyphsMap[String(g.unicode)] = {
      unicode: g.unicode,
      char,
      name: g.name || `uni${g.unicode.toString(16).toUpperCase().padStart(4, '0')}`,
      advanceWidth: adv,
      leftSideBearing: lsb,
      rightSideBearing: rsb,
      contours,
    };
    indexToChar.set(i, char);
  }

  // Extract kerning pairs
  const kerning: KerningPair[] = [];
  if (font.kerningPairs) {
    for (const [key, val] of Object.entries(font.kerningPairs)) {
      if (!val) continue;
      const [lStr, rStr] = key.split(',');
      const left = indexToChar.get(Number(lStr));
      const right = indexToChar.get(Number(rStr));
      if (left && right) {
        kerning.push({
          id: createId('kern'),
          left,
          right,
          value: Math.round(val),
        });
      }
      if (kerning.length >= 250) break;
    }
  }

  const slug =
    familyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'imported-font';
  const now = new Date().toISOString();
  const styleId = createId('style');

  return {
    id: `${slug}-${Date.now().toString(36)}`,
    name: familyName,
    slug,
    designer,
    foundry,
    license,
    description,
    version,
    classification: 'Sans-Serif',
    createdAt: now,
    updatedAt: now,
    metrics: {
      unitsPerEm,
      ascender,
      descender,
      capHeight,
      xHeight,
      lineGap: font.tables?.hhea?.lineGap ?? 0,
      underlinePosition: font.tables?.post?.underlinePosition ?? -100,
      underlineThickness: font.tables?.post?.underlineThickness ?? 50,
    },
    activeStyleId: styleId,
    styles: [
      {
        id: styleId,
        name: styleName,
        weightClass,
        widthClass: os2?.usWidthClass || 5,
        italic: Math.abs(italicAngle) > 0.1 || /italic|oblique/i.test(styleName),
        italicAngle,
        glyphs: glyphsMap,
        kerning,
      },
    ],
    axes: [
      { tag: 'wght', name: 'Weight', min: 100, defaultValue: weightClass, max: 900 },
      { tag: 'wdth', name: 'Width', min: 75, defaultValue: 100, max: 125 },
      { tag: 'slnt', name: 'Slant', min: -16, defaultValue: italicAngle, max: 0 },
    ],
    pairingPresets: [],
    versions: [
      {
        id: createId('ver'),
        version,
        note: `Imported from ${fallbackName}`,
        timestamp: now,
        glyphCount: Object.keys(glyphsMap).length,
      },
    ],
  };
}

/** Run comprehensive font engineering validation + real binary round-trip parse test. */
export function validateFontProject(project: FontProject, styleId?: string): ValidationReport {
  const issues: ValidationIssue[] = [];
  const style =
    project.styles.find((s) => s.id === (styleId || project.activeStyleId)) || project.styles[0];

  if (!style) {
    return {
      valid: false,
      checkedAt: new Date().toISOString(),
      compiledBytes: 0,
      parsedGlyphCount: 0,
      tableTags: [],
      summary: { errors: 1, warnings: 0, info: 0 },
      issues: [
        {
          id: createId('val'),
          severity: 'error',
          category: 'metadata',
          title: 'Missing style variant',
          detail: 'The project has no font styles configured.',
        },
      ],
    };
  }

  // 1. Metadata checks
  if (!project.name.trim()) {
    issues.push({
      id: createId('val'),
      severity: 'error',
      category: 'metadata',
      title: 'Empty font family name',
      detail: 'OpenType name table ID 1 requires a non-empty family name.',
    });
  }
  if (!project.designer.trim()) {
    issues.push({
      id: createId('val'),
      severity: 'warning',
      category: 'metadata',
      title: 'Designer metadata missing',
      detail: 'Add designer attribution in Family Manager for complete name table records.',
    });
  }
  if (!project.license.trim()) {
    issues.push({
      id: createId('val'),
      severity: 'info',
      category: 'metadata',
      title: 'License field unspecified',
      detail: 'Consider setting an explicit license (e.g. SIL OFL 1.1) before distributing binaries.',
    });
  }

  // 2. Metrics checks
  const m = project.metrics;
  if (m.unitsPerEm < 256 || m.unitsPerEm > 16384) {
    issues.push({
      id: createId('val'),
      severity: 'error',
      category: 'metrics',
      title: 'Units per em out of OpenType bounds',
      detail: `unitsPerEm is ${m.unitsPerEm}. Recommended values are 1000 (CFF/OTF) or 2048 (TrueType).`,
    });
  }
  if (m.ascender <= 0 || m.descender >= 0) {
    issues.push({
      id: createId('val'),
      severity: 'error',
      category: 'metrics',
      title: 'Invalid ascender/descender sign',
      detail: `Ascender (${m.ascender}) must be positive and descender (${m.descender}) must be negative.`,
    });
  }
  if (m.capHeight > m.ascender) {
    issues.push({
      id: createId('val'),
      severity: 'warning',
      category: 'metrics',
      title: 'Cap height exceeds ascender',
      detail: `Cap height (${m.capHeight}) is taller than ascender (${m.ascender}), which may clip accents.`,
    });
  }
  if (m.xHeight >= m.capHeight) {
    issues.push({
      id: createId('val'),
      severity: 'warning',
      category: 'metrics',
      title: 'x-height exceeds or equals cap height',
      detail: `x-height (${m.xHeight}) should typically sit below cap height (${m.capHeight}).`,
    });
  }

  // 3. Outline geometry checks
  const allGlyphs = Object.values(style.glyphs);
  for (const glyph of allGlyphs) {
    if (glyph.unicode === 32) continue; // space has no outlines
    if (glyph.advanceWidth <= 0) {
      issues.push({
        id: createId('val'),
        severity: 'warning',
        category: 'outlines',
        title: `Zero advance width on "${glyph.char}"`,
        detail: `Glyph ${glyph.name} (U+${glyph.unicode.toString(16).toUpperCase().padStart(4, '0')}) has advanceWidth ${glyph.advanceWidth}.`,
        glyphUnicode: glyph.unicode,
        glyphChar: glyph.char,
      });
    }

    for (let ci = 0; ci < glyph.contours.length; ci++) {
      const c = glyph.contours[ci];
      if (!c.closed) {
        issues.push({
          id: createId('val'),
          severity: 'error',
          category: 'outlines',
          title: `Open contour in "${glyph.char}"`,
          detail: `Contour #${ci + 1} in ${glyph.name} is open. OpenType outlines must be closed loops.`,
          glyphUnicode: glyph.unicode,
          glyphChar: glyph.char,
        });
      }
      if (c.points.length < 3) {
        issues.push({
          id: createId('val'),
          severity: 'warning',
          category: 'outlines',
          title: `Degenerate contour in "${glyph.char}"`,
          detail: `Contour #${ci + 1} has fewer than 3 anchor points.`,
          glyphUnicode: glyph.unicode,
          glyphChar: glyph.char,
        });
      }
      // Duplicate consecutive points check
      for (let pi = 0; pi < c.points.length; pi++) {
        const a = c.points[pi];
        const b = c.points[(pi + 1) % c.points.length];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 0.5) {
          issues.push({
            id: createId('val'),
            severity: 'warning',
            category: 'outlines',
            title: `Overlapping consecutive nodes in "${glyph.char}"`,
            detail: `Contour #${ci + 1} has zero-length segment between nodes ${pi + 1} and ${((pi + 1) % c.points.length) + 1}.`,
            glyphUnicode: glyph.unicode,
            glyphChar: glyph.char,
          });
          break;
        }
      }
      const area = Math.abs(computeContourSignedArea(c));
      if (c.closed && area < 50) {
        issues.push({
          id: createId('val'),
          severity: 'warning',
          category: 'outlines',
          title: `Near-zero area contour in "${glyph.char}"`,
          detail: `Contour #${ci + 1} has area ${Math.round(area)} sq units and may not rasterize cleanly.`,
          glyphUnicode: glyph.unicode,
          glyphChar: glyph.char,
        });
      }
    }
  }

  // 4. Coverage check for core ASCII
  const coreChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const missing: string[] = [];
  for (const ch of coreChars) {
    const g = style.glyphs[String(ch.codePointAt(0))];
    if (!g || g.contours.length === 0) {
      missing.push(ch);
    }
  }
  if (missing.length > 0) {
    issues.push({
      id: createId('val'),
      severity: missing.length > 20 ? 'warning' : 'info',
      category: 'coverage',
      title: `${missing.length} core alphanumeric glyph${missing.length === 1 ? '' : 's'} missing`,
      detail: `Missing: ${missing.slice(0, 26).join(' ')}${missing.length > 26 ? ' …' : ''}`,
    });
  }

  // 5. Real binary compile + round-trip OpenType parse test
  let compiledBytes = 0;
  let parsedGlyphCount = 0;
  let tableTags: string[] = [];
  try {
    const otFont = compileStyleToOpentypeFont(project, style);
    const buffer = otFont.toArrayBuffer();
    compiledBytes = buffer.byteLength;
    const reparsed = opentype.parse(buffer);
    parsedGlyphCount = reparsed.glyphs.length;
    tableTags = Object.keys(reparsed.tables || {});
    if (parsedGlyphCount < 2) {
      issues.push({
        id: createId('val'),
        severity: 'error',
        category: 'export',
        title: 'Compiled font contains no usable glyphs',
        detail: 'Round-trip font parser found fewer than 2 glyphs in the binary.',
      });
    }
  } catch (err) {
    issues.push({
      id: createId('val'),
      severity: 'error',
      category: 'export',
      title: 'Binary compilation failed',
      detail: err instanceof Error ? err.message : 'Unknown OpenType serialization error.',
    });
  }

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;
  const info = issues.filter((i) => i.severity === 'info').length;

  return {
    valid: errors === 0,
    checkedAt: new Date().toISOString(),
    compiledBytes,
    parsedGlyphCount,
    tableTags,
    summary: { errors, warnings, info },
    issues,
  };
}
