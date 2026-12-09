import React, { useState } from 'react';
import { Download, Printer, FileCode } from 'lucide-react';
import type { FontProject, FontStyleVariant } from '../types/font.ts';
import { contoursToSvgPath } from '../engine/bezier.ts';

interface SpecimenGeneratorProps {
  project: FontProject;
  style: FontStyleVariant;
  liveFontFamily: string;
}

export const SpecimenGenerator: React.FC<SpecimenGeneratorProps> = ({
  project,
  style,
  liveFontFamily,
}) => {
  const [headline, setHeadline] = useState(`${project.name} ${style.name}`);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const sortedGlyphs = Object.values(style.glyphs)
    .filter((g) => g.unicode > 32 && g.contours.length > 0)
    .sort((a, b) => a.unicode - b.unicode);

  const waterfallRows = [
    { pt: 64, text: 'AVATAR Form & Rhythm 2026' },
    { pt: 44, text: 'Sphinx of black quartz, judge my vow.' },
    { pt: 30, text: 'Pack my box with five dozen liquor jugs. 0123456789' },
    { pt: 20, text: 'Hamburgefonstiv — optical bearings, cubic Bézier tension & kerning pairs.' },
    { pt: 14, text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 !?&().,:;-' },
  ];

  /** Render crisp high-DPI PNG specimen sheet on HTML5 Canvas using the live compiled font! */
  const handleExportPng = () => {
    const canvas = document.createElement('canvas');
    const w = 1600;
    const h = 2100;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm ivory sheet background
    ctx.fillStyle = '#FAF7F2';
    ctx.fillRect(0, 0, w, h);

    // Subtle hairline border
    ctx.strokeStyle = '#E5DFD6';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, w - 112, h - 112);

    // Header metadata
    ctx.fillStyle = '#655E6B';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText(
      `TYPE SPECIMEN  ·  ${project.foundry.toUpperCase()}  ·  VERSION ${project.version}`,
      110,
      130
    );

    // Giant Display Headline in the user's actual compiled font
    ctx.fillStyle = '#47334F';
    ctx.font = `normal 118px "${liveFontFamily}", serif`;
    ctx.fillText(headline, 110, 275, w - 220);

    ctx.fillStyle = '#655E6B';
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Designer: ${project.designer}   ·   Style: ${style.name} (${style.weightClass})   ·   UPM: ${project.metrics.unitsPerEm}   ·   Glyphs: ${sortedGlyphs.length}`,
      110,
      335
    );

    ctx.strokeStyle = '#D9A9B5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(110, 375);
    ctx.lineTo(w - 110, 375);
    ctx.stroke();

    // Multi-size waterfall
    let y = 470;
    for (const row of waterfallRows) {
      ctx.fillStyle = '#655E6B';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText(`${row.pt}px`, 110, y - row.pt - 8);

      ctx.fillStyle = '#29252D';
      ctx.font = `normal ${row.pt * 1.15}px "${liveFontFamily}", serif`;
      ctx.fillText(row.text, 110, y, w - 220);
      y += Math.round(row.pt * 1.9 + 44);
    }

    // Character Coverage Grid
    ctx.strokeStyle = '#E5DFD6';
    ctx.beginPath();
    ctx.moveTo(110, y);
    ctx.lineTo(w - 110, y);
    ctx.stroke();

    y += 55;
    ctx.fillStyle = '#47334F';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Character Set Coverage (${sortedGlyphs.length} glyphs)`, 110, y);

    y += 70;
    ctx.fillStyle = '#29252D';
    ctx.font = `normal 44px "${liveFontFamily}", serif`;
    const cols = 14;
    const cellW = (w - 220) / cols;
    const cellH = 74;
    sortedGlyphs.slice(0, 98).forEach((g, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      if (y + row * cellH < h - 100) {
        ctx.fillText(g.char, 110 + col * cellW, y + row * cellH);
      }
    });

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.slug}-${style.name.toLowerCase()}-specimen.png`;
    a.click();
    setExportMessage(`Exported high-resolution PNG specimen (${w}×${h}).`);
  };

  /** Export crisp Vector SVG specimen sheet containing real vector paths of every designed glyph! */
  const handleExportSvg = () => {
    const cols = 10;
    const cellSize = 110;
    const rows = Math.max(1, Math.ceil(sortedGlyphs.length / cols));
    const width = 1200;
    const height = 220 + rows * cellSize;
    const asc = project.metrics.ascender || 800;
    const scale = 72 / (project.metrics.unitsPerEm || 1000);

    const glyphEls = sortedGlyphs.map((g, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const tx = 60 + col * cellSize;
      const ty = 170 + row * cellSize;
      const d = contoursToSvgPath(g.contours, asc);
      return `<g transform="translate(${tx}, ${ty}) scale(${scale.toFixed(4)})"><path d="${d}" fill="#29252D" /></g>`;
    });

    const svg = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
      `  <rect width="100%" height="100%" fill="#FAF7F2" />`,
      `  <text x="60" y="72" font-family="Georgia, serif" font-size="36" fill="#47334F">${project.name} — ${style.name}</text>`,
      `  <text x="60" y="106" font-family="monospace" font-size="14" fill="#655E6B">${project.foundry} · Designer: ${project.designer} · ${sortedGlyphs.length} vector glyphs · UPM ${project.metrics.unitsPerEm}</text>`,
      `  <line x1="60" y1="128" x2="${width - 60}" y2="128" stroke="#D9A9B5" stroke-width="1.5" />`,
      ...glyphEls,
      `</svg>`,
    ].join('\n');

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.slug}-${style.name.toLowerCase()}-specimen.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportMessage('Exported vector SVG specimen sheet.');
  };

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Typeface Proof Sheet & High-DPI Export
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Font Specimen Generator
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportPng}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PNG</span>
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] whitespace-nowrap"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="no-print px-4 py-2.5 rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-xs text-[#47334F] dark:text-[#F4EFE8]">
          {exportMessage}
        </div>
      )}

      {/* Printable Specimen Sheet */}
      <article className="p-10 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-10">
        {/* Top Masthead */}
        <header className="pb-6 border-b border-[#E5DFD6] dark:border-[#36303E] space-y-3">
          <div className="flex flex-wrap items-center justify-between text-xs font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
            <span>{project.foundry} · Type Specimen Sheet</span>
            <span>
              v{project.version} · UPM {project.metrics.unitsPerEm} · {sortedGlyphs.length} glyphs
            </span>
          </div>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            style={{ fontFamily: `"${liveFontFamily}", serif` }}
            className="w-full text-6xl bg-transparent text-[#47334F] dark:text-[#F4EFE8] focus:outline-none leading-tight"
          />
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">
            Designer: {project.designer} · Style: {style.name} ({style.weightClass}) · License: {project.license}
          </p>
        </header>

        {/* Multi-Size Waterfall */}
        <section className="space-y-6">
          <h2 className="text-xs font-semibold text-[#655E6B] dark:text-[#ABA2B3]">
            Optical Size Waterfall
          </h2>
          {waterfallRows.map((row) => (
            <div key={row.pt} className="space-y-1">
              <div className="text-[11px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                {row.pt}px
              </div>
              <div
                style={{ fontFamily: `"${liveFontFamily}", serif`, fontSize: `${row.pt}px` }}
                className="leading-tight text-[#29252D] dark:text-[#F4EFE8] break-words"
              >
                {row.text}
              </div>
            </div>
          ))}
        </section>

        {/* Full Character Coverage */}
        <section className="pt-6 border-t border-[#E5DFD6] dark:border-[#36303E] space-y-4">
          <h2 className="text-xs font-semibold text-[#655E6B] dark:text-[#ABA2B3]">
            Character Coverage ({sortedGlyphs.length} Designed Glyphs)
          </h2>
          <div className="grid grid-cols-8 sm:grid-cols-12 md:grid-cols-16 gap-1.5">
            {sortedGlyphs.map((g) => (
              <div
                key={g.unicode}
                className="aspect-square rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] flex flex-col items-center justify-center p-1"
              >
                <span
                  style={{ fontFamily: `"${liveFontFamily}", serif` }}
                  className="text-2xl leading-none text-[#29252D] dark:text-[#F4EFE8]"
                >
                  {g.char}
                </span>
                <span className="mt-1 text-[9px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                  {g.unicode.toString(16).toUpperCase().padStart(4, '0')}
                </span>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
};
