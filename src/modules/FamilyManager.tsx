import React, { useState } from 'react';
import { Plus, Trash2, Check, PenTool } from 'lucide-react';
import type { FontProject, FontStyleVariant } from '../types/font.ts';
import { createId } from '../engine/bezier.ts';
import { deriveStyleGlyphs } from '../engine/starterProjects.ts';
import { GlyphSvg } from '../components/GlyphSvg.tsx';

interface FamilyManagerProps {
  project: FontProject;
  onUpdateProject: (proj: FontProject) => void;
  onEditStyle: (styleId: string) => void;
}

const WEIGHT_OPTIONS = [
  { label: 'Thin (100)', value: 100 },
  { label: 'ExtraLight (200)', value: 200 },
  { label: 'Light (300)', value: 300 },
  { label: 'Regular (400)', value: 400 },
  { label: 'Medium (500)', value: 500 },
  { label: 'SemiBold (600)', value: 600 },
  { label: 'Bold (700)', value: 700 },
  { label: 'ExtraBold (800)', value: 800 },
  { label: 'Black (900)', value: 900 },
];

export const FamilyManager: React.FC<FamilyManagerProps> = ({
  project,
  onUpdateProject,
  onEditStyle,
}) => {
  const [newStyleName, setNewStyleName] = useState('SemiBold');
  const [newWeight, setNewWeight] = useState(600);
  const [newItalic, setNewItalic] = useState(false);
  const [sourceStyleId, setSourceStyleId] = useState(project.activeStyleId);

  const handleMetaChange = (patch: Partial<FontProject>) => {
    onUpdateProject({ ...project, ...patch });
  };

  const handleStylePatch = (styleId: string, patch: Partial<FontStyleVariant>) => {
    onUpdateProject({
      ...project,
      styles: project.styles.map((s) => (s.id === styleId ? { ...s, ...patch } : s)),
    });
  };

  const handleAddStyle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newStyleName.trim();
    if (!cleanName) return;
    const source =
      project.styles.find((s) => s.id === sourceStyleId) || project.styles[0];

    const weightDelta = (newWeight - (source?.weightClass || 400)) / 100;
    const weightOffset = Math.round(weightDelta * 8);
    const slantDeg = newItalic && !source?.italic ? 11 : 0;

    const glyphs = source
      ? deriveStyleGlyphs(source.glyphs, {
          weightOffset,
          slantDeg,
          scaleX: weightOffset > 0 ? 1 + weightOffset * 0.0012 : 1,
        })
      : {};

    const created: FontStyleVariant = {
      id: createId('style'),
      name: cleanName,
      weightClass: newWeight,
      widthClass: 5,
      italic: newItalic,
      italicAngle: newItalic ? -11 : 0,
      glyphs,
      kerning: source ? source.kerning.map((k) => ({ ...k, id: createId('kern') })) : [],
    };

    onUpdateProject({
      ...project,
      activeStyleId: created.id,
      styles: [...project.styles, created],
    });
    setNewStyleName('');
  };

  const handleDeleteStyle = (styleId: string) => {
    if (project.styles.length <= 1) return;
    const remaining = project.styles.filter((s) => s.id !== styleId);
    onUpdateProject({
      ...project,
      activeStyleId: project.activeStyleId === styleId ? remaining[0].id : project.activeStyleId,
      styles: remaining,
    });
  };

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="pb-6 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
          OpenType Name Table & Family Architecture
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
          Font Family Manager
        </h1>
      </div>

      {/* Family Metadata */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4">
        <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
          Family Metadata & Naming Table
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Family Name (Name ID 1)</label>
            <input
              type="text"
              value={project.name}
              onChange={(e) => handleMetaChange({ name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Designer (Name ID 9)</label>
            <input
              type="text"
              value={project.designer}
              onChange={(e) => handleMetaChange({ designer: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Foundry / Manufacturer</label>
            <input
              type="text"
              value={project.foundry}
              onChange={(e) => handleMetaChange({ foundry: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">License</label>
            <input
              type="text"
              value={project.license}
              onChange={(e) => handleMetaChange({ license: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Classification</label>
            <select
              value={project.classification}
              onChange={(e) =>
                handleMetaChange({ classification: e.target.value as FontProject['classification'] })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              <option value="Sans-Serif">Sans-Serif</option>
              <option value="Serif">Serif</option>
              <option value="Display">Display</option>
              <option value="Monospace">Monospace</option>
              <option value="Experimental">Experimental</option>
            </select>
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Version String</label>
            <input
              type="text"
              value={project.version}
              onChange={(e) => handleMetaChange({ version: e.target.value })}
              className="w-full px-3 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
        </div>
        <div className="text-xs">
          <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Typeface Description</label>
          <textarea
            rows={2}
            value={project.description}
            onChange={(e) => handleMetaChange({ description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
          />
        </div>
      </section>

      {/* Style Variants List */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
          Style Variants ({project.styles.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {project.styles.map((st) => {
            const isActive = st.id === project.activeStyleId;
            return (
              <div
                key={st.id}
                className={`p-5 rounded-xl bg-white dark:bg-[#221E27] border space-y-4 ${
                  isActive
                    ? 'border-[#47334F] dark:border-[#D9A9B5]'
                    : 'border-[#E5DFD6] dark:border-[#36303E]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <input
                      type="text"
                      value={st.name}
                      onChange={(e) => handleStylePatch(st.id, { name: e.target.value })}
                      className="font-display text-lg font-semibold bg-transparent border-b border-transparent hover:border-[#E5DFD6] focus:border-[#47334F] focus:outline-none text-[#29252D] dark:text-[#F4EFE8]"
                    />
                    <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3] font-mono tabular-nums mt-0.5">
                      Weight {st.weightClass} · {st.italic ? `Italic ${st.italicAngle}°` : 'Upright'} ·{' '}
                      {Object.keys(st.glyphs).length} glyphs
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => handleMetaChange({ activeStyleId: st.id })}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                      >
                        Set Active
                      </button>
                    )}
                    {isActive && (
                      <span className="flex items-center gap-1 text-xs font-medium text-[#47334F] dark:text-[#D9A9B5]">
                        <Check className="w-3.5 h-3.5" /> Active
                      </span>
                    )}
                    {project.styles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteStyle(st.id)}
                        className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        title="Remove style"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Style Vector Sample */}
                <div className="h-14 px-3 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] flex items-center gap-1 overflow-hidden">
                  {['A', 'g', 'R', 'e', 'o', 'S', 'n'].map((ch) => {
                    const g = st.glyphs[String(ch.codePointAt(0))];
                    return (
                      <div key={ch} className="h-10 w-8 shrink-0">
                        {g ? <GlyphSvg contours={g.contours} advanceWidth={g.advanceWidth} metrics={project.metrics} /> : null}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">OS/2 Weight</label>
                    <select
                      value={st.weightClass}
                      onChange={(e) => handleStylePatch(st.id, { weightClass: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                    >
                      {WEIGHT_OPTIONS.map((w) => (
                        <option key={w.value} value={w.value}>{w.value}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mb-1">Italic Angle</label>
                    <input
                      type="number"
                      value={st.italicAngle}
                      onChange={(e) =>
                        handleStylePatch(st.id, {
                          italicAngle: Number(e.target.value),
                          italic: Math.abs(Number(e.target.value)) > 0,
                        })
                      }
                      className="w-full px-2 py-1.5 font-mono tabular-nums rounded-md bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => onEditStyle(st.id)}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] font-medium"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>Edit Glyphs</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Generate / Derive New Style Variant */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
        <h3 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
          Generate Derived Style Variant
        </h3>
        <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mt-0.5">
          Automatically synthesizes initial vector outlines via optical stem offsetting and oblique slanting from a base master.
        </p>
        <form onSubmit={handleAddStyle} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs items-end">
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Style Name</label>
            <input
              type="text"
              value={newStyleName}
              onChange={(e) => setNewStyleName(e.target.value)}
              placeholder="e.g. SemiBold Italic"
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Base Master</label>
            <select
              value={sourceStyleId}
              onChange={(e) => setSourceStyleId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {project.styles.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.weightClass})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[#655E6B] dark:text-[#ABA2B3] mb-1">Target Weight</label>
            <select
              value={newWeight}
              onChange={(e) => setNewWeight(Number(e.target.value))}
              className="w-full px-3 py-2 font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {WEIGHT_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 py-2 px-3 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] cursor-pointer">
            <input
              type="checkbox"
              checked={newItalic}
              onChange={(e) => setNewItalic(e.target.checked)}
              className="accent-[#47334F]"
            />
            <span>Apply Italic Slant (-11°)</span>
          </label>
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Style</span>
          </button>
        </form>
      </section>
    </div>
  );
};
