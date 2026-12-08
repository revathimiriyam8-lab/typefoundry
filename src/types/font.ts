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

export interface ProjectVersion {
  id: string;
  version: string;
  note: string;
  timestamp: string;
  glyphCount: number;
}

export interface FontProject {
  id: string;
  name: string;
  slug: string;
  designer: string;
  foundry: string;
  license: string;
  description: string;
  version: string;
  classification: 'Sans-Serif' | 'Serif' | 'Display' | 'Monospace' | 'Experimental';
  createdAt: string;
  updatedAt: string;
  metrics: FontMetrics;
  activeStyleId: string;
  styles: FontStyleVariant[];
  axes: VariableAxis[];
  pairingPresets: PairingPreset[];
  versions: ProjectVersion[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  designer: string;
  foundry: string;
  version: string;
  classification: FontProject['classification'];
  updatedAt: string;
  styleCount: number;
  glyphCount: number;
  kerningCount: number;
  previewChars: string[];
  sampleGlyphs: Record<string, { contours: Contour[]; advanceWidth: number }>;
  metrics: FontMetrics;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'outlines' | 'coverage' | 'metadata' | 'metrics' | 'export';
  title: string;
  detail: string;
  glyphUnicode?: number;
  glyphChar?: string;
}

export interface ValidationReport {
  valid: boolean;
  checkedAt: string;
  compiledBytes: number;
  parsedGlyphCount: number;
  tableTags: string[];
  summary: {
    errors: number;
    warnings: number;
    info: number;
  };
  issues: ValidationIssue[];
}

export type StudioModule =
  | 'dashboard'
  | 'projects'
  | 'glyph-editor'
  | 'character-map'
  | 'family-manager'
  | 'spacing-kerning'
  | 'typography-preview'
  | 'metrics-editor'
  | 'variable-studio'
  | 'pairing-lab'
  | 'specimen-generator'
  | 'import-export'
  | 'validation'
  | 'documentation';

export interface BackupEntry {
  filename: string;
  timestamp: string;
  sizeBytes: number;
}
