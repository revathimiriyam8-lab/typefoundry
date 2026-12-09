import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { FontProject } from '../types/font.ts';

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    designer: string;
    foundry: string;
    classification: FontProject['classification'];
    unitsPerEm: number;
    seedTemplate: 'minimal' | 'sans' | 'serif';
  }) => Promise<void>;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ open, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [designer, setDesigner] = useState('Studio Designer');
  const [foundry, setFoundry] = useState('TypeFoundry Atelier');
  const [classification, setClassification] = useState<FontProject['classification']>('Sans-Serif');
  const [unitsPerEm, setUnitsPerEm] = useState<number>(1000);
  const [seedTemplate, setSeedTemplate] = useState<'minimal' | 'sans' | 'serif'>('sans');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a typeface family name.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: name.trim(),
        designer: designer.trim() || 'Studio Designer',
        foundry: foundry.trim() || 'TypeFoundry Atelier',
        classification,
        unitsPerEm,
        seedTemplate,
      });
      setName('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252D]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-project-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] p-6 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#E5DFD6] dark:border-[#36303E]">
          <div>
            <h2
              id="new-project-title"
              className="font-display text-xl font-semibold text-[#29252D] dark:text-[#F4EFE8]"
            >
              Create New Typeface
            </h2>
            <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mt-0.5">
              Stored locally in TypeFoundryProjects/ as JSON & SVG outlines
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#655E6B] hover:text-[#29252D] dark:text-[#ABA2B3] dark:hover:text-white hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5">
              Typeface Family Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Solis Grotesk"
              autoFocus
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D6C3E6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5">
                Designer
              </label>
              <input
                type="text"
                value={designer}
                onChange={(e) => setDesigner(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5">
                Foundry
              </label>
              <input
                type="text"
                value={foundry}
                onChange={(e) => setFoundry(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5">
                Classification
              </label>
              <select
                value={classification}
                onChange={(e) =>
                  setClassification(e.target.value as FontProject['classification'])
                }
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F]"
              >
                <option value="Sans-Serif">Sans-Serif</option>
                <option value="Serif">Serif</option>
                <option value="Display">Display</option>
                <option value="Monospace">Monospace</option>
                <option value="Experimental">Experimental</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5">
                Units Per Em (UPM)
              </label>
              <select
                value={unitsPerEm}
                onChange={(e) => setUnitsPerEm(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F]"
              >
                <option value={1000}>1000 (OpenType / CFF)</option>
                <option value={2048}>2048 (TrueType)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1.5">
              Starting Glyph Blueprint
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'sans', title: 'Geometric Sans', desc: 'Full A–Z, a–z, 0–9' },
                { id: 'serif', title: 'Editorial Serif', desc: 'High-contrast set' },
                { id: 'minimal', title: 'Blank Control Set', desc: 'A, H, O, n, o only' },
              ].map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSeedTemplate(tpl.id as 'minimal' | 'sans' | 'serif')}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    seedTemplate === tpl.id
                      ? 'bg-[#EAE4F5] dark:bg-[#362C42] border-[#47334F] dark:border-[#D6C3E6]'
                      : 'bg-[#FAF7F2] dark:bg-[#19161D] border-[#E5DFD6] dark:border-[#36303E] hover:border-[#47334F]/50'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#29252D] dark:text-[#F4EFE8]">
                    {tpl.title}
                  </div>
                  <div className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mt-0.5">
                    {tpl.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5DFD6] dark:border-[#36303E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg text-[#655E6B] dark:text-[#ABA2B3] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {submitting ? 'Creating…' : 'Create Typeface'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
