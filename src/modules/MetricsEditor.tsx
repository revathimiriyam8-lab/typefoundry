import React from 'react';
import type { FontMetrics, FontProject, FontStyleVariant } from '../types/font.ts';
import { contoursToSvgPath } from '../engine/bezier.ts';

interface MetricsEditorProps {
  project: FontProject;
  style: FontStyleVariant;
  onUpdateMetrics: (metrics: FontMetrics) => void;
}

export const MetricsEditor: React.FC<MetricsEditorProps> = ({
  project,
  style,
  onUpdateMetrics,
}) => {
  const m = project.metrics;
  const setField = (key: keyof FontMetrics, val: number) => {
    onUpdateMetrics({ ...m, [key]: Math.round(val) });
  };

  // Render reference word "Hxpfg" with live horizontal metric bands
  const refChars = ['H', 'x', 'p', 'f', 'g', 'O'];
  let cursor = 60;
  const placed = refChars.map((ch) => {
    const g = style.glyphs[String(ch.codePointAt(0))];
    const x = cursor;
    cursor += g ? g.advanceWidth : 520;
    return { ch, g, x };
  });
  const totalW = cursor + 120;
  const topPad = 140;
  const baselineY = m.ascender + topPad;
  const totalH = m.ascender - m.descender + topPad * 2;

  const lines = [
    { label: 'Ascender', y: m.ascender, color: '#D9A9B5', key: 'ascender' as const },
    { label: 'Cap Height', y: m.capHeight, color: '#47334F', key: 'capHeight' as const },
    { label: 'x-Height', y: m.xHeight, color: '#7D608A', key: 'xHeight' as const },
    { label: 'Baseline', y: 0, color: '#29252D', key: null },
    { label: 'Descender', y: m.descender, color: '#D9A9B5', key: 'descender' as const },
  ];

  const totalLineBox = m.ascender - m.descender + m.lineGap;

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
          Vertical Proportions · hhea & OS/2 Table Values
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
          Font Metrics Editor
        </h1>
      </div>

      {/* Live Vertical Metrics Diagram */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
        <svg viewBox={`0 0 ${totalW} ${totalH}`} className="w-full h-72" preserveAspectRatio="xMidYMid meet">
          {/* Em Square subtle band */}
          <rect
            x={40}
            y={baselineY - m.ascender}
            width={totalW - 80}
            height={m.ascender - m.descender}
            fill="#EAE4F5"
            fillOpacity={0.22}
          />

          {/* Reference Glyphs */}
          {placed.map((item) => {
            if (!item.g) return null;
            const d = contoursToSvgPath(item.g.contours, baselineY);
            return (
              <path
                key={item.ch}
                d={d}
                transform={`translate(${item.x}, 0)`}
                fill="currentColor"
                className="text-[#29252D] dark:text-[#F4EFE8]"
                fillOpacity={0.88}
              />
            );
          })}

          {/* Metric Guide Lines */}
          {lines.map((line) => {
            const sy = baselineY - line.y;
            return (
              <g key={line.label}>
                <line
                  x1={20}
                  y1={sy}
                  x2={totalW - 20}
                  y2={sy}
                  stroke={line.color}
                  strokeWidth={line.y === 0 ? 7 : 5}
                  strokeDasharray={line.y === 0 ? undefined : '18 14'}
                />
                <text
                  x={totalW - 28}
                  y={sy - 14}
                  textAnchor="end"
                  fill={line.color}
                  fontSize={46}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {line.label} ({line.y})
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      {/* Numeric Controls Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4 text-xs">
          <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
            Primary Vertical Guides
          </h2>
          {(
            [
              { label: 'Ascender', key: 'ascender', min: 400, max: 2000 },
              { label: 'Cap Height', key: 'capHeight', min: 300, max: 1800 },
              { label: 'x-Height', key: 'xHeight', min: 200, max: 1400 },
              { label: 'Descender', key: 'descender', min: -800, max: -50 },
              { label: 'Line Gap', key: 'lineGap', min: 0, max: 600 },
            ] as const
          ).map((ctrl) => (
            <div key={ctrl.key} className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-medium text-[#29252D] dark:text-[#F4EFE8]">{ctrl.label}</label>
                <input
                  type="number"
                  value={m[ctrl.key]}
                  onChange={(e) => setField(ctrl.key, Number(e.target.value))}
                  className="w-24 px-2 py-1 text-right font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                />
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={5}
                value={m[ctrl.key]}
                onChange={(e) => setField(ctrl.key, Number(e.target.value))}
                className="w-full accent-[#47334F]"
              />
            </div>
          ))}
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4 text-xs">
          <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
            Em Square & Decoration Metrics
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Units Per Em (UPM)</label>
              <select
                value={m.unitsPerEm}
                onChange={(e) => setField('unitsPerEm', Number(e.target.value))}
                className="w-full px-2.5 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
              >
                <option value={1000}>1000 (OTF / CFF)</option>
                <option value={2048}>2048 (TrueType)</option>
                <option value={1024}>1024</option>
              </select>
            </div>
            <div>
              <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Baseline</label>
              <input
                type="text"
                readOnly
                value="0 (Fixed Origin)"
                className="w-full px-2.5 py-2 font-mono rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#655E6B]"
              />
            </div>
            <div>
              <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Underline Position</label>
              <input
                type="number"
                value={m.underlinePosition}
                onChange={(e) => setField('underlinePosition', Number(e.target.value))}
                className="w-full px-2.5 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
              />
            </div>
            <div>
              <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Underline Thickness</label>
              <input
                type="number"
                value={m.underlineThickness}
                onChange={(e) => setField('underlineThickness', Number(e.target.value))}
                className="w-full px-2.5 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
              />
            </div>
          </div>

          <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

          <div className="space-y-2 font-mono tabular-nums text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
            <div className="flex justify-between">
              <span>Ascender + |Descender|</span>
              <span className="text-[#29252D] dark:text-[#F4EFE8]">{m.ascender - m.descender} u</span>
            </div>
            <div className="flex justify-between">
              <span>Default Line Box (incl. Line Gap)</span>
              <span className="text-[#29252D] dark:text-[#F4EFE8]">
                {totalLineBox} u ({(totalLineBox / m.unitsPerEm).toFixed(2)} em)
              </span>
            </div>
            <div className="flex justify-between">
              <span>x-Height / Cap-Height Ratio</span>
              <span className="text-[#29252D] dark:text-[#F4EFE8]">
                {m.capHeight > 0 ? ((m.xHeight / m.capHeight) * 100).toFixed(1) : '0'}%
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
