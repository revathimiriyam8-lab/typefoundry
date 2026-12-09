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

