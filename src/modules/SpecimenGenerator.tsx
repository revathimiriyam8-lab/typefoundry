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
