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
                        ? 'bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D]'
                        : 'bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]'
                    }`}
                  >
                    {part}
                  </button>
                ))}
              </div>

              <div className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#47334F] dark:text-[#D9A9B5]">
                  {anatomyNotes[selectedPart].title}
                </h2>
                <p className="text-sm text-[#29252D] dark:text-[#F4EFE8] leading-relaxed">
                  {anatomyNotes[selectedPart].body}
                </p>
              </div>
            </>
          )}

          {topic === 'metrics' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Font Metrics & Units Per Em (UPM)
              </h1>
              <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                Every glyph is drawn inside an abstract coordinate grid defined by <strong>Units Per Em</strong> (typically 1000 for OpenType CFF or 2048 for TrueType). The horizontal baseline sits at <span className="font-mono">y = 0</span>. Positive coordinates extend upward toward the x-height, cap height, and ascender; negative coordinates extend downward to the descender.
              </p>
              <div className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] font-mono text-xs space-y-2 tabular-nums">
                <div>Ascender  = +800 u (top of tall lowercase stems & accents)</div>
                <div>CapHeight = +700 u (flat uppercase height such as H, I, E)</div>
                <div>x-Height  = +500 u (flat lowercase height such as x, n, v)</div>
                <div>Baseline  =    0 u (primary reading alignment line)</div>
                <div>Descender = -200 u (bottom of g, j, p, q, y)</div>
              </div>
            </>
          )}

          {topic === 'kerning' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Optical Spacing & Kerning Pairs
              </h1>
              <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                Good spacing begins with balanced Left and Right Side Bearings (LSB/RSB) on every individual glyph — straight vertical stems like <span className="font-mono">H</span> and <span className="font-mono">n</span> require more bearing than round bowls like <span className="font-mono">O</span> and <span className="font-mono">o</span>. Only after individual bearings harmonize should you apply kerning exceptions to diagonal or overhanging pairs such as <span className="font-mono">AV, To, Wa, Yo, LT</span>.
              </p>
            </>
          )}

          {topic === 'unicode' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Unicode Codepoints & OpenType cmap
              </h1>
              <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                Fonts separate visual shapes (glyphs) from text characters (Unicode codepoints) through the <span className="font-mono">cmap</span> table. Basic Latin occupies <span className="font-mono">U+0020</span> (space) through <span className="font-mono">U+007E</span> (~), while Latin-1 Supplement (<span className="font-mono">U+00C0–U+00FF</span>) provides Western European accented characters. Glyph index 0 is always reserved for <span className="font-mono">.notdef</span>.
              </p>
            </>
          )}

          {topic === 'formats' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Font File Formats Compared
              </h1>
              <div className="space-y-3 text-xs">
                {[
                  {
                    name: 'OTF (OpenType CFF)',
                    desc: 'Uses cubic Bézier curves natively (matching the Glyph Editor), standard 1000 UPM grid, full OpenType layout & kerning support.',
                  },
                  {
                    name: 'TTF (TrueType / SFNT)',
                    desc: 'Universal desktop & mobile binary container with SFNT table directory (head, hhea, maxp, OS/2, cmap, hmtx, name, post, kern).',
                  },
                  {
                    name: 'WOFF (Web Open Font Format)',
                    desc: 'W3C webfont container wrapping SFNT tables with zlib compression for fast browser delivery.',
                  },
                  {
                    name: 'UFO (Unified Font Object)',
                    desc: 'Open, human-readable directory/JSON/XML source interchange format favored by independent type foundries for version control.',
                  },
                ].map((f) => (
                  <div key={f.name} className="p-4 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
                    <div className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">{f.name}</div>
                    <p className="mt-1 text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">{f.desc}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {topic === 'typography' && (
            <>
              <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                Typography Craft & Optical Overshoot
              </h1>
              <p className="text-sm text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
                Mathematically identical heights do not appear equal to the human eye. Round bowls (<span className="font-mono">O, C, G, S, o, e</span>) and pointed apexes (<span className="font-mono">A, V, W</span>) must overshoot the baseline and cap/x-height by 10–15 font units so lines of text feel optically level. Horizontal crossbars are also drawn slightly thinner than vertical stems so letters do not appear top-heavy.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
