import React, { useState, useEffect, useCallback } from 'react';
import { Copy, Trash2, Download, Upload, RotateCcw, Plus, Save, Tag } from 'lucide-react';
import type { BackupEntry, FontProject, ProjectSummary } from '../types/font.ts';
import { createId } from '../engine/bezier.ts';
import { listBackups, restoreBackup } from '../services/api.ts';

interface ProjectManagerProps {
  projects: ProjectSummary[];
  activeProject: FontProject;
  onOpenNewModal: () => void;
  onSwitchProject: (id: string) => void;
  onUpdateProject: (proj: FontProject) => void;
  onSaveProject: () => Promise<void>;
  onDuplicateProject: (sourceId: string, name: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onImportProjectJson: (proj: FontProject) => Promise<void>;
  onProjectRestored: (proj: FontProject) => void;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  projects,
  activeProject,
  onOpenNewModal,
  onSwitchProject,
  onUpdateProject,
  onSaveProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProjectJson,
  onProjectRestored,
}) => {
  const [renameVal, setRenameVal] = useState(activeProject.name);
  const [versionNum, setVersionNum] = useState(activeProject.version);
  const [versionNote, setVersionNote] = useState('');
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setRenameVal(activeProject.name);
    setVersionNum(activeProject.version);
  }, [activeProject.id, activeProject.name, activeProject.version]);

  const refreshBackups = useCallback(async () => {
    try {
      const res = await listBackups(activeProject.id);
      setBackups(res.backups);
    } catch {
      setBackups([]);
    }
  }, [activeProject.id]);

  useEffect(() => {
    refreshBackups();
  }, [refreshBackups]);

  const handleRenameApply = () => {
    const clean = renameVal.trim();
    if (!clean) return;
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || activeProject.slug;
    onUpdateProject({ ...activeProject, name: clean, slug });
    setStatusMessage('Project renamed. Click Save Project to persist to disk.');
  };

  const handleAddVersion = () => {
    const ver = versionNum.trim() || activeProject.version;
    const activeStyle =
      activeProject.styles.find((s) => s.id === activeProject.activeStyleId) || activeProject.styles[0];
    const nextVersions = [
      {
        id: createId('ver'),
        version: ver,
        note: versionNote.trim() || 'Milestone snapshot recorded.',
        timestamp: new Date().toISOString(),
        glyphCount: activeStyle ? Object.keys(activeStyle.glyphs).length : 0,
      },
      ...activeProject.versions,
    ];
    onUpdateProject({ ...activeProject, version: ver, versions: nextVersions });
    setVersionNote('');
    setStatusMessage(`Recorded version ${ver}.`);
  };

  const handleExportProjectJson = () => {
    const blob = new Blob([JSON.stringify(activeProject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.slug}-project.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMessage(`Exported ${activeProject.slug}-project.json.`);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as FontProject;
        if (!parsed.name || !Array.isArray(parsed.styles)) {
          setStatusMessage('Invalid TypeFoundry project JSON file.');
          return;
        }
        await onImportProjectJson(parsed);
        setStatusMessage(`Imported project "${parsed.name}" to local disk.`);
      } catch {
        setStatusMessage('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRestoreBackup = async (filename: string) => {
    try {
      const restored = await restoreBackup(activeProject.id, filename);
      onProjectRestored(restored);
      await refreshBackups();
      setStatusMessage(`Restored snapshot ${filename}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Restore failed.');
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-5 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E5DFD6] dark:border-[#36303E]">
        <div>
          <p className="text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
            Local Folder Architecture · project.json + glyphs/*.svg + backups/
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#29252D] dark:text-[#F4EFE8]">
            Font Project Manager
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] cursor-pointer hover:bg-[#EAE4F5]/60 dark:hover:bg-[#362C42] whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
            <input type="file" accept=".json,application/json" onChange={handleImportJsonFile} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleExportProjectJson}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] hover:bg-[#EAE4F5]/60 dark:hover:bg-[#362C42] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewModal}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="px-4 py-2.5 rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-xs text-[#47334F] dark:text-[#F4EFE8]">
          {statusMessage}
        </div>
      )}

      {/* Projects Table */}
      <section className="rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5DFD6] dark:border-[#36303E] flex items-center justify-between">
          <h2 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
            Local Projects ({projects.length})
          </h2>
          <span className="text-xs font-mono text-[#655E6B] dark:text-[#ABA2B3]">
            TypeFoundryProjects/
          </span>
        </div>
        <div className="divide-y divide-[#E5DFD6] dark:divide-[#36303E]">
          {projects.map((p) => {
            const isCurrent = p.id === activeProject.id;
            return (
              <div
                key={p.id}
                className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 ${
                  isCurrent ? 'bg-[#FAF7F2] dark:bg-[#2B2632]/60' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSwitchProject(p.id)}
                      className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8] hover:text-[#47334F] dark:hover:text-[#D9A9B5]"
                    >
                      {p.name}
                    </button>
                    {isCurrent && (
                      <span className="text-[11px] font-medium text-[#47334F] dark:text-[#D9A9B5]">
                        · Active
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#655E6B] dark:text-[#ABA2B3] font-mono tabular-nums mt-0.5">
                    {p.id}/ · {p.glyphCount} glyphs · {p.styleCount} styles · v{p.version}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => onSwitchProject(p.id)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]"
                    >
                      Open
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDuplicateProject(p.id, `${p.name} Copy`)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#E5DFD6] dark:border-[#36303E] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicate</span>
                  </button>
                  {projects.length > 1 &&
                    (confirmDeleteId === p.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteProject(p.id);
                          setConfirmDeleteId(null);
                          setStatusMessage(`Deleted "${p.name}".`);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Project Settings, Versions & Rolling Backups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rename & Version History */}
        <section className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] space-y-5">
          <div>
            <h3 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8] mb-2">
              Rename Active Project
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={renameVal}
                onChange={(e) => setRenameVal(e.target.value)}
                className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <button
                type="button"
                onClick={handleRenameApply}
                className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#47334F] text-white dark:bg-[#EAE4F5] dark:text-[#29252D] whitespace-nowrap"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onSaveProject();
                  await refreshBackups();
                  setStatusMessage('Saved project & updated local backup.');
                }}
                className="flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-[#E5DFD6] dark:border-[#36303E] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Now</span>
              </button>
            </div>
          </div>

          <hr className="border-[#E5DFD6] dark:border-[#36303E]" />

          <div>
            <h3 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8] mb-2">
              Version Log
            </h3>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={versionNum}
                onChange={(e) => setVersionNum(e.target.value)}
                placeholder="1.300"
                className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <input
                type="text"
                value={versionNote}
                onChange={(e) => setVersionNote(e.target.value)}
                placeholder="Release notes or milestone description…"
                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]"
              />
              <button
                type="button"
                onClick={handleAddVersion}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] whitespace-nowrap"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Record</span>
              </button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {activeProject.versions.map((v) => (
                <div
                  key={v.id}
                  className="p-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-xs"
                >
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="font-semibold text-[#47334F] dark:text-[#D9A9B5]">v{v.version}</span>
                    <span className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3]">
                      {v.glyphCount} glyphs · {new Date(v.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[#655E6B] dark:text-[#ABA2B3]">{v.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Local Backups & Recovery */}
        <section className="p-5 rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-semibold text-sm text-[#29252D] dark:text-[#F4EFE8]">
                Local Backups & Recovery
              </h3>
              <p className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3] mt-0.5">
                Automatic rolling snapshots saved in {activeProject.id}/backups/ on every save.
              </p>
            </div>
            <button
              type="button"
              onClick={refreshBackups}
              className="text-xs text-[#47334F] dark:text-[#D9A9B5] hover:underline"
            >
              Refresh
            </button>
          </div>

          {backups.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-xs text-[#655E6B] dark:text-[#ABA2B3] text-center">
              No backup snapshots yet. Save your project after making edits to create a recovery point.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {backups.map((b) => (
                <div
                  key={b.filename}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-[#29252D] dark:text-[#F4EFE8] truncate">
                      {b.filename}
                    </div>
                    <div className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3] font-mono tabular-nums">
                      {new Date(b.timestamp).toLocaleString()} · {(b.sizeBytes / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreBackup(b.filename)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8] font-medium whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restore</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
