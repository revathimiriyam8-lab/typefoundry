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
            </select>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[#655E6B] dark:text-[#ABA2B3]">Heading Size</span>
              <span className="font-mono tabular-nums">{headingSize}px</span>
            </div>
            <input type="range" min={28} max={96} value={headingSize} onChange={(e) => setHeadingSize(Number(e.target.value))} className="w-full accent-[#47334F]" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">Body Typeface</div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={bodyProjId}
              onChange={(e) => setBodyProjId(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <select
              value={bodyStyleId}
              onChange={(e) => setBodyStyleId(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            >
              {bodyProject.styles.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.weightClass})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#655E6B] dark:text-[#ABA2B3]">Body Size</span>
                <span className="font-mono tabular-nums">{bodySize}px</span>
              </div>
              <input type="range" min={13} max={30} value={bodySize} onChange={(e) => setBodySize(Number(e.target.value))} className="w-full accent-[#47334F]" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#655E6B] dark:text-[#ABA2B3]">Leading</span>
                <span className="font-mono tabular-nums">{lineHeight.toFixed(2)}</span>
              </div>
              <input type="range" min={1.1} max={2.0} step={0.05} value={lineHeight} onChange={(e) => setLineHeight(Number(e.target.value))} className="w-full accent-[#47334F]" />
            </div>
          </div>
        </div>
      </section>

      {/* Live Editorial Composition Canvas */}
      <section className="p-10 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-5">
        <div className="text-[11px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
          Ratio {(headingSize / bodySize).toFixed(2)}× · Heading: {headingProject.name} · Body: {bodyProject.name}
        </div>
        <input
          type="text"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          style={{
            fontFamily: `"${headingFontFamily}", serif`,
            fontSize: `${headingSize}px`,
            lineHeight: 1.15,
            letterSpacing: `${letterSpacing}em`,
          }}
          className="w-full bg-transparent text-[#29252D] dark:text-[#F4EFE8] focus:outline-none"
        />
        <input
          type="text"
          value={subhead}
          onChange={(e) => setSubhead(e.target.value)}
          style={{
            fontFamily: `"${bodyFontFamily}", sans-serif`,
            fontSize: `${Math.round(bodySize * 1.2)}px`,
            lineHeight: 1.4,
          }}
          className="w-full bg-transparent text-[#655E6B] dark:text-[#ABA2B3] focus:outline-none"
        />
        <textarea
          rows={4}
          value={bodyCopy}
          onChange={(e) => setBodyCopy(e.target.value)}
          style={{
            fontFamily: `"${bodyFontFamily}", sans-serif`,
            fontSize: `${bodySize}px`,
            lineHeight,
          }}
          className="w-full bg-transparent text-[#29252D] dark:text-[#F4EFE8] resize-none focus:outline-none"
        />
      </section>

      {/* Saved Pairing Presets */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
            Saved Pairing Presets ({activeProject.pairingPresets.length})
          </h2>
          <form onSubmit={handleSavePreset} className="flex items-center gap-2">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset title…"
              className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] font-medium whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Preset</span>
            </button>
          </form>
        </div>

        {activeProject.pairingPresets.length === 0 ? (
          <p className="text-[#655E6B] dark:text-[#ABA2B3]">
            Save your current combination to recall typography ratios later.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeProject.pairingPresets.map((p) => (
              <div
                key={p.id}
                onClick={() => applyPreset(p)}
                className="p-3.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] hover:border-[#47334F] cursor-pointer flex items-start justify-between gap-2"
              >
                <div>
                  <div className="font-semibold text-[#29252D] dark:text-[#F4EFE8]">{p.name}</div>
                  <div className="text-[11px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3] mt-0.5">
                    {p.headingSize}px / {p.bodySize}px · leading {p.lineHeight}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateProject({
                      ...activeProject,
                      pairingPresets: activeProject.pairingPresets.filter((item) => item.id !== p.id),
                    });
                  }}
                  className="p-1 text-red-600 dark:text-red-400"
                  title="Remove preset"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
