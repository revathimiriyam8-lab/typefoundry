import React from 'react';
import {
  LayoutGrid,
  FolderKanban,
  PenTool,
  Grid3X3,
  Layers,
  MoveHorizontal,
  Type,
  Ruler,
  SlidersHorizontal,
  Columns2,
  FileText,
  ArrowDownUp,
  ShieldCheck,
  BookOpen,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Home,
  LogOut,
} from 'lucide-react';
import type { FontProject, ProjectSummary, StudioModule } from '../types/font.ts';
import type { StudioUser } from '../services/api.ts';

interface SidebarProps {
  activeModule: StudioModule;
  onSelectModule: (mod: StudioModule) => void;
  onReturnToLanding: () => void;
  currentUser: StudioUser | null;
  onLogout: () => void;
  projects: ProjectSummary[];
  activeProject: FontProject | null;
  onSwitchProject: (id: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  width: number;
}

interface NavGroup {
  label: string;
  items: Array<{ id: StudioModule; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Font Dashboard', icon: LayoutGrid },
      { id: 'projects', label: 'Project Manager', icon: FolderKanban },
      { id: 'glyph-editor', label: 'Glyph Editor', icon: PenTool },
      { id: 'character-map', label: 'Character Map', icon: Grid3X3 },
    ],
  },
  {
    label: 'Type Engineering',
    items: [
      { id: 'family-manager', label: 'Family Manager', icon: Layers },
      { id: 'spacing-kerning', label: 'Spacing & Kerning', icon: MoveHorizontal },
      { id: 'metrics-editor', label: 'Font Metrics', icon: Ruler },
      { id: 'variable-studio', label: 'Variable Studio', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'Proofing & Output',
    items: [
      { id: 'typography-preview', label: 'Typography Preview', icon: Type },
      { id: 'pairing-lab', label: 'Font Pairing Lab', icon: Columns2 },
      { id: 'specimen-generator', label: 'Specimen Sheet', icon: FileText },
      { id: 'import-export', label: 'Import & Export', icon: ArrowDownUp },
      { id: 'validation', label: 'Font Validation', icon: ShieldCheck },
      { id: 'documentation', label: 'Documentation', icon: BookOpen },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  onReturnToLanding,
  currentUser,
  onLogout,
  projects,
  activeProject,
  onSwitchProject,
  theme,
  onToggleTheme,
  collapsed,
  onToggleCollapse,
  width,
}) => {
  return (
    <aside
      style={{ width: collapsed ? 64 : width }}
      className="no-print shrink-0 flex flex-col bg-white dark:bg-[#221E27] border-r border-[#E5DFD6] dark:border-[#36303E] select-none transition-[width] duration-150"
    >
      {/* Active Typeface Selector */}
      {!collapsed && (
        <div className="px-3.5 py-3 border-b border-[#E5DFD6] dark:border-[#36303E]">
          <label
            htmlFor="studio-project-select"
            className="block text-[11px] font-medium text-[#655E6B] dark:text-[#ABA2B3] mb-1"
          >
            Active Typeface
          </label>
          <select
            id="studio-project-select"
            value={activeProject?.id || ''}
            onChange={(e) => onSwitchProject(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
