import React, { useState, useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { FontProject, FontStyleVariant, GlyphData, KerningPair } from '../types/font.ts';
import { computeContoursBBox, contoursToSvgPath, createId } from '../engine/bezier.ts';

interface SpacingKerningProps {
  project: FontProject;
  style: FontStyleVariant;
  onUpdateGlyph: (glyph: GlyphData) => void;
  onUpdateKerning: (kerning: KerningPair[]) => void;
}

const SAMPLE_STRINGS = [
  'AVATAR To Wa Yo',
  'HHnHH OOnOO',
  'TYPOGRAPHY 2026',
  'Wave Form & Light',
];

export const SpacingKerning: React.FC<SpacingKerningProps> = ({
  project,
  style,
  onUpdateGlyph,
  onUpdateKerning,
}) => {
  const [sampleText, setSampleText] = useState('AVATAR To Wa Yo');
  const [kerningEnabled, setKerningEnabled] = useState(true);
  const [showMetricsOverlay, setShowMetricsOverlay] = useState(true);
  const [selectedCharIndex, setSelectedCharIndex] = useState<number>(0);

  const [newLeft, setNewLeft] = useState('A');
  const [newRight, setNewRight] = useState('V');
  const [newValue, setNewValue] = useState(-60);

  const kernMap = useMemo(() => {
    const map = new Map<string, KerningPair>();
    for (const k of style.kerning) {
      map.set(`${k.left}|${k.right}`, k);
    }
    return map;
  }, [style.kerning]);

  // Lay out string in font units
  const layout = useMemo(() => {
    const chars = [...sampleText];
    const items: Array<{
      index: number;
      char: string;
      glyph: GlyphData | null;
      x: number;
      advance: number;
      kernAfter: number;
    }> = [];
    let cursor = 0;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const nextCh = chars[i + 1];
      const glyph = style.glyphs[String(ch.codePointAt(0))] || null;
      const advance = glyph ? glyph.advanceWidth : Math.round(project.metrics.unitsPerEm * 0.45);
      const pair = nextCh ? kernMap.get(`${ch}|${nextCh}`) : undefined;
      const kernAfter = kerningEnabled && pair ? pair.value : 0;

      items.push({ index: i, char: ch, glyph, x: cursor, advance, kernAfter });
      cursor += advance + kernAfter;
    }

    return { items, totalWidth: Math.max(cursor, 800) };
  }, [sampleText, style.glyphs, kernMap, kerningEnabled, project.metrics.unitsPerEm]);

  const activeItem = layout.items[selectedCharIndex] || layout.items[0];
  const nextItem = activeItem ? layout.items[activeItem.index + 1] : undefined;
  const activeGlyph = activeItem?.glyph || null;
  const activeBBox = activeGlyph ? computeContoursBBox(activeGlyph.contours) : null;

  const activePairKey = activeItem && nextItem ? `${activeItem.char}|${nextItem.char}` : null;
  const activePair = activePairKey ? kernMap.get(activePairKey) : undefined;

  const setPairValue = (left: string, right: string, val: number) => {
    const rounded = Math.round(val);
    const existing = style.kerning.find((k) => k.left === left && k.right === right);
    if (existing) {
      if (rounded === 0) {
        onUpdateKerning(style.kerning.filter((k) => k.id !== existing.id));
      } else {
        onUpdateKerning(
          style.kerning.map((k) => (k.id === existing.id ? { ...k, value: rounded } : k))
        );
      }
    } else if (rounded !== 0) {
      onUpdateKerning([
        { id: createId('kern'), left, right, value: rounded },
        ...style.kerning,
      ]);
    }
  };

  const handleAdjustLSB = (desiredLsb: number) => {
    if (!activeGlyph || !activeBBox || activeGlyph.contours.length === 0) return;
    const delta = Math.round(desiredLsb) - activeBBox.xMin;
    if (delta === 0) return;
    const nextContours = activeGlyph.contours.map((c) => ({
      ...c,
      points: c.points.map((p) => ({ ...p, x: p.x + delta })),
    }));
    const newAdv = Math.max(80, activeGlyph.advanceWidth + delta);
    onUpdateGlyph({
      ...activeGlyph,
      advanceWidth: newAdv,
      leftSideBearing: Math.round(desiredLsb),
      rightSideBearing: Math.max(0, newAdv - (activeBBox.xMax + delta)),
      contours: nextContours,
    });
  };

  const handleAdjustRSB = (desiredRsb: number) => {
    if (!activeGlyph || !activeBBox) return;
    const nextAdv = Math.max(80, activeBBox.xMax + Math.round(desiredRsb));
    onUpdateGlyph({
      ...activeGlyph,
      advanceWidth: nextAdv,
      rightSideBearing: Math.round(desiredRsb),
    });
  };

  const handleAdjustAdvance = (adv: number) => {
    if (!activeGlyph) return;
    const nextAdv = Math.max(80, Math.round(adv));
    onUpdateGlyph({
      ...activeGlyph,
      advanceWidth: nextAdv,
      rightSideBearing: activeBBox ? Math.max(0, nextAdv - activeBBox.xMax) : 0,
    });
  };

  const asc = project.metrics.ascender || 800;
  const desc = project.metrics.descender || -200;
  const viewH = asc - desc + 240;
  const baselineY = asc + 120;

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Side Bearings, Advance Widths & OpenType Kerning Pairs
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Spacing & Kerning Studio
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={kerningEnabled}
              onChange={(e) => setKerningEnabled(e.target.checked)}
              className="accent-[#47334F]"
            />
            <span>Apply Kerning</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showMetricsOverlay}
              onChange={(e) => setShowMetricsOverlay(e.target.checked)}
              className="accent-[#47334F]"
            />
            <span>Bearing Boxes</span>
          </label>
        </div>
      </div>

      {/* Interactive Proof String Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={sampleText}
          onChange={(e) => {
            setSampleText(e.target.value);
            setSelectedCharIndex(0);
          }}
          className="flex-1 min-w-[240px] px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
          placeholder="Type test pairs (e.g. AVATAR To Wa)…"
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          {SAMPLE_STRINGS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setSampleText(preset);
                setSelectedCharIndex(0);
              }}
              className="px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] hover:bg-[#EAE4F5] dark:hover:bg-[#362C42] text-[#655E6B] dark:text-[#ABA2B3]"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Live Vector Typesetting Visualization */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] overflow-x-auto">
        <svg
          viewBox={`-80 0 ${layout.totalWidth + 160} ${viewH}`}
          className="w-full min-w-[680px] h-52 select-none"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Baseline & Cap Line */}
          <line x1={-80} y1={baselineY} x2={layout.totalWidth + 80} y2={baselineY} stroke="#47334F" strokeOpacity={0.3} strokeWidth={5} />
          <line x1={-80} y1={baselineY - project.metrics.capHeight} x2={layout.totalWidth + 80} y2={baselineY - project.metrics.capHeight} stroke="#47334F" strokeOpacity={0.14} strokeWidth={4} strokeDasharray="16 14" />

          {layout.items.map((item) => {
            const isSel = item.index === selectedCharIndex;
            const d = item.glyph ? contoursToSvgPath(item.glyph.contours, baselineY) : '';
            return (
              <g
                key={`${item.index}-${item.char}`}
                transform={`translate(${item.x}, 0)`}
                onClick={() => setSelectedCharIndex(item.index)}
                className="cursor-pointer"
              >
                {showMetricsOverlay && (
                  <rect
                    x={0}
                    y={baselineY - asc}
                    width={item.advance}
                    height={asc - desc}
                    fill={isSel ? '#EAE4F5' : 'transparent'}
                    fillOpacity={isSel ? 0.55 : 0}
                    stroke={isSel ? '#47334F' : '#D9A9B5'}
                    strokeOpacity={isSel ? 0.8 : 0.4}
                    strokeWidth={isSel ? 7 : 4}
                    strokeDasharray={isSel ? undefined : '14 12'}
                  />
                )}
                {d && (
                  <path
                    d={d}
                    fill="currentColor"
                    className="text-[#29252D] dark:text-[#F4EFE8]"
                  />
                )}
                {/* Kerning gap indicator */}
                {item.kernAfter !== 0 && (
                  <g transform={`translate(${item.advance}, ${baselineY + 95})`}>
                    <text
                      x={0}
                      y={0}
                      textAnchor="middle"
                      fill={item.kernAfter < 0 ? '#B95E7A' : '#47334F'}
                      fontSize={52}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {item.kernAfter > 0 ? `+${item.kernAfter}` : item.kernAfter}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
        <p className="mt-2 text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
          Click any glyph above to edit its bearings and the kerning pair between it and the next character.
        </p>
      </section>

      {/* Split Controls: Active Glyph/Pair Inspector + Kerning Pair Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Selected Glyph Bearings & Pair Adjustment */}
        <section className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-5 text-xs">
          <div>
            <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
              Selected Glyph Bearings · “{activeItem?.char === ' ' ? 'space' : activeItem?.char}”
            </h2>
            {activeGlyph ? (
              <div className="mt-3 grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Left Bearing (LSB)</label>
                  <input
                    type="number"
                    value={activeBBox && activeBBox.width > 0 ? activeBBox.xMin : 0}
                    onChange={(e) => handleAdjustLSB(Number(e.target.value))}
                    className="w-full px-2.5 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Advance Width</label>
                  <input
                    type="number"
                    value={activeGlyph.advanceWidth}
                    onChange={(e) => handleAdjustAdvance(Number(e.target.value))}
                    className="w-full px-2.5 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Right Bearing (RSB)</label>
                  <input
                    type="number"
                    value={activeBBox && activeBBox.width > 0 ? activeGlyph.advanceWidth - activeBBox.xMax : 0}
                    onChange={(e) => handleAdjustRSB(Number(e.target.value))}
                    className="w-full px-2.5 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-2 text-[#655E6B] dark:text-[#ABA2B3]">
                This character is not yet defined in the current style.
              </p>
            )}
          </div>

          <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

          {/* Active Pair Kerning Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
                Active Pair Kerning
                {activeItem && nextItem ? ` · “${activeItem.char}${nextItem.char}”` : ''}
              </h3>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#47334F] dark:text-[#D9A9B5]">
                {activePair ? (activePair.value > 0 ? `+${activePair.value}` : activePair.value) : 0} u
              </span>
            </div>
            {activeItem && nextItem ? (
              <div className="space-y-3">
                <input
                  type="range"
                  min={-200}
                  max={200}
                  step={5}
                  value={activePair?.value ?? 0}
                  onChange={(e) => setPairValue(activeItem.char, nextItem.char, Number(e.target.value))}
                  className="w-full accent-[#47334F]"
                />
                <div className="flex items-center gap-2">
                  {[-40, -10, -5, 0, 5, 10, 40].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() =>
                        setPairValue(
                          activeItem.char,
                          nextItem.char,
                          delta === 0 ? 0 : (activePair?.value ?? 0) + delta
                        )
                      }
                      className="flex-1 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] hover:bg-[#EAE4F5] dark:hover:bg-[#362C42]"
                    >
                      {delta === 0 ? 'Reset' : delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[#655E6B] dark:text-[#ABA2B3]">
                Select any character with a neighbor to adjust its kerning pair.
              </p>
            )}
          </div>
        </section>

        {/* Kerning Pairs Directory */}
        <section className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] flex flex-col text-xs">
          <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8] mb-3">
            Kerning Table ({style.kerning.length} pairs)
          </h2>

          {/* Add Pair Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newLeft || !newRight) return;
              setPairValue(newLeft[0], newRight[0], newValue);
            }}
            className="flex items-center gap-2 mb-3"
          >
            <input
              type="text"
              maxLength={1}
              value={newLeft}
              onChange={(e) => setNewLeft(e.target.value)}
              aria-label="Left glyph"
              className="w-12 px-2 py-1.5 text-center font-mono rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
            <input
              type="text"
              maxLength={1}
              value={newRight}
              onChange={(e) => setNewRight(e.target.value)}
              aria-label="Right glyph"
              className="w-12 px-2 py-1.5 text-center font-mono rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
            <input
              type="number"
              value={newValue}
              onChange={(e) => setNewValue(Number(e.target.value))}
              aria-label="Kerning units"
              className="w-24 px-2 py-1.5 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
            <button
              type="submit"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Set Pair</span>
            </button>
          </form>

          <div className="flex-1 max-h-60 overflow-y-auto divide-y divide-[#E5DFD6] dark:divide-[#36303E] border border-[#E5DFD6] dark:border-[#36303E] rounded-lg">
            {style.kerning.length === 0 ? (
              <div className="p-4 text-center text-[#655E6B] dark:text-[#ABA2B3]">
                No kerning pairs defined yet.
              </div>
            ) : (
              style.kerning.map((pair) => (
                <div
                  key={pair.id}
                  onClick={() => {
                    setSampleText(`${pair.left}${pair.right} ${pair.left}${pair.right}o`);
                    setSelectedCharIndex(0);
                  }}
                  className="px-3 py-2 flex items-center justify-between hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] cursor-pointer"
                >
                  <span className="font-mono font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
                    {pair.left} {pair.right}
                  </span>
                  <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="number"
                      value={pair.value}
                      onChange={(e) => setPairValue(pair.left, pair.right, Number(e.target.value))}
                      className="w-20 px-2 py-1 text-right font-mono tabular-nums rounded bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateKerning(style.kerning.filter((k) => k.id !== pair.id))}
                      className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                      title="Delete kerning pair"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
