import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Layers } from 'lucide-react';
import type { FontProject, FontStyleVariant, VariableAxis } from '../types/font.ts';
import { contoursToSvgPath, createId, transformContours } from '../engine/bezier.ts';
import { deriveStyleGlyphs } from '../engine/starterProjects.ts';

interface VariableStudioProps {
  project: FontProject;
  style: FontStyleVariant;
  onUpdateProject: (proj: FontProject) => void;
}

export const VariableStudio: React.FC<VariableStudioProps> = ({
  project,
  style,
  onUpdateProject,
}) => {
  const [sampleWord, setSampleWord] = useState('Hamburgefonstiv');
  const [weightVal, setWeightVal] = useState(style.weightClass || 400);
  const [widthVal, setWidthVal] = useState(100);
  const [slantVal, setSlantVal] = useState(style.italicAngle || 0);
  const [customTag, setCustomTag] = useState('OPSZ');
  const [customName, setCustomName] = useState('Optical Size');
  const [customMin, setCustomMin] = useState(8);
  const [customMax, setCustomMax] = useState(72);
  const [instanceNotice, setInstanceNotice] = useState<string | null>(null);

  const wghtAxis = project.axes.find((a) => a.tag === 'wght') || {
    tag: 'wght',
    name: 'Weight',
    min: 100,
    defaultValue: 400,
    max: 900,
  };
  const wdthAxis = project.axes.find((a) => a.tag === 'wdth') || {
    tag: 'wdth',
    name: 'Width',
    min: 75,
    defaultValue: 100,
    max: 125,
  };
  const slntAxis = project.axes.find((a) => a.tag === 'slnt') || {
    tag: 'slnt',
    name: 'Slant',
    min: -16,
    defaultValue: 0,
    max: 0,
  };

  // Parametric vector preview transform
  const weightOffset = ((weightVal - (style.weightClass || 400)) / 100) * 7.5;
  const scaleX = widthVal / 100;
  const slantDeg = -slantVal;

  const renderedGlyphs = useMemo(() => {
    const chars = [...sampleWord];
    let xCursor = 40;
    const asc = project.metrics.ascender || 800;
    const baselineY = asc + 100;
    const paths: Array<{ key: string; d: string; x: number }> = [];

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const g = style.glyphs[String(ch.codePointAt(0))];
      if (!g) {
        xCursor += Math.round(420 * scaleX);
        continue;
      }
      const morphed = transformContours(g.contours, {
        weightOffset,
        scaleX,
        slantDeg,
        pivotY: 250,
      });
      paths.push({
        key: `${i}-${ch}`,
        d: contoursToSvgPath(morphed, baselineY),
        x: xCursor,
      });
      xCursor += Math.max(140, Math.round(g.advanceWidth * scaleX + weightOffset * 1.4));
    }

    return {
      paths,
      totalWidth: Math.max(xCursor + 80, 900),
      viewHeight: asc - (project.metrics.descender || -200) + 200,
      baselineY,
    };
  }, [sampleWord, style.glyphs, weightOffset, scaleX, slantDeg, project.metrics]);

  const handleUpdateAxis = (tag: string, patch: Partial<VariableAxis>) => {
    onUpdateProject({
      ...project,
      axes: project.axes.map((a) => (a.tag === tag ? { ...a, ...patch } : a)),
    });
  };

  const handleAddCustomAxis = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = customTag.trim().slice(0, 4).padEnd(4, 'X');
    if (project.axes.some((a) => a.tag === cleanTag)) return;
    onUpdateProject({
      ...project,
      axes: [
        ...project.axes,
        {
          tag: cleanTag,
          name: customName.trim() || cleanTag,
          min: customMin,
          defaultValue: Math.round((customMin + customMax) / 2),
          max: customMax,
        },
      ],
    });
  };

  const handleFreezeInstanceAsStyle = () => {
    const label = `Instance W${weightVal}${widthVal !== 100 ? ` Wd${widthVal}` : ''}${slantVal !== 0 ? ` S${slantVal}` : ''}`;
    const glyphs = deriveStyleGlyphs(style.glyphs, {
      weightOffset,
      scaleX,
      slantDeg,
    });
    const newStyle: FontStyleVariant = {
      id: createId('style'),
      name: label,
      weightClass: Math.min(900, Math.max(100, Math.round(weightVal / 100) * 100)),
      widthClass: widthVal < 90 ? 3 : widthVal > 110 ? 7 : 5,
      italic: Math.abs(slantVal) > 0.5,
      italicAngle: slantVal,
      glyphs,
      kerning: style.kerning.map((k) => ({ ...k, id: createId('kern') })),
    };
    onUpdateProject({
      ...project,
      activeStyleId: newStyle.id,
      styles: [...project.styles, newStyle],
    });
    setInstanceNotice(`Saved "${label}" as an exportable static style variant in Family Manager.`);
  };

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Parametric Axis Exploration & Static Instance Extraction
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Variable Font Studio
          </h1>
        </div>
        <button
          type="button"
          onClick={handleFreezeInstanceAsStyle}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Save Instance as Static Style</span>
        </button>
      </div>

      {/* Honest Scope Disclosure */}
      <div className="p-4 rounded-xl bg-[#EAE4F5]/65 dark:bg-[#362C42]/70 border border-[#47334F]/15 text-xs text-[#47334F] dark:text-[#F4EFE8] leading-relaxed">
        <strong>Export Capability Note:</strong> This studio provides real-time parametric outline interpolation across Weight, Width, and Slant axes, stores OpenType variation axis metadata in your project/UFO bundle, and lets you freeze any interpolated point into a real exportable static <span className="font-mono">.otf/.ttf/.woff</span> style. Native binary OpenType <span className="font-mono">fvar/gvar</span> variable font table generation is not performed by the built-in browser/Node compiler.
      </div>

      {instanceNotice && (
        <div className="px-4 py-2.5 rounded-lg bg-white dark:bg-[#221E27] border border-[#47334F] text-xs text-[#29252D] dark:text-[#F4EFE8]">
          {instanceNotice}
        </div>
      )}

      {/* Live Parametric Preview Canvas */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={sampleWord}
            onChange={(e) => setSampleWord(e.target.value)}
            className="flex-1 min-w-[240px] px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          />
          <div className="text-xs font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
            wght {weightVal} · wdth {widthVal}% · slnt {slantVal}°
          </div>
        </div>

        <svg
          viewBox={`0 0 ${renderedGlyphs.totalWidth} ${renderedGlyphs.viewHeight}`}
          className="w-full h-44"
          preserveAspectRatio="xMidYMid meet"
        >
          <line
            x1={20}
            y1={renderedGlyphs.baselineY}
            x2={renderedGlyphs.totalWidth - 20}
            y2={renderedGlyphs.baselineY}
            stroke="#47334F"
            strokeOpacity={0.22}
            strokeWidth={5}
          />
          {renderedGlyphs.paths.map((item) => (
            <path
              key={item.key}
              d={item.d}
              transform={`translate(${item.x}, 0)`}
              fill="currentColor"
              className="text-[#29252D] dark:text-[#F4EFE8]"
            />
          ))}
        </svg>

        {/* Interactive Axis Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-[#E5DFD6] dark:border-[#36303E] text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-medium">Weight (<span className="font-mono">wght</span>)</span>
              <span className="font-mono tabular-nums">{weightVal}</span>
            </div>
            <input
              type="range"
              min={wghtAxis.min}
              max={wghtAxis.max}
              step={10}
              value={weightVal}
              onChange={(e) => setWeightVal(Number(e.target.value))}
              className="w-full accent-[#47334F]"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-medium">Width (<span className="font-mono">wdth</span>)</span>
              <span className="font-mono tabular-nums">{widthVal}%</span>
            </div>
            <input
              type="range"
              min={wdthAxis.min}
              max={wdthAxis.max}
              step={1}
              value={widthVal}
              onChange={(e) => setWidthVal(Number(e.target.value))}
              className="w-full accent-[#47334F]"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-medium">Slant (<span className="font-mono">slnt</span>)</span>
              <span className="font-mono tabular-nums">{slantVal}°</span>
            </div>
            <input
              type="range"
              min={slntAxis.min}
              max={slntAxis.max}
              step={1}
              value={slantVal}
              onChange={(e) => setSlantVal(Number(e.target.value))}
              className="w-full accent-[#47334F]"
            />
          </div>
        </div>
      </section>

      {/* Axis Metadata Configuration */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4 text-xs">
        <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
          Design Space Axis Metadata
        </h2>
        <div className="space-y-2">
          {project.axes.map((axis) => (
            <div
              key={axis.tag}
              className="grid grid-cols-6 gap-2 items-center p-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              <span className="font-mono font-semibold text-[#47334F] dark:text-[#D9A9B5]">{axis.tag}</span>
              <input
                type="text"
                value={axis.name}
                onChange={(e) => handleUpdateAxis(axis.tag, { name: e.target.value })}
                className="px-2 py-1 rounded bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <input
                type="number"
                value={axis.min}
                onChange={(e) => handleUpdateAxis(axis.tag, { min: Number(e.target.value) })}
                aria-label={`${axis.tag} min`}
                className="px-2 py-1 font-mono tabular-nums rounded bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <input
                type="number"
                value={axis.defaultValue}
                onChange={(e) => handleUpdateAxis(axis.tag, { defaultValue: Number(e.target.value) })}
                aria-label={`${axis.tag} default`}
                className="px-2 py-1 font-mono tabular-nums rounded bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <input
                type="number"
                value={axis.max}
                onChange={(e) => handleUpdateAxis(axis.tag, { max: Number(e.target.value) })}
                aria-label={`${axis.tag} max`}
                className="px-2 py-1 font-mono tabular-nums rounded bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <div className="flex justify-end">
                {!['wght', 'wdth', 'slnt'].includes(axis.tag) && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject({
                        ...project,
                        axes: project.axes.filter((a) => a.tag !== axis.tag),
                      })
                    }
                    className="p-1 text-red-600 dark:text-red-400"
                    title="Delete custom axis"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCustomAxis} className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
          <input
            type="text"
            maxLength={4}
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            placeholder="Tag (4 chars)"
            className="px-2.5 py-1.5 font-mono rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          />
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Axis Name"
            className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          />
          <input
            type="number"
            value={customMin}
            onChange={(e) => setCustomMin(Number(e.target.value))}
            placeholder="Min"
            className="px-2.5 py-1.5 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          />
          <input
            type="number"
            value={customMax}
            onChange={(e) => setCustomMax(Number(e.target.value))}
            placeholder="Max"
            className="px-2.5 py-1.5 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Axis</span>
          </button>
        </form>
      </section>
    </div>
  );
};
