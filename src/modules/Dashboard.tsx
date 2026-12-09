import React from 'react';
import { Plus, PenTool, ArrowDownUp, Type, ShieldCheck, FolderOpen } from 'lucide-react';
import type { FontProject, ProjectSummary, StudioModule } from '../types/font.ts';
import { GlyphSvg } from '../components/GlyphSvg.tsx';

interface DashboardProps {
  projects: ProjectSummary[];
  activeProject: FontProject | null;
  storageRoot: string;
  onOpenNewModal: () => void;
  onOpenProject: (id: string, targetModule?: StudioModule) => void;
  onNavigate: (mod: StudioModule) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  projects,
  activeProject,
  storageRoot,
  onOpenNewModal,
  onOpenProject,
  onNavigate,
}) => {
  const totalGlyphs = projects.reduce((sum, p) => sum + p.glyphCount, 0);
  const totalStyles = projects.reduce((sum, p) => sum + p.styleCount, 0);
  const totalKerning = projects.reduce((sum, p) => sum + p.kerningCount, 0);

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      {/* Studio Welcome Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs font-medium text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Local Foundry Workspace · <span className="font-mono">{storageRoot}</span>
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#29252D] dark:text-[#F4EFE8]">
            TypeFoundry Studio
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('import-export')}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] hover:bg-[#EAE4F5]/60 dark:hover:bg-[#362C42] transition-colors whitespace-nowrap"
          >
            Import TTF / OTF
          </button>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Typeface</span>
          </button>
        </div>
      </div>

      {/* Foundry Statistics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Typeface Families', value: projects.length, sub: 'Local JSON & SVG folders' },
          { label: 'Designed Glyphs', value: totalGlyphs, sub: 'Cubic Bézier outlines' },
          { label: 'Family Styles', value: totalStyles, sub: 'Weights & italics' },
          { label: 'Kerning Pairs', value: totalKerning, sub: 'Optical spacing pairs' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]"
          >
            <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">{stat.label}</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#29252D] dark:text-[#F4EFE8]">
              {stat.value}
            </div>
            <div className="mt-0.5 text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Active Typeface Quick Actions */}
      {activeProject && (
        <section className="p-6 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3]">
                Active Project · {activeProject.classification} · v{activeProject.version}
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                {activeProject.name}
              </h2>
              <p className="mt-1 text-xs text-[#655E6B] dark:text-[#ABA2B3] max-w-2xl leading-relaxed">
                {activeProject.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('glyph-editor')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Open Glyph Editor</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('typography-preview')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] hover:bg-[#EAE4F5] dark:hover:bg-[#362C42] whitespace-nowrap"
              >
                <Type className="w-3.5 h-3.5" />
                <span>Live Preview</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('validation')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] hover:bg-[#EAE4F5] dark:hover:bg-[#362C42] whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Validate</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('import-export')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] hover:bg-[#EAE4F5] dark:hover:bg-[#362C42] whitespace-nowrap"
              >
                <ArrowDownUp className="w-3.5 h-3.5" />
                <span>Compile Binary</span>
              </button>
            </div>
          </div>

          {/* Live Vector Specimen Strip of Active Typeface */}
          <div className="mt-5 pt-5 border-t border-[#E5DFD6] dark:border-[#36303E] grid grid-cols-6 sm:grid-cols-10 gap-2">
            {['A', 'g', 'R', 'S', 'e', 'o', 'B', 'k', '2', '&'].map((ch) => {
              const st =
                activeProject.styles?.find((s) => s.id === activeProject.activeStyleId) ||
                activeProject.styles?.[0];
              const glyph = st?.glyphs[String(ch.codePointAt(0))];
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => onNavigate('glyph-editor')}
                  className="aspect-square rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] hover:border-[#47334F] dark:hover:border-[#D9A9B5] p-2 flex items-center justify-center transition-colors text-[#29252D] dark:text-[#F4EFE8]"
                  title={`Inspect glyph ${ch}`}
                >
                  {glyph ? (
                    <GlyphSvg
                      contours={glyph.contours}
                      advanceWidth={glyph.advanceWidth}
                      metrics={activeProject.metrics}
                    />
                  ) : (
                    <span className="text-sm opacity-30">{ch}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Local Font Library Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Local Typeface Library
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="text-xs font-medium text-[#47334F] dark:text-[#D9A9B5] hover:underline"
          >
            Manage Projects & Backups
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => {
            const isActive = activeProject?.id === p.id;
            return (
              <div
                key={p.id}
                className={`p-5 rounded-xl bg-white dark:bg-[#221E27] border transition-colors ${
                  isActive
                    ? 'border-[#47334F] dark:border-[#D9A9B5]'
                    : 'border-[#E5DFD6] dark:border-[#36303E]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                      {p.name}
                    </h3>
                    <div className="mt-0.5 text-xs text-[#655E6B] dark:text-[#ABA2B3] flex items-center gap-1.5 flex-wrap">
                      <span>{p.classification}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.designer}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{p.glyphCount} glyphs</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{p.styleCount} styles</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[#655E6B] dark:text-[#ABA2B3]">
                    v{p.version}
                  </span>
                </div>

                {/* Miniature Vector Specimen */}
                <div className="mt-4 h-16 px-3 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] flex items-center gap-1 overflow-hidden text-[#29252D] dark:text-[#F4EFE8]">
                  {p.previewChars.map((ch) => {
                    const sample = p.sampleGlyphs[ch];
                    return (
                      <div key={ch} className="h-12 w-10 shrink-0">
                        {sample ? (
                          <GlyphSvg
                            contours={sample.contours}
                            advanceWidth={sample.advanceWidth}
                            metrics={p.metrics}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
                    Updated {new Date(p.updatedAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProject(p.id, 'typography-preview')}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#655E6B] dark:text-[#ABA2B3] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632]"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenProject(p.id, 'glyph-editor')}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] hover:opacity-90"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Continue Editing' : 'Open Studio'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
