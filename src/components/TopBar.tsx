import React from 'react';
import type { StudioModule } from '../types/font.ts';

interface TopBarProps {
  activeModule: StudioModule;
  onSelectModule: (mod: StudioModule) => void;
  onReturnToLanding: () => void;
  hasUnsavedChanges: boolean;
  saving: boolean;
  onSaveProject: () => void;
}

const PRIMARY_LINKS: Array<{ id: StudioModule; label: string }> = [
  { id: 'glyph-editor', label: 'Glyphs' },
  { id: 'character-map', label: 'Characters' },
  { id: 'spacing-kerning', label: 'Kerning' },
  { id: 'typography-preview', label: 'Preview' },
  { id: 'import-export', label: 'Export' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeModule,
  onSelectModule,
  onReturnToLanding,
  hasUnsavedChanges,
  saving,
  onSaveProject,
}) => {
  return (
    <header className="no-print h-14 w-full shrink-0 flex items-center justify-between gap-8 px-4 bg-white dark:bg-[#221E27] border-b border-[#E5DFD6] dark:border-[#36303E]">
      {/* Zone 1: Single text wordmark */}
      <button
        type="button"
        onClick={onReturnToLanding}
        className="font-display text-lg font-semibold tracking-tight text-[#47334F] dark:text-[#F4EFE8] whitespace-nowrap shrink-0 cursor-pointer"
        title="Return to TypeFoundry Landing Page"
      >
        TypeFoundry
      </button>

      {/* Zone 2: 5 concise single-line text nav links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary Studio Shortcuts">
        {PRIMARY_LINKS.map((link) => {
          const active = activeModule === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onSelectModule(link.id)}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                active
                  ? 'border-[#47334F] dark:border-[#D9A9B5] text-[#47334F] dark:text-[#F4EFE8]'
                  : 'border-transparent text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8]'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onSaveProject}
          disabled={saving}
          className="px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {saving ? 'Saving…' : hasUnsavedChanges ? 'Save Project' : 'Saved Locally'}
        </button>
      </div>
    </header>
  );
};
