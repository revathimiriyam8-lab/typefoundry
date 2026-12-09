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
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      if (e.key === 'Escape' || e.key === 'Enter') {
        setActivePenContourIdx(null);
        return;
      }
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'v') setTool('select');
        else if (k === 'p') setTool('pen');
        else if (k === 'a') setTool('add-point');
        else if (k === 'r') setTool('rect');
        else if (k === 'o') setTool('ellipse');
        else if (k === 'h') setTool('pan');
        else if (selection?.pointId && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = k === 'arrowleft' ? -step : k === 'arrowright' ? step : 0;
          const dy = k === 'arrowup' ? step : k === 'arrowdown' ? -step : 0;
          const next = cloneContours(glyphRef.current.contours);
          const pt = next[selection.contourIndex]?.points.find((p) => p.id === selection.pointId);
          if (pt) {
            pt.x += dx;
            pt.y += dy;
            commitContours(next, true);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDeleteSelected, selection, commitContours]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!resizingInspectorRef.current) return;
      setInspectorWidth(Math.max(250, Math.min(440, window.innerWidth - e.clientX)));
    };
    const onUp = () => {
      resizingInspectorRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const nextZoom = Math.max(0.15, Math.min(2.8, zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
    const fx = (mx - pan.x) / zoom;
    const fy = (pan.y - my) / zoom;
    setZoom(nextZoom);
    setPan({ x: mx - fx * nextZoom, y: my + fy * nextZoom });
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || tool === 'pan') {
      dragRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      };
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0) return;

    const pt = clientToFont(e.clientX, e.clientY, true);

    if (tool === 'add-point') {
      const hit = findNearestSegmentHit(
        glyph.contours,
        clientToFont(e.clientX, e.clientY, false),
        22 / zoom
      );
      if (hit) {
        const next = cloneContours(glyph.contours);
        const { contour, insertedPointId } = insertPointOnContourSegment(
          next[hit.contourIndex],
          hit.segmentIndex,
          hit.t
        );
        next[hit.contourIndex] = contour;
        commitContours(next, true);
        setSelection({ contourIndex: hit.contourIndex, pointId: insertedPointId });
        setTool('select');
      }
      return;
    }

    if (tool === 'rect' || tool === 'ellipse') {
      dragRef.current = { kind: 'shape', tool, origin: pt, current: pt, counter: e.shiftKey };
      setShapePreview({ tool, origin: pt, current: pt });
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'pen') {
      const next = cloneContours(glyph.contours);
      if (activePenContourIdx !== null && next[activePenContourIdx]) {
        const ctr = next[activePenContourIdx];
        const first = ctr.points[0];
        if (first && ctr.points.length >= 2 && Math.hypot(first.x - pt.x, first.y - pt.y) <= 18 / zoom) {
          ctr.closed = true;
          commitContours(next, true);
          setActivePenContourIdx(null);
          setSelection({ contourIndex: activePenContourIdx, pointId: first.id });
          return;
        }
        const newPtId = createId('pt');
        ctr.points.push({ id: newPtId, x: pt.x, y: pt.y, type: 'corner', handleIn: null, handleOut: null });
        preDragContoursRef.current = cloneContours(glyph.contours);
        commitContours(next, false);
        setSelection({ contourIndex: activePenContourIdx, pointId: newPtId });
        dragRef.current = { kind: 'pen-drag', contourIndex: activePenContourIdx, pointId: newPtId };
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
        return;
      }

      const newPtId = createId('pt');
      const newIdx = next.length;
      next.push({
        id: createId('ctr'),
        closed: false,
        points: [{ id: newPtId, x: pt.x, y: pt.y, type: 'corner', handleIn: null, handleOut: null }],
      });
      preDragContoursRef.current = cloneContours(glyph.contours);
      commitContours(next, false);
      setActivePenContourIdx(newIdx);
      setSelection({ contourIndex: newIdx, pointId: newPtId });
      dragRef.current = { kind: 'pen-drag', contourIndex: newIdx, pointId: newPtId };
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'select') setSelection(null);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rawPt = clientToFont(e.clientX, e.clientY, false);
    setCursorFont(rawPt);

    if (tool === 'add-point' && !dragRef.current) {
      setHoverCurveHit(findNearestSegmentHit(glyph.contours, rawPt, 24 / zoom));
    } else if (hoverCurveHit) {
      setHoverCurveHit(null);
    }

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      setPan({
        x: drag.startPanX + (e.clientX - drag.startClientX),
        y: drag.startPanY + (e.clientY - drag.startClientY),
      });
      return;
    }

    const pt = clientToFont(e.clientX, e.clientY, true);

    if (drag.kind === 'shape') {
      drag.current = pt;
      setShapePreview({ tool: drag.tool, origin: drag.origin, current: pt });
      return;
    }

    if (drag.kind === 'advance') {
      const dxFont = (e.clientX - drag.startX) / zoom;
      const step = snapToGrid ? gridStep : 1;
      const nextAdv = Math.max(80, Math.round((drag.startAdvance + dxFont) / step) * step);
      const bbox = computeContoursBBox(glyphRef.current.contours);
      onUpdateGlyph({
        ...glyphRef.current,
        advanceWidth: nextAdv,
        rightSideBearing: glyphRef.current.contours.length > 0 ? Math.max(0, nextAdv - bbox.xMax) : 0,
      });
      return;
    }

    if (drag.kind === 'point') {
      drag.moved = true;
      const next = cloneContours(glyphRef.current.contours);
      const target = next[drag.contourIndex]?.points.find((p) => p.id === drag.pointId);
      if (target) {
        target.x = pt.x;
        target.y = pt.y;
        commitContours(next, false);
      }
      return;
    }

    if (drag.kind === 'handle') {
      drag.moved = true;
      const next = cloneContours(glyphRef.current.contours);
      const target = next[drag.contourIndex]?.points.find((p) => p.id === drag.pointId);
      if (target) {
        const dx = pt.x - target.x;
        const dy = pt.y - target.y;
        if (drag.which === 'in') {
          target.handleIn = { x: dx, y: dy };
          if (target.type === 'symmetric') {
            target.handleOut = { x: -dx, y: -dy };
          } else if (target.type === 'smooth' && target.handleOut) {
            const lenOut = Math.hypot(target.handleOut.x, target.handleOut.y);
            const lenIn = Math.hypot(dx, dy) || 1;
            target.handleOut = { x: Math.round((-dx / lenIn) * lenOut), y: Math.round((-dy / lenIn) * lenOut) };
          }
        } else {
          target.handleOut = { x: dx, y: dy };
          if (target.type === 'symmetric') {
            target.handleIn = { x: -dx, y: -dy };
          } else if (target.type === 'smooth' && target.handleIn) {
            const lenIn = Math.hypot(target.handleIn.x, target.handleIn.y);
            const lenOut = Math.hypot(dx, dy) || 1;
            target.handleIn = { x: Math.round((-dx / lenOut) * lenIn), y: Math.round((-dy / lenOut) * lenIn) };
          }
        }
        commitContours(next, false);
      }
      return;
    }

    if (drag.kind === 'pen-drag') {
      const next = cloneContours(glyphRef.current.contours);
      const target = next[drag.contourIndex]?.points.find((p) => p.id === drag.pointId);
      if (target) {
        const dx = pt.x - target.x;
        const dy = pt.y - target.y;
        if (Math.hypot(dx, dy) > 8) {
          target.type = 'symmetric';
          target.handleOut = { x: dx, y: dy };
          target.handleIn = { x: -dx, y: -dy };
          commitContours(next, false);
        }
      }
    }
  };
