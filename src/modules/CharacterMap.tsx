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
            <button
              type="submit"
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Open Codepoint</span>
            </button>
          </form>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Segmented Filter */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] overflow-x-auto">
            {(
              [
                ['all', 'All'],
                ['uppercase', 'A–Z'],
                ['lowercase', 'a–z'],
                ['numerals', '0–9'],
                ['punctuation', 'Punctuation'],
                ['extended', 'Extended'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  category === id
                    ? 'bg-white dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] shadow-xs'
                    : 'text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {/* Status Filter */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]">
              {(['all', 'designed', 'missing'] as StatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                    status === st
                      ? 'bg-white dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]'
                      : 'text-[#655E6B] dark:text-[#ABA2B3]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#655E6B]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search char, name, U+…"
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] w-48 focus:outline-none focus:border-[#47334F]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Character Grid */}
      <div className="flex-1 w-full overflow-y-auto px-4 py-5">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#655E6B] dark:text-[#ABA2B3]">
            No Unicode characters match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-2.5">
            {filtered.map((slot) => {
              const glyph = style.glyphs[String(slot.unicode)];
              const hasOutline = Boolean(glyph && (slot.unicode === 32 || glyph.contours.length > 0));
              const isSelected = slot.unicode === selectedUnicode;
              return (
                <button
                  key={slot.unicode}
                  type="button"
                  onClick={() => handleOpenOrAdd(slot.unicode)}
                  className={`group flex flex-col rounded-lg border p-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#EAE4F5] dark:bg-[#362C42] border-[#47334F] dark:border-[#D9A9B5]'
                      : hasOutline
                      ? 'bg-white dark:bg-[#221E27] border-[#E5DFD6] dark:border-[#36303E] hover:border-[#47334F]'
                      : 'bg-[#FAF7F2] dark:bg-[#19161D] border-dashed border-[#E5DFD6] dark:border-[#36303E] hover:border-[#47334F]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                    <span>{slot.unicode.toString(16).toUpperCase().padStart(4, '0')}</span>
                    {!hasOutline && <span className="text-[#D9A9B5]">Empty</span>}
                  </div>

                  <div className="h-14 my-1 flex items-center justify-center text-[#29252D] dark:text-[#F4EFE8]">
                    {glyph && glyph.contours.length > 0 ? (
                      <GlyphSvg
                        contours={glyph.contours}
                        advanceWidth={glyph.advanceWidth}
                        metrics={project.metrics}
                        showGuides
                      />
                    ) : (
                      <span className="text-2xl font-display opacity-25">
                        {slot.char === ' ' ? '␣' : slot.char}
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] truncate text-[#655E6B] dark:text-[#ABA2B3] group-hover:text-[#29252D] dark:group-hover:text-white">
                    {slot.name}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
