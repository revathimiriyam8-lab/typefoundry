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
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Handle In</label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="number"
                    value={selectedPoint.handleIn?.x ?? 0}
                    onChange={(e) => onUpdatePoint({ handleIn: { x: Math.round(Number(e.target.value)), y: selectedPoint.handleIn?.y ?? 0 } })}
                    className="w-full px-1.5 py-1 font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                  <input
                    type="number"
                    value={selectedPoint.handleIn?.y ?? 0}
                    onChange={(e) => onUpdatePoint({ handleIn: { x: selectedPoint.handleIn?.x ?? 0, y: Math.round(Number(e.target.value)) } })}
                    className="w-full px-1.5 py-1 font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Handle Out</label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="number"
                    value={selectedPoint.handleOut?.x ?? 0}
                    onChange={(e) => onUpdatePoint({ handleOut: { x: Math.round(Number(e.target.value)), y: selectedPoint.handleOut?.y ?? 0 } })}
                    className="w-full px-1.5 py-1 font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                  <input
                    type="number"
                    value={selectedPoint.handleOut?.y ?? 0}
                    onChange={(e) => onUpdatePoint({ handleOut: { x: selectedPoint.handleOut?.x ?? 0, y: Math.round(Number(e.target.value)) } })}
                    className="w-full px-1.5 py-1 font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetractHandles}
              className="w-full py-1.5 rounded-md border border-[#E5DFD6] dark:border-[#36303E] text-[#655E6B] dark:text-[#ABA2B3] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632]"
            >
              Retract Bézier Handles
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
            Select any anchor point on the canvas to edit coordinates, Bézier handles, or continuity.
          </p>
        )}
      </section>

      <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

      <section>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">Contours ({glyph.contours.length})</h3>
          <button type="button" onClick={onAddStemContour} className="text-[11px] text-[#47334F] dark:text-[#D9A9B5] hover:underline font-medium">
            + Add Stem
          </button>
        </div>
        {glyph.contours.length === 0 ? (
          <div className="p-3 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
            No outlines yet. Draw using Pen, Rectangle, or Ellipse, or import SVG paths.
          </div>
        ) : (
          <div className="space-y-1.5">
            {glyph.contours.map((ctr: Contour, idx: number) => {
              const winding = computeContourSignedArea(ctr) <= 0 ? 'CW Outer' : 'CCW Counter';
              const active = selectedContourIndex === idx;
              return (
                <div
                  key={ctr.id}
                  onClick={() => onSelectContour(idx)}
                  className={`flex items-center justify-between px-2.5 py-2 rounded-lg border cursor-pointer ${
                    active
                      ? 'bg-[#EAE4F5] dark:bg-[#362C42] border-[#47334F]/40'
                      : 'bg-[#FAF7F2] dark:bg-[#19161D] border-[#E5DFD6] dark:border-[#36303E]'
                  }`}
                >
                  <div>
                    <div className="font-medium text-[#29252D] dark:text-[#F4EFE8]">Contour {idx + 1}</div>
                    <div className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3] font-mono tabular-nums">
                      {ctr.points.length} pts · {ctr.closed ? 'Closed' : 'Open'} · {winding}
                    </div>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => onToggleContourClosed(idx)} title="Toggle Closed" className="p-1 rounded hover:bg-white/60 dark:hover:bg-[#221E27]">
                      {ctr.closed ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5 text-[#D9A9B5]" />}
                    </button>
                    <button type="button" onClick={() => onReverseContour(idx)} title="Reverse Winding" className="p-1 rounded hover:bg-white/60 dark:hover:bg-[#221E27]">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => onDeleteContour(idx)} title="Delete Contour" className="p-1 rounded hover:bg-white/60 dark:hover:bg-[#221E27] text-red-600 dark:text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

      <section>
        <h3 className="font-semibold text-[#29252D] dark:text-[#F4EFE8] mb-2">Canvas Settings</h3>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[#655E6B] dark:text-[#ABA2B3]">Snap Step</span>
          <select
            value={gridStep}
            onChange={(e) => onChangeGridStep(Number(e.target.value))}
            className="px-2 py-1 font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          >
            <option value={1}>1u</option>
            <option value={5}>5u</option>
            <option value={10}>10u</option>
            <option value={25}>25u</option>
            <option value={50}>50u</option>
          </select>
        </div>
        <label className="flex items-center justify-between cursor-pointer py-1">
          <span className="text-[#655E6B] dark:text-[#ABA2B3]">Show Metric Guides</span>
          <input type="checkbox" checked={showGuides} onChange={(e) => onToggleGuides(e.target.checked)} className="accent-[#47334F]" />
        </label>
      </section>

      <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

      <section>
        <div className="flex items-center justify-between mb-1.5">
          <h3 className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">SVG Path Data</h3>
          <button type="button" onClick={() => navigator.clipboard?.writeText(svgPathFontD)} className="text-[11px] text-[#47334F] dark:text-[#D9A9B5] hover:underline">
            Copy d
          </button>
        </div>
        <textarea
          readOnly
          rows={4}
          value={svgPathFontD || 'Empty glyph'}
          className="w-full p-2 font-mono text-[10px] leading-relaxed rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#655E6B] dark:text-[#ABA2B3] resize-none"
        />
      </section>
    </aside>
  );
};
