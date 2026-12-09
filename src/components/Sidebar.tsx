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
              </option>
            ))}
          </select>
          {activeProject && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#655E6B] dark:text-[#ABA2B3] truncate">
              <span className="truncate">{activeProject.classification}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {activeProject.styles.length} {activeProject.styles.length === 1 ? 'style' : 'styles'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">v{activeProject.version}</span>
            </div>
          )}
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-5" aria-label="Studio Modules">
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={onReturnToLanding}
            title={collapsed ? 'Landing Page' : undefined}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4 shrink-0 opacity-75" />
            {!collapsed && <span className="truncate">Landing Page</span>}
          </button>
        </div>
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[11px] font-medium text-[#655E6B] dark:text-[#ABA2B3]">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectModule(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#EAE4F5] dark:bg-[#362C42] text-[#47334F] dark:text-[#F4EFE8]'
                        : 'text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#47334F] dark:text-[#D9A9B5]' : 'opacity-75'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Controls: Signed-in Account, Theme Toggle & Collapse */}
      <div className="p-2.5 border-t border-[#E5DFD6] dark:border-[#36303E] space-y-1.5">
        {currentUser && (
          <div className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]">
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#29252D] dark:text-[#F4EFE8] truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-[#655E6B] dark:text-[#ABA2B3] truncate">
                  {currentUser.email}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-md text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex-1 flex items-center justify-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] transition-colors whitespace-nowrap"
            title={theme === 'light' ? 'Switch to Dark Studio' : 'Switch to Ivory Studio'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4 shrink-0" /> : <Sun className="w-4 h-4 shrink-0" />}
            {!collapsed && <span>{theme === 'light' ? 'Dark Mode' : 'Ivory Mode'}</span>}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-2 rounded-lg text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] transition-colors shrink-0"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
};
