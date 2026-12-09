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
