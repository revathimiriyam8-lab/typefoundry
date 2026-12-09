import React, { useState, useRef } from 'react';
import { evalCubicBezier, splitCubicBezier } from '../engine/bezier.ts';

type DocTopic =
  | 'bezier'
  | 'anatomy'
  | 'metrics'
  | 'kerning'
  | 'unicode'
  | 'formats'
  | 'typography';

const TOPICS: Array<{ id: DocTopic; title: string }> = [
  { id: 'bezier', title: 'Cubic Bézier Curves' },
  { id: 'anatomy', title: 'Glyph Anatomy' },
  { id: 'metrics', title: 'Font Metrics & UPM' },
  { id: 'kerning', title: 'Spacing & Kerning' },
  { id: 'unicode', title: 'Unicode Mapping' },
  { id: 'formats', title: 'Font Formats' },
  { id: 'typography', title: 'Typography Principles' },
];

export const Documentation: React.FC = () => {
  const [topic, setTopic] = useState<DocTopic>('bezier');

  // Interactive Cubic Bézier Playground state
  const [pts, setPts] = useState([
    { x: 60, y: 240 },
    { x: 140, y: 50 },
    { x: 420, y: 50 },
    { x: 500, y: 240 },
  ]);
  const [tParam, setTParam] = useState(0.5);
  const draggingIdx = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Interactive Anatomy selection
  const [selectedPart, setSelectedPart] = useState<'stem' | 'bowl' | 'counter' | 'terminal' | 'ascender'>('bowl');

  const split = splitCubicBezier(pts[0], pts[1], pts[2], pts[3], tParam);
  const evalPt = evalCubicBezier(pts[0], pts[1], pts[2], pts[3], tParam);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingIdx.current === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(20, Math.min(540, Math.round(((e.clientX - rect.left) / rect.width) * 560)));
    const y = Math.max(20, Math.min(280, Math.round(((e.clientY - rect.top) / rect.height) * 300)));
    setPts((prev) => prev.map((p, idx) => (idx === draggingIdx.current ? { x, y } : p)));
  };

  const anatomyNotes: Record<typeof selectedPart, { title: string; body: string }> = {
    stem: {
      title: 'Vertical Stem',
      body: 'The primary vertical stroke of a letterform. Consistent stem widths establish the perceived weight (e.g. 88u in Regular vs 136u in Bold) across an entire typeface.',
    },
    bowl: {
      title: 'Bowl & Outer Curve',
      body: 'The curved enclosing stroke of letters like b, d, p, q, B, and O. In OpenType CFF/TrueType outlines, outer bowls wind Clockwise (CW) to define positive ink.',
    },
    counter: {
      title: 'Inner Counter (Negative Space)',
      body: 'The enclosed interior white space inside letters like o, a, e, and B. Counters must wind Counter-Clockwise (CCW) so rasterizers subtract them cleanly from the outer contour.',
    },
    terminal: {
      title: 'Terminal & Serif',
      body: 'The end of a stroke without or with a structural flare. Bracketed serifs reinforce the baseline horizontally for continuous reading flow.',
    },
    ascender: {
      title: 'Ascender & Descender Zones',
      body: 'Portions of lowercase letters (b, d, h, l) rising above x-height or falling below baseline (g, p, q, y). Often ascenders sit slightly taller than Cap Height for optical balance.',
    },
  };

  return (
    <div className="h-full flex min-h-0 overflow-hidden">
      {/* Left Topic Menu */}
      <aside className="w-56 shrink-0 overflow-y-auto p-4 bg-white dark:bg-[#221E27] border-r border-[#E5DFD6] dark:border-[#36303E] space-y-1">
        <div className="px-2.5 pb-2 text-xs font-semibold text-[#655E6B] dark:text-[#ABA2B3]">
          Type Engineering Guide
        </div>
        {TOPICS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTopic(item.id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              topic === item.id
                ? 'bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]'
                : 'text-[#655E6B] dark:text-[#ABA2B3] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632]'
            }`}
          >
            {item.title}
          </button>
        ))}
      </aside>

      {/* Main Article Area */}
      <div className="flex-1 w-full overflow-y-auto px-4 py-5">
        <div className="w-full space-y-6">
          {topic === 'bezier' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Cubic Bézier Curves & de Casteljau Subdivision
              </h1>
              <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                OpenType CFF (.otf) outlines define curves with four points: two on-curve anchors (P₀, P₃) and two off-curve control handles (P₁, P₂). Drag the four nodes below and move the parameter <span className="font-mono">t</span> slider to see exact de Casteljau subdivision — the same algorithm TypeFoundry uses when you split a segment with the Add Node tool.
              </p>

              <div className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4">
                <svg
                  ref={svgRef}
                  viewBox="0 0 560 300"
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={() => {
                    draggingIdx.current = null;
                  }}
                  onPointerLeave={() => {
                    draggingIdx.current = null;
                  }}
                  className="w-full h-64 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] touch-none select-none"
                >
                  {/* Control Polygon */}
                  <polyline
                    points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke="#D9A9B5"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                  {/* de Casteljau Intermediate Segment */}
                  <line
                    x1={split.left[2].x}
                    y1={split.left[2].y}
                    x2={split.right[1].x}
                    y2={split.right[1].y}
                    stroke="#47334F"
                    strokeOpacity={0.45}
                    strokeWidth={1.5}
                  />
                  {/* Main Cubic Curve */}
                  <path
                    d={`M ${pts[0].x} ${pts[0].y} C ${pts[1].x} ${pts[1].y} ${pts[2].x} ${pts[2].y} ${pts[3].x} ${pts[3].y}`}
                    fill="none"
                    stroke="#47334F"
                    strokeWidth={3}
                  />
                  {/* Evaluated point B(t) */}
                  <circle cx={evalPt.x} cy={evalPt.y} r={6} fill="#D9A9B5" stroke="#47334F" strokeWidth={2} />

                  {/* Draggable Control Points */}
                  {pts.map((p, idx) => (
                    <g
                      key={idx}
                      className="cursor-move"
                      onPointerDown={() => {
                        draggingIdx.current = idx;
                      }}
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={idx === 0 || idx === 3 ? 7 : 6}
                        fill={idx === 0 || idx === 3 ? '#47334F' : '#FFFFFF'}
                        stroke="#47334F"
                        strokeWidth={2}
                      />
                      <text
                        x={p.x + 10}
                        y={p.y - 8}
                        fontSize={11}
                        fill="#47334F"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        P{idx} ({p.x},{p.y})
                      </text>
                    </g>
                  ))}
                </svg>

                <div className="flex items-center justify-between gap-4 text-xs">
                  <label className="flex items-center gap-3 flex-1">
                    <span className="font-mono whitespace-nowrap">t = {tParam.toFixed(2)}</span>
                    <input
                      type="range"
                      min={0.05}
                      max={0.95}
                      step={0.01}
                      value={tParam}
                      onChange={(e) => setTParam(Number(e.target.value))}
                      className="flex-1 accent-[#47334F]"
                    />
                  </label>
                  <span className="font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                    B(t) = ({Math.round(evalPt.x)}, {Math.round(evalPt.y)})
                  </span>
                </div>
              </div>
            </>
          )}

          {topic === 'anatomy' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Glyph Anatomy & Contour Winding
              </h1>
              <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                Select any anatomical region below to inspect how structural strokes, counters, and contour winding rules interact in production fonts.
              </p>

              <div className="flex flex-wrap gap-2">
                {(['stem', 'bowl', 'counter', 'terminal', 'ascender'] as const).map((part) => (
                  <button
                    key={part}
                    type="button"
                    onClick={() => setSelectedPart(part)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize ${
                      selectedPart === part
