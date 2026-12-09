import React, { useState } from 'react';
import { AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import type { FontProject, FontStyleVariant } from '../types/font.ts';

interface TypographyPreviewProps {
  project: FontProject;
  style: FontStyleVariant;
  liveFontFamily: string;
  onSelectStyle: (styleId: string) => void;
}

const COLOR_SWATCHES = [
  { label: 'Studio Ivory', bg: '#FAF7F2', fg: '#29252D' },
  { label: 'Crisp Paper', bg: '#FFFFFF', fg: '#29252D' },
  { label: 'Deep Plum', bg: '#47334F', fg: '#FAF7F2' },
  { label: 'Charcoal Night', bg: '#29252D', fg: '#FAF7F2' },
  { label: 'Soft Lavender', bg: '#EAE4F5', fg: '#47334F' },
];

export const TypographyPreview: React.FC<TypographyPreviewProps> = ({
  project,
  style,
  liveFontFamily,
  onSelectStyle,
}) => {
  const [text, setText] = useState(
    'AVATAR & Typography 2026\nSphinx of black quartz, judge my vow.\n0123456789 !?&().,:;-'
  );
  const [fontSize, setFontSize] = useState(52);
  const [lineHeight, setLineHeight] = useState(1.3);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [fgColor, setFgColor] = useState('#29252D');
  const [viewMode, setViewMode] = useState<'editor' | 'waterfall'>('editor');

  const waterfallSizes = [72, 56, 42, 32, 24, 18, 14];

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Control Bar */}
      <div className="shrink-0 px-6 py-4 bg-white dark:bg-[#221E27] border-b border-[#E5DFD6] dark:border-[#36303E] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">
              Live Compiled OpenType Binary Preview · {project.name}
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
              Typography Preview
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={style.id}
              onChange={(e) => onSelectStyle(e.target.value)}
              aria-label="Preview font style"
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {project.styles.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.weightClass})
                </option>
              ))}
            </select>

            <div className="flex p-1 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-xs">
              <button
                type="button"
                onClick={() => setViewMode('editor')}
                className={`px-3 py-1 rounded-md font-medium ${
                  viewMode === 'editor'
                    ? 'bg-white dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]'
                    : 'text-[#655E6B] dark:text-[#ABA2B3]'
                }`}
              >
                Freeform
              </button>
              <button
                type="button"
                onClick={() => setViewMode('waterfall')}
                className={`px-3 py-1 rounded-md font-medium ${
                  viewMode === 'waterfall'
                    ? 'bg-white dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]'
                    : 'text-[#655E6B] dark:text-[#ABA2B3]'
                }`}
              >
                Waterfall
              </button>
            </div>
          </div>
        </div>

        {/* Sliders & Color Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 text-xs items-center">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[#655E6B] dark:text-[#ABA2B3]">Size</span>
              <span className="font-mono tabular-nums">{fontSize}px</span>
            </div>
            <input
              type="range"
              min={14}
              max={128}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-[#47334F]"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[#655E6B] dark:text-[#ABA2B3]">Line Height</span>
              <span className="font-mono tabular-nums">{lineHeight.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.9}
              max={2.2}
              step={0.05}
              value={lineHeight}
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="w-full accent-[#47334F]"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[#655E6B] dark:text-[#ABA2B3]">Letter Spacing</span>
              <span className="font-mono tabular-nums">{letterSpacing.toFixed(2)}em</span>
            </div>
            <input
              type="range"
              min={-0.08}
              max={0.25}
              step={0.01}
              value={letterSpacing}
              onChange={(e) => setLetterSpacing(Number(e.target.value))}
              className="w-full accent-[#47334F]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ['left', AlignLeft],
                ['center', AlignCenter],
                ['right', AlignRight],
              ] as const
            ).map(([dir, Icon]) => (
              <button
                key={dir}
                type="button"
                onClick={() => setAlign(dir)}
                className={`p-2 rounded-lg border ${
                  align === dir
                    ? 'bg-[#EAE4F5] dark:bg-[#362C42] border-[#47334F] text-[#47334F] dark:text-[#F4EFE8]'
                    : 'bg-[#FAF7F2] dark:bg-[#19161D] border-[#E5DFD6] dark:border-[#36303E] text-[#655E6B]'
                }`}
                aria-label={`Align ${dir}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            {COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.label}
                type="button"
                title={sw.label}
                onClick={() => {
                  setBgColor(sw.bg);
                  setFgColor(sw.fg);
                }}
                className="w-6 h-6 rounded-md border border-[#E5DFD6] dark:border-[#36303E] flex items-center justify-center text-[10px] font-semibold"
                style={{ backgroundColor: sw.bg, color: sw.fg }}
              >
                Aa
              </button>
            ))}
            <input
              type="color"
              value={fgColor}
              onChange={(e) => setFgColor(e.target.value)}
              title="Foreground Ink Color"
              className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
            />
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              title="Background Paper Color"
              className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
            />
          </div>
        </div>
      </div>

      {/* Live Preview Canvas */}
      <div
        className="flex-1 w-full overflow-y-auto p-5 transition-colors"
        style={{ backgroundColor: bgColor, color: fgColor }}
      >
        <div className="w-full">
          {viewMode === 'editor' ? (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              spellCheck={false}
              style={{
                fontFamily: `"${liveFontFamily}", serif`,
                fontSize: `${fontSize}px`,
                lineHeight,
                letterSpacing: `${letterSpacing}em`,
                textAlign: align,
                color: fgColor,
                fontKerning: 'normal',
              }}
              className="w-full bg-transparent resize-none focus:outline-none"
            />
          ) : (
            <div className="space-y-6">
              {waterfallSizes.map((sz) => (
                <div key={sz} className="pb-4 border-b border-current/10">
                  <div className="text-[11px] font-mono tabular-nums opacity-55 mb-1">
                    {sz}px · {style.name}
                  </div>
                  <div
                    style={{
                      fontFamily: `"${liveFontFamily}", serif`,
                      fontSize: `${sz}px`,
                      lineHeight,
                      letterSpacing: `${letterSpacing}em`,
                      textAlign: align,
                      fontKerning: 'normal',
                    }}
                  >
                    {text.split('\n')[0] || 'The quick brown fox jumps over the lazy dog.'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
