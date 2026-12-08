export type PointType = 'corner' | 'smooth' | 'symmetric';

export interface Vec2 {
  x: number;
  y: number;
}

export interface BezierPoint {
  id: string;
  x: number;
  y: number;
  type: PointType;
  /** Offset relative to anchor (x, y) for incoming cubic control handle */
  handleIn?: Vec2 | null;
  /** Offset relative to anchor (x, y) for outgoing cubic control handle */
  handleOut?: Vec2 | null;
}

export interface Contour {
  id: string;
  closed: boolean;
  points: BezierPoint[];
}

export interface GlyphData {
  unicode: number;
  char: string;
  name: string;
  advanceWidth: number;
  leftSideBearing: number;
  rightSideBearing: number;
  contours: Contour[];
  updatedAt?: string;
}

export interface FontMetrics {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  capHeight: number;
  xHeight: number;
  lineGap: number;
  underlinePosition: number;
  underlineThickness: number;
}

export interface KerningPair {
  id: string;
  left: string; // single character
  right: string; // single character
  value: number; // in font units
}

export interface VariableAxis {
  tag: string; // 4-char OpenType tag e.g. 'wght', 'wdth', 'slnt'
  name: string;
  min: number;
  defaultValue: number;
  max: number;
}

export interface FontStyleVariant {
  id: string;
  name: string; // e.g., 'Regular', 'Bold', 'Italic'
  weightClass: number; // 100 - 900
  widthClass: number; // 1 - 9 (5 = Normal)
  italic: boolean;
  italicAngle: number; // degrees, e.g. -12
  glyphs: Record<string, GlyphData>; // keyed by String(unicode)
  kerning: KerningPair[];
}

export interface PairingPreset {
  id: string;
  name: string;
  headingProjectId: string;
  headingStyleId: string;
  bodyProjectId: string;
  bodyStyleId: string;
  headingSize: number;
  bodySize: number;
  lineHeight: number;
  letterSpacing: number;
  sampleHeadline: string;
  sampleSubhead: string;
  sampleBody: string;
}

