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
