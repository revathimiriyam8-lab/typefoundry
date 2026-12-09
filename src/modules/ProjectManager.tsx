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
