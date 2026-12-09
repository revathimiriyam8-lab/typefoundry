import React, { useState, useEffect } from 'react';
import { Save, Trash2 } from 'lucide-react';
import type { FontProject, PairingPreset, ProjectSummary } from '../types/font.ts';
import { createId } from '../engine/bezier.ts';
import { loadProject } from '../services/api.ts';
import { loadLiveStyleFontFace } from '../services/liveFontLoader.ts';

interface PairingLabProps {
  projects: ProjectSummary[];
  activeProject: FontProject;
  onUpdateProject: (proj: FontProject) => void;
}

export const PairingLab: React.FC<PairingLabProps> = ({
  projects,
  activeProject,
  onUpdateProject,
}) => {
  const [headingProjId, setHeadingProjId] = useState(
    projects.find((p) => p.id !== activeProject.id)?.id || activeProject.id
  );
  const [bodyProjId, setBodyProjId] = useState(activeProject.id);

  const [headingFontFamily, setHeadingFontFamily] = useState('Fraunces');
  const [bodyFontFamily, setBodyFontFamily] = useState('Plus Jakarta Sans');

  const [headingProject, setHeadingProject] = useState<FontProject>(activeProject);
  const [bodyProject, setBodyProject] = useState<FontProject>(activeProject);
  const [headingStyleId, setHeadingStyleId] = useState(activeProject.activeStyleId);
  const [bodyStyleId, setBodyStyleId] = useState(activeProject.activeStyleId);

  const [headingSize, setHeadingSize] = useState(50);
  const [bodySize, setBodySize] = useState(18);
  const [lineHeight, setLineHeight] = useState(1.55);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [presetName, setPresetName] = useState('');

  const [headline, setHeadline] = useState('Optical Rhythm & Harmonic Proportion');
  const [subhead, setSubhead] = useState(
    'Evaluating heading contrast alongside readable body proportions in real compiled fonts.'
  );
  const [bodyCopy, setBodyCopy] = useState(
    'A durable typographic pairing balances voice and utility. Display cuts carry personality through aperture, contrast, and terminal treatment, while text cuts maintain open counters and steady horizontal rhythm across extended reading.'
  );

  // Load selected heading project & compile its live FontFace
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const proj =
        headingProjId === activeProject.id ? activeProject : await loadProject(headingProjId);
      if (cancelled) return;
      setHeadingProject(proj);
      const st = proj.styles.find((s) => s.id === headingStyleId) || proj.styles[0];
      if (st) {
        if (st.id !== headingStyleId) setHeadingStyleId(st.id);
        const fam = await loadLiveStyleFontFace(proj, st);
        if (!cancelled) setHeadingFontFamily(fam);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [headingProjId, headingStyleId, activeProject]);

  // Load selected body project & compile its live FontFace
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const proj = bodyProjId === activeProject.id ? activeProject : await loadProject(bodyProjId);
      if (cancelled) return;
      setBodyProject(proj);
      const st = proj.styles.find((s) => s.id === bodyStyleId) || proj.styles[0];
      if (st) {
        if (st.id !== bodyStyleId) setBodyStyleId(st.id);
        const fam = await loadLiveStyleFontFace(proj, st);
        if (!cancelled) setBodyFontFamily(fam);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bodyProjId, bodyStyleId, activeProject]);

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = presetName.trim() || `${headingProject.name} + ${bodyProject.name}`;
    const preset: PairingPreset = {
      id: createId('pair'),
      name: clean,
      headingProjectId: headingProjId,
      headingStyleId,
      bodyProjectId: bodyProjId,
      bodyStyleId,
      headingSize,
      bodySize,
      lineHeight,
      letterSpacing,
      sampleHeadline: headline,
      sampleSubhead: subhead,
      sampleBody: bodyCopy,
    };
    onUpdateProject({
      ...activeProject,
      pairingPresets: [preset, ...activeProject.pairingPresets],
    });
    setPresetName('');
  };

  const applyPreset = (p: PairingPreset) => {
    setHeadingProjId(p.headingProjectId);
    setHeadingStyleId(p.headingStyleId);
    setBodyProjId(p.bodyProjectId);
    setBodyStyleId(p.bodyStyleId);
    setHeadingSize(p.headingSize);
    setBodySize(p.bodySize);
    setLineHeight(p.lineHeight);
    setLetterSpacing(p.letterSpacing);
    setHeadline(p.sampleHeadline);
    setSubhead(p.sampleSubhead);
    setBodyCopy(p.sampleBody);
  };

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="pb-5 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
          Side-by-Side Family Comparison & Editorial Hierarchy Presets
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
          Font Pairing Lab
        </h1>
      </div>

      {/* Pairing Controls */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="space-y-3">
          <div className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">Heading Typeface</div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={headingProjId}
              onChange={(e) => setHeadingProjId(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <select
              value={headingStyleId}
              onChange={(e) => setHeadingStyleId(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {headingProject.styles.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.weightClass})</option>
              ))}
