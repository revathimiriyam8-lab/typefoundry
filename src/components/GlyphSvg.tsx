import React from 'react';
import type { Contour, FontMetrics } from '../types/font.ts';
import { contoursToSvgPath } from '../engine/bezier.ts';

interface GlyphSvgProps {
  contours: Contour[];
  advanceWidth: number;
  metrics: FontMetrics;
  className?: string;
  showGuides?: boolean;
  fill?: string;
  stroke?: string;
}

export const GlyphSvg: React.FC<GlyphSvgProps> = ({
  contours,
  advanceWidth,
  metrics,
  className = 'w-full h-full',
  showGuides = false,
  fill = 'currentColor',
  stroke,
}) => {
  const asc = metrics.ascender || 800;
  const desc = metrics.descender || -200;
  const totalHeight = Math.max(asc - desc, 1000);
  const padX = Math.max(80, Math.round(metrics.unitsPerEm * 0.1));
  const width = Math.max(advanceWidth, Math.round(metrics.unitsPerEm * 0.45));
  const viewWidth = width + padX * 2;
  const viewHeight = totalHeight + 160;
  const topOffset = asc + 80;

  const d = contoursToSvgPath(contours, topOffset);
  const baselineY = topOffset;
  const capY = topOffset - metrics.capHeight;
  const xhY = topOffset - metrics.xHeight;

  return (
    <svg
      viewBox={`${-padX} 0 ${viewWidth} ${viewHeight}`}
      className={className}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {showGuides && (
        <g stroke="currentColor" strokeOpacity={0.14} strokeWidth={8}>
          <line x1={-padX} y1={baselineY} x2={width + padX} y2={baselineY} />
          <line x1={-padX} y1={capY} x2={width + padX} y2={capY} strokeDasharray="18 14" />
          <line x1={-padX} y1={xhY} x2={width + padX} y2={xhY} strokeDasharray="10 14" />
        </g>
      )}
      {d && (
        <path
          d={d}
          fill={fill}
          fillRule="nonzero"
          stroke={stroke}
          strokeWidth={stroke ? 12 : undefined}
        />
      )}
    </svg>
  );
};
