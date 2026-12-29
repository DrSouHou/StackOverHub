import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  FolderGit2,
  Code2,
  Award,
  ShieldCheck,
  UserCog,
  CheckSquare,
  Terminal,
  Layers,
  LogOut,
  Sparkles,
  PanelLeftClose,
  Settings,
  Download,
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate }) => {
  const { user, role, isAuthenticated, logout } = useAuth();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('stackoverhub_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('stackoverhub_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navItems = [
    {
      id: 'dashboard',
      label: role === 'VISITOR' ? 'Platform Overview' : 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'community',
      label: 'Technical Community',
      icon: MessageSquare,
    },
    {
      id: 'learning',
      label: 'Learning Paths',
      icon: BookOpen,
    },
    {
      id: 'projects',
      label: 'Collaborative Projects',
      icon: FolderGit2,
    },
    {
      id: 'studio',
      label: 'StackOverHub Studio',
      icon: Code2,
    },
    {
      id: 'certificates',
      label: 'Skill Certificates',
      icon: Award,
    },
    {
      id: 'downloads',
      label: 'Downloads',
      icon: Download,
    },
  ];

  // Role-specific sections
  const instructorItems = [
    {
      id: 'instructor-submissions',
      label: 'Submissions Review',
      icon: CheckSquare,
    },
  ];

  const moderatorItems = [
    {
      id: 'moderation-queue',
      label: 'Community Health',
      icon: ShieldCheck,
    },
  ];

  const adminItems = [
    {
      id: 'admin-governance',
      label: 'Governance & Audit',
      icon: UserCog,
    },
  ];

  return (
    <aside
      className={`hidden lg:flex ${
        collapsed ? 'w-16' : 'w-64'
      } flex-shrink-0 bg-surface border-subtle-r flex-col justify-between h-full overflow-y-auto overflow-x-hidden select-none transition-all duration-200`}
    >
      {/* Top Branding & Main Nav */}
      <div className={collapsed ? 'p-2' : 'p-3'}>
        {/* Brand Header + Collapse Toggle */}
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center py-2 mb-3' : 'justify-between gap-1 px-2 py-2 mb-4'
          } border-subtle-b`}
        >
          <button
            type="button"
            onClick={() =>
              collapsed
                ? toggleCollapsed()
                : onNavigate(isAuthenticated ? 'dashboard' : 'landing')
            }
            title={collapsed ? 'Expand sidebar' : 'StackOverHub'}
            aria-label={collapsed ? 'Expand sidebar' : 'StackOverHub'}
            className="flex items-center gap-2.5 cursor-pointer hover:bg-canvas/50 rounded-card p-1 transition-colors min-w-0 text-left"
          >
            <div className="w-8 h-8 rounded-card bg-ink text-canvas flex items-center justify-center font-mono font-bold text-sm shadow-subtle flex-shrink-0 hover:bg-ink-dark transition-colors">
              <Terminal className="w-4 h-4 text-canvas" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-bold text-sm tracking-tight text-ink flex items-center gap-1.5">
                  <span>StackOverHub</span>
                  <span className="text-[9px] font-mono font-bold bg-canvas text-ink px-1.5 py-0.2 rounded border border-muted-ui">
                    v1.0
                  </span>
                </div>
                <div className="text-[11px] text-ink-muted font-normal truncate">Craftsman Platform</div>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Collapse sidebar to icons"
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-badge text-ink-muted hover:text-ink hover:bg-canvas border border-transparent hover:border-muted-ui transition-colors flex-shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Primary Navigation */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-3 pb-1.5 pt-1 text-[10px] font-mono uppercase tracking-wider text-ink-muted/80 font-bold">
              Core Modules
            </div>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
                } rounded-badge text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-ink text-canvas shadow-subtle font-semibold'
                    : 'text-ink hover:bg-canvas text-ink-light'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-canvas' : 'text-ink-muted'}`} />
                  {!collapsed && <span>{item.label}</span>}
                </div>
              </button>
            );
          })}
        </div>

        {/* Role Specific Dedicated Controls */}
        {isAuthenticated && (role === 'INSTRUCTOR' || role === 'ADMIN') && (
          <div className="mt-4 pt-3 border-subtle-t space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 pt-1 text-[10px] font-mono uppercase tracking-wider text-accent-warning font-bold">
                Instructor Panel
              </div>
            )}
            {instructorItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
                  } rounded-badge text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-ink text-canvas font-semibold'
                      : 'text-ink hover:bg-canvas text-ink-light'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 flex-shrink-0 text-accent-warning" />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {isAuthenticated && (role === 'MODERATOR' || role === 'ADMIN') && (
          <div className="mt-4 pt-3 border-subtle-t space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 pt-1 text-[10px] font-mono uppercase tracking-wider text-accent-danger font-bold">
                Moderator Console
              </div>
            )}
            {moderatorItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
                  } rounded-badge text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-ink text-canvas font-semibold'
                      : 'text-ink hover:bg-canvas text-ink-light'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 flex-shrink-0 text-accent-danger" />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {isAuthenticated && role === 'ADMIN' && (
          <div className="mt-4 pt-3 border-subtle-t space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 pt-1 text-[10px] font-mono uppercase tracking-wider text-ink font-bold">
                Admin Governance
              </div>
            )}
            {adminItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
                  } rounded-badge text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-ink text-canvas font-semibold'
                      : 'text-ink hover:bg-canvas text-ink-light'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-canvas' : 'text-ink'}`} />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Info: User authentication state */}
      <div className={`${collapsed ? 'p-2' : 'p-3'} border-subtle-t bg-surface-subtle space-y-2`}>
        {isAuthenticated && user ? (
          collapsed ? (
            <div className="space-y-1.5">
              <button
                onClick={() => onNavigate('settings')}
                title="Profile & Account Settings"
                aria-label="Settings"
                className="w-full py-2 rounded-badge bg-canvas hover:bg-surface-hover text-ink flex items-center justify-center border border-muted-ui transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  logout();
                  onNavigate('landing');
                }}
                title="Log Out"
                aria-label="Log Out"
                className="w-full py-2 rounded-badge bg-canvas hover:bg-accent-danger-soft text-ink-muted hover:text-accent-danger flex items-center justify-center border border-muted-ui transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="bg-canvas border border-muted-ui rounded-card p-2.5 text-xs font-mono">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-ink truncate">{user.fullName.split(' ')[0]}</span>
                <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-surface border border-muted-ui text-accent-success font-semibold">
                  {user.role}
                </span>
              </div>
              <button
                onClick={() => onNavigate('settings')}
                className="w-full mt-1 py-1 px-2 rounded bg-surface hover:bg-surface-hover text-[11px] text-ink flex items-center justify-center gap-1 transition-colors border border-muted-ui"
              >
                <Settings className="w-3 h-3" />
                <span>Settings</span>
              </button>
              <button
                onClick={() => {
                  logout();
                  onNavigate('landing');
                }}
                className="w-full mt-1 py-1 px-2 rounded bg-surface hover:bg-accent-danger-soft text-[11px] text-ink-muted hover:text-accent-danger flex items-center justify-center gap-1 transition-colors border border-muted-ui"
              >
                <LogOut className="w-3 h-3" />
                <span>Log Out</span>
              </button>
            </div>
          )
        ) : null}

        {!collapsed && (
          <div className="px-1 text-[10px] text-ink-muted font-mono flex items-center justify-between">
            <span>Craftsman Standard</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent-success"></span>
          </div>
        )}
      </div>
    </aside>
  );
};
