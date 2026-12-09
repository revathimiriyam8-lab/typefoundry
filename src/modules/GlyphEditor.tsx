import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  MousePointer2,
  PenTool,
  PlusCircle,
  Square,
  Circle,
  Hand,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid,
  Magnet,
  Eye,
  Upload,
} from 'lucide-react';
import type {
  BezierPoint,
  Contour,
  FontProject,
  FontStyleVariant,
  GlyphData,
  PointType,
  Vec2,
} from '../types/font.ts';
import {
  computeContoursBBox,
  contoursToSvgPath,
  createEllipseContour,
  createId,
  createRectContour,
  findNearestSegmentHit,
  insertPointOnContourSegment,
  reverseContour,
  svgPathToContours,
} from '../engine/bezier.ts';
import { formatUnicodeHex } from '../engine/unicodeCatalog.ts';
import { GlyphInspector } from './GlyphInspector.tsx';

type EditorTool = 'select' | 'pen' | 'add-point' | 'rect' | 'ellipse' | 'pan';
type FillMode = 'ghost' | 'outline' | 'solid';

interface GlyphEditorProps {
  project: FontProject;
  style: FontStyleVariant;
  selectedUnicode: number;
  onSelectUnicode: (unicode: number) => void;
  onSelectStyle: (styleId: string) => void;
  onUpdateGlyph: (glyph: GlyphData) => void;
  onJumpToCharMap: () => void;
}

interface SelectionState {
  contourIndex: number;
  pointId: string | null;
}

type DragMode =
  | { kind: 'pan'; startClientX: number; startClientY: number; startPanX: number; startPanY: number }
  | { kind: 'point'; contourIndex: number; pointId: string; moved: boolean }
  | { kind: 'handle'; contourIndex: number; pointId: string; which: 'in' | 'out'; moved: boolean }
  | { kind: 'advance'; startX: number; startAdvance: number }
  | { kind: 'pen-drag'; contourIndex: number; pointId: string }
  | { kind: 'shape'; tool: 'rect' | 'ellipse'; origin: Vec2; current: Vec2; counter: boolean };

function cloneContours(contours: Contour[]): Contour[] {
  return contours.map((c) => ({
    ...c,
    points: c.points.map((p) => ({
      ...p,
      handleIn: p.handleIn ? { ...p.handleIn } : null,
      handleOut: p.handleOut ? { ...p.handleOut } : null,
    })),
  }));
}

export const GlyphEditor: React.FC<GlyphEditorProps> = ({
  project,
  style,
  selectedUnicode,
  onSelectUnicode,
  onSelectStyle,
  onUpdateGlyph,
  onJumpToCharMap,
}) => {
  const glyph: GlyphData = useMemo(() => {
    const existing = style.glyphs[String(selectedUnicode)];
    if (existing) return existing;
    const ch = String.fromCodePoint(selectedUnicode);
    return {
      unicode: selectedUnicode,
      char: ch,
      name: `uni${selectedUnicode.toString(16).toUpperCase().padStart(4, '0')}`,
      advanceWidth: Math.round(project.metrics.unitsPerEm * 0.6),
      leftSideBearing: 0,
      rightSideBearing: 0,
      contours: [],
    };
  }, [style.glyphs, selectedUnicode, project.metrics.unitsPerEm]);

  const [tool, setTool] = useState<EditorTool>('select');
  const [fillMode, setFillMode] = useState<FillMode>('ghost');
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [gridStep, setGridStep] = useState(10);
  const [showGuides, setShowGuides] = useState(true);

  const [zoom, setZoom] = useState(0.55);
  const [pan, setPan] = useState<Vec2>({ x: 180, y: 500 });
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [activePenContourIdx, setActivePenContourIdx] = useState<number | null>(null);
  const [hoverCurveHit, setHoverCurveHit] = useState<{
    contourIndex: number;
    segmentIndex: number;
    t: number;
    point: Vec2;
  } | null>(null);
  const [cursorFont, setCursorFont] = useState<Vec2>({ x: 0, y: 0 });
  const [shapePreview, setShapePreview] = useState<{
    tool: 'rect' | 'ellipse';
    origin: Vec2;
    current: Vec2;
  } | null>(null);

  const [undoStack, setUndoStack] = useState<Contour[][]>([]);
  const [redoStack, setRedoStack] = useState<Contour[][]>([]);
  const [inspectorWidth, setInspectorWidth] = useState(304);
  const resizingInspectorRef = useRef(false);

  const [svgImportOpen, setSvgImportOpen] = useState(false);
  const [svgImportText, setSvgImportText] = useState('');
  const [svgImportFlipY, setSvgImportFlipY] = useState(true);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const preDragContoursRef = useRef<Contour[] | null>(null);
  const glyphRef = useRef(glyph);
  glyphRef.current = glyph;

  useEffect(() => {
    setUndoStack([]);
    setRedoStack([]);
    setSelection(null);
    setActivePenContourIdx(null);
    setHoverCurveHit(null);
  }, [selectedUnicode, style.id, project.id]);

  const fitToView = useCallback(() => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;
    const upm = project.metrics.unitsPerEm || 1000;
    const targetZoom = Math.min(
      (rect.height * 0.65) / upm,
      (rect.width * 0.56) / Math.max(glyphRef.current.advanceWidth, 650)
    );
    const clampedZoom = Math.max(0.22, Math.min(1.4, Number(targetZoom.toFixed(2))));
    setZoom(clampedZoom);
    const contentW = Math.max(glyphRef.current.advanceWidth, 600) * clampedZoom;
    setPan({ x: Math.round((rect.width - contentW) / 2), y: Math.round(rect.height * 0.72) });
  }, [project.metrics.unitsPerEm]);

  useEffect(() => {
    fitToView();
  }, [fitToView, selectedUnicode]);

  const commitContours = useCallback(
    (nextContours: Contour[], pushHistory = true) => {
      const current = glyphRef.current;
      if (pushHistory) {
        setUndoStack((prev) => [...prev.slice(-39), cloneContours(current.contours)]);
        setRedoStack([]);
      }
      const bbox = computeContoursBBox(nextContours);
      const lsb = nextContours.length > 0 ? bbox.xMin : 0;
      const rsb = nextContours.length > 0 ? Math.max(0, current.advanceWidth - bbox.xMax) : 0;
      onUpdateGlyph({
        ...current,
        contours: nextContours,
        leftSideBearing: lsb,
        rightSideBearing: rsb,
        updatedAt: new Date().toISOString(),
      });
    },
    [onUpdateGlyph]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, cloneContours(glyphRef.current.contours)]);
    commitContours(prev, false);
  }, [undoStack, commitContours]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, cloneContours(glyphRef.current.contours)]);
    commitContours(next, false);
  }, [redoStack, commitContours]);

  const fontToScreen = useCallback(
    (pt: Vec2): Vec2 => ({ x: pan.x + pt.x * zoom, y: pan.y - pt.y * zoom }),
    [pan, zoom]
  );

  const clientToFont = useCallback(
    (clientX: number, clientY: number, allowSnap = true): Vec2 => {
      const el = svgRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      let fx = (clientX - rect.left - pan.x) / zoom;
      let fy = (pan.y - (clientY - rect.top)) / zoom;
      if (allowSnap && snapToGrid) {
        fx = Math.round(fx / gridStep) * gridStep;
        fy = Math.round(fy / gridStep) * gridStep;
      } else {
        fx = Math.round(fx);
        fy = Math.round(fy);
      }
      return { x: fx, y: fy };
    },
    [pan, zoom, snapToGrid, gridStep]
  );

  const selectedContour =
    selection !== null ? glyph.contours[selection.contourIndex] ?? null : null;
  const selectedPoint =
    selectedContour && selection?.pointId
      ? selectedContour.points.find((p) => p.id === selection.pointId) ?? null
      : null;

  const handleDeleteSelected = useCallback(() => {
    if (!selection) return;
    const next = cloneContours(glyphRef.current.contours);
    const ctr = next[selection.contourIndex];
    if (!ctr) return;
    if (selection.pointId && ctr.points.length > 1) {
      ctr.points = ctr.points.filter((p) => p.id !== selection.pointId);
      if (ctr.points.length < 3) ctr.closed = false;
      commitContours(next, true);
      setSelection({ contourIndex: selection.contourIndex, pointId: ctr.points[0]?.id ?? null });
    } else {
      next.splice(selection.contourIndex, 1);
      commitContours(next, true);
      setSelection(null);
    }
  }, [selection, commitContours]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
