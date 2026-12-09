import React from 'react';
import { Lock, Unlock, RefreshCw, Trash2 } from 'lucide-react';
import type { BezierPoint, Contour, FontMetrics, GlyphData, PointType } from '../types/font.ts';
import { computeContourSignedArea, computeContoursBBox, contoursToSvgPath } from '../engine/bezier.ts';
import { formatUnicodeHex } from '../engine/unicodeCatalog.ts';

interface GlyphInspectorProps {
  width: number;
  glyph: GlyphData;
  metrics: FontMetrics;
  selectedContourIndex: number | null;
  selectedPoint: BezierPoint | null;
  gridStep: number;
  showGuides: boolean;
  onChangeGridStep: (step: number) => void;
  onToggleGuides: (show: boolean) => void;
  onSelectContour: (contourIndex: number) => void;
  onUpdatePoint: (patch: Partial<BezierPoint>) => void;
  onTogglePointType: (type: PointType) => void;
  onRetractHandles: () => void;
  onDeleteSelectedPoint: () => void;
  onAddStemContour: () => void;
  onToggleContourClosed: (index: number) => void;
  onReverseContour: (index: number) => void;
  onDeleteContour: (index: number) => void;
  onAdvanceWidthChange: (val: number) => void;
  onShiftLSB: (val: number) => void;
}

export const GlyphInspector: React.FC<GlyphInspectorProps> = ({
  width,
  glyph,
  selectedContourIndex,
  selectedPoint,
  gridStep,
  showGuides,
  onChangeGridStep,
  onToggleGuides,
  onSelectContour,
  onUpdatePoint,
  onTogglePointType,
  onRetractHandles,
  onDeleteSelectedPoint,
  onAddStemContour,
  onToggleContourClosed,
  onReverseContour,
  onDeleteContour,
  onAdvanceWidthChange,
  onShiftLSB,
}) => {
  const bbox = computeContoursBBox(glyph.contours);
  const svgPathFontD = contoursToSvgPath(glyph.contours);

  return (
    <aside
      style={{ width }}
      className="shrink-0 overflow-y-auto bg-white dark:bg-[#221E27] p-4 space-y-5 text-xs"
    >
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">Glyph Metrics</h3>
          <span className="font-mono tabular-nums text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
            {glyph.name} · {formatUnicodeHex(glyph.unicode)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Advance</label>
            <input
              type="number"
              value={glyph.advanceWidth}
              onChange={(e) => onAdvanceWidthChange(Number(e.target.value))}
              className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">LSB</label>
            <input
              type="number"
              value={bbox.width > 0 ? bbox.xMin : 0}
              onChange={(e) => onShiftLSB(Number(e.target.value))}
              className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">RSB</label>
            <input
              type="number"
              value={bbox.width > 0 ? glyph.advanceWidth - bbox.xMax : 0}
              onChange={(e) => {
                if (bbox.width > 0) onAdvanceWidthChange(bbox.xMax + Number(e.target.value));
              }}
              className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#655E6B] dark:text-[#ABA2B3] font-mono tabular-nums">
          <span>BBox {bbox.width} × {bbox.height}</span>
          <span>[{bbox.xMin}, {bbox.yMin}] → [{bbox.xMax}, {bbox.yMax}]</span>
        </div>
      </section>

      <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">Anchor Point</h3>
          {selectedPoint && (
            <button type="button" onClick={onDeleteSelectedPoint} className="text-red-600 dark:text-red-400 hover:underline text-[11px]">
              Delete Node
            </button>
          )}
        </div>
        {selectedPoint ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">X Position</label>
                <input
                  type="number"
                  value={selectedPoint.x}
                  onChange={(e) => onUpdatePoint({ x: Math.round(Number(e.target.value)) })}
                  className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Y Position</label>
                <input
                  type="number"
                  value={selectedPoint.y}
                  onChange={(e) => onUpdatePoint({ y: Math.round(Number(e.target.value)) })}
                  className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Continuity</label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]">
                {(['corner', 'smooth', 'symmetric'] as PointType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onTogglePointType(t)}
                    className={`py-1 rounded text-[11px] font-medium capitalize ${
                      selectedPoint.type === t
                        ? 'bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D]'
                        : 'text-[#655E6B] dark:text-[#ABA2B3]'
                    }`}
                  >
                    {t}
