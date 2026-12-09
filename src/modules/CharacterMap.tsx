import React, { useState, useMemo } from 'react';
import { Search, Plus } from 'lucide-react';
import type { FontProject, FontStyleVariant, GlyphData } from '../types/font.ts';
import {
  UNICODE_CATALOG,
  formatUnicodeHex,
  getGlyphNameForUnicode,
} from '../engine/unicodeCatalog.ts';
import { GlyphSvg } from '../components/GlyphSvg.tsx';

interface CharacterMapProps {
  project: FontProject;
  style: FontStyleVariant;
  selectedUnicode: number;
  onSelectAndEditGlyph: (unicode: number) => void;
  onCreateGlyph: (glyph: GlyphData) => void;
}

type CategoryFilter = 'all' | 'uppercase' | 'lowercase' | 'numerals' | 'punctuation' | 'extended';
type StatusFilter = 'all' | 'designed' | 'missing';

export const CharacterMap: React.FC<CharacterMapProps> = ({
  project,
  style,
  selectedUnicode,
  onSelectAndEditGlyph,
  onCreateGlyph,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [customInput, setCustomInput] = useState('');

  const designedCount = useMemo(
    () =>
      Object.values(style.glyphs).filter((g) => g.unicode === 32 || g.contours.length > 0).length,
    [style.glyphs]
  );

  // Merge standard catalog with any extra glyphs already present in the font (e.g. imported fonts)
  const combinedSlots = useMemo(() => {
    const map = new Map<number, (typeof UNICODE_CATALOG)[number]>();
    for (const slot of UNICODE_CATALOG) map.set(slot.unicode, slot);
    for (const g of Object.values(style.glyphs)) {
      if (!map.has(g.unicode)) {
        map.set(g.unicode, {
          unicode: g.unicode,
          char: g.char,
          name: g.name,
          category: 'extended',
        });
      }
    }
    return [...map.values()];
  }, [style.glyphs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedSlots.filter((slot) => {
      if (category !== 'all' && slot.category !== category) return false;
      const existing = style.glyphs[String(slot.unicode)];
      const isDesigned = Boolean(existing && (slot.unicode === 32 || existing.contours.length > 0));
      if (status === 'designed' && !isDesigned) return false;
      if (status === 'missing' && isDesigned) return false;
      if (!q) return true;
      const hex = formatUnicodeHex(slot.unicode).toLowerCase();
      return (
        slot.char.toLowerCase().includes(q) ||
        slot.name.toLowerCase().includes(q) ||
        hex.includes(q)
      );
    });
  }, [combinedSlots, category, status, search, style.glyphs]);

  const handleOpenOrAdd = (unicode: number) => {
    if (!style.glyphs[String(unicode)]) {
      onCreateGlyph({
        unicode,
        char: String.fromCodePoint(unicode),
        name: getGlyphNameForUnicode(unicode),
        advanceWidth: Math.round(project.metrics.unitsPerEm * 0.6),
        leftSideBearing: 0,
        rightSideBearing: 0,
        contours: [],
      });
    }
    onSelectAndEditGlyph(unicode);
  };

  const handleAddCustomUnicode = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = customInput.trim();
    if (!raw) return;
    let code: number | undefined;
    if (/^u\+[0-9a-f]{2,6}$/i.test(raw)) {
      code = parseInt(raw.slice(2), 16);
    } else if (/^0x[0-9a-f]{2,6}$/i.test(raw)) {
      code = parseInt(raw.slice(2), 16);
    } else {
      code = raw.codePointAt(0);
    }
    if (code && code >= 32 && code <= 0x10ffff) {
      handleOpenOrAdd(code);
      setCustomInput('');
    }
  };

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Header & Filter Bar */}
      <div className="shrink-0 px-8 py-6 bg-white dark:bg-[#221E27] border-b border-[#E5DFD6] dark:border-[#36303E] space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] font-mono tabular-nums">
              {project.name} · {style.name} · {designedCount} designed of {combinedSlots.length} mapped slots
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#29252D] dark:text-[#F4EFE8] mt-0.5">
              Unicode Character Map
            </h1>
          </div>

          <form onSubmit={handleAddCustomUnicode} className="flex items-center gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Char or U+00E9"
              className="w-36 px-3 py-1.5 text-xs font-mono rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
