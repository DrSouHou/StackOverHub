import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  FolderGit2,
  Code2,
  Award,
  Download,
  ShieldCheck,
  UserCog,
  CheckSquare,
  Terminal,
  LogOut,
  LogIn,
  Sun,
  Moon,
  X,
  Layers,
} from 'lucide-react';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentView: string;
  onNavigate: (view: string) => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  currentView,
  onNavigate,
}) => {
  const { user, role, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (!isOpen) return null;

  const handleNavClick = (view: string) => {
    onNavigate(view);
    onClose();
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

  return (
    <div className="fixed inset-0 z-50 lg:hidden select-none animate-in fade-in duration-150">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-ink/60 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-over Drawer Surface */}
      <div className="fixed inset-y-0 left-0 w-72 bg-surface border-r border-muted-ui shadow-2xl flex flex-col justify-between z-50 animate-in slide-in-from-left duration-200">
        {/* Top Header */}
        <div className="p-4 border-subtle-b">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-card bg-ink text-canvas flex items-center justify-center font-bold text-sm shadow-subtle">
                <Terminal className="w-4 h-4 text-canvas" />
              </div>
              <div>
                <span className="font-bold text-sm text-ink block leading-none">StackOverHub</span>
                <span className="text-[10px] font-mono text-ink-muted">Craftsman Platform</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-badge hover:bg-canvas text-ink border border-transparent hover:border-muted-ui transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Theme Mode Toggle Pill */}
          <div className="flex items-center justify-between p-2 rounded-badge bg-canvas border border-muted-ui font-mono text-xs">
            <span className="text-ink-muted flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-accent-warning" />
              Theme Mode:
            </span>
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-surface border border-muted-ui text-ink hover:bg-surface-hover font-semibold transition-colors"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3 h-3 text-accent-warning" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3 h-3 text-ink" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-ink-muted font-bold">
            Core Modules
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-badge text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-ink text-canvas font-semibold shadow-subtle'
                    : 'text-ink hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-canvas' : 'text-ink-muted'}`} />
                  <span>{item.label}</span>
                </div>
              </button>
            );
          })}

          {/* Role specific sections in mobile drawer */}
          {isAuthenticated && (role === 'INSTRUCTOR' || role === 'ADMIN') && (
            <div className="pt-3">
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-accent-warning font-bold">
                Instructor Console
              </div>
              <button
                onClick={() => handleNavClick('instructor-submissions')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-badge text-xs font-medium transition-all ${
                  currentView === 'instructor-submissions'
                    ? 'bg-ink text-canvas font-semibold'
                    : 'text-ink hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CheckSquare className="w-4 h-4 text-accent-warning" />
                  <span>Submissions Queue</span>
                </div>
              </button>
            </div>
          )}

          {isAuthenticated && (role === 'MODERATOR' || role === 'ADMIN') && (
            <div className="pt-3">
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-accent-danger font-bold">
                Moderator Console
              </div>
              <button
                onClick={() => handleNavClick('moderation-queue')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-badge text-xs font-medium transition-all ${
                  currentView === 'moderation-queue'
                    ? 'bg-ink text-canvas font-semibold'
                    : 'text-ink hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-accent-danger" />
                  <span>Flagged Health Queue</span>
                </div>
              </button>
            </div>
          )}

          {isAuthenticated && role === 'ADMIN' && (
            <div className="pt-3">
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-ink font-bold">
                Admin Panel
              </div>
              <button
                onClick={() => handleNavClick('admin-governance')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-badge text-xs font-medium transition-all ${
                  currentView === 'admin-governance'
                    ? 'bg-ink text-canvas font-semibold'
                    : 'text-ink hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <UserCog className="w-4 h-4 text-ink" />
                  <span>Governance & RBAC</span>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Footer: User profile & Logout or Sign In */}
        <div className="p-3 border-subtle-t bg-surface-subtle font-mono text-xs">
          {isAuthenticated && user ? (
            <div className="space-y-2">
              <div className="p-2.5 bg-canvas border border-muted-ui rounded-card flex items-center justify-between">
                <div>
                  <span className="font-bold text-ink block truncate">{user.fullName}</span>
                  <span className="text-[10px] text-ink-muted">
                    {user.role} • Rep: {user.reputation}
                  </span>
                </div>
                <div className="w-6 h-6 rounded bg-ink text-canvas text-[10px] flex items-center justify-center font-bold">
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
              </div>

              <button
                onClick={() => {
                  logout();
                  handleNavClick('landing');
                }}
                className="w-full py-2 bg-accent-danger-soft hover:bg-accent-danger text-accent-danger hover:text-canvas border border-accent-danger/40 rounded-badge font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out of Workspace</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="p-2.5 bg-canvas border border-muted-ui rounded-card text-center text-[11px] text-ink-muted">
                You are browsing as <strong>Public Visitor</strong>. Sign in to unlock Studio and earn certificates.
              </div>
              <button
                onClick={() => handleNavClick('login')}
                className="w-full py-2 bg-ink text-canvas hover:bg-ink-dark rounded-badge font-semibold flex items-center justify-center gap-1.5 shadow-subtle border border-ink"
              >
                <LogIn className="w-3.5 h-3.5 text-accent-success" />
                <span>Sign In / Choose Role</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

