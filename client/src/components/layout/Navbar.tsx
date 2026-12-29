import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStudio } from '../../context/StudioContext';
import { NotificationItem, Post, Course, Project, StudioLanguageMode } from '../../types';
import { api } from '../../services/api';
import {
  Bell,
  Terminal,
  Search,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  X,
  LogIn,
  LogOut,
  Settings,
  User as UserIcon,
  MessageSquare,
  BookOpen,
  FolderGit2,
  Code2,
  Award,
  CornerDownLeft,
} from 'lucide-react';

interface NavbarProps {
  onToggleAgent: () => void;
  isAgentOpen: boolean;
  onNavigate: (view: string) => void;
  currentView: string;
  onToggleMobileDrawer: () => void;
  isMobileDrawerOpen: boolean;
  onGlobalSearch?: (query: string) => void;
  onOpenProfile?: (username: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  onToggleMobileDrawer,
  isMobileDrawerOpen,
  onGlobalSearch,
  onOpenProfile,
}) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { setLanguageMode } = useStudio();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchDataLoaded, setSearchDataLoaded] = useState(false);
  const [searchPosts, setSearchPosts] = useState<Post[]>([]);
  const [searchCourses, setSearchCourses] = useState<Course[]>([]);
  const [searchProjects, setSearchProjects] = useState<Project[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Ctrl+K / Cmd+K global shortcut to focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 10);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Lazy-load live searchable index when user focuses/opens search
  useEffect(() => {
    if (!isSearchOpen || searchDataLoaded) return;
    setSearchDataLoaded(true);
    Promise.all([
      api.getPosts().catch(() => []),
      api.getCourses().catch(() => []),
      api.getProjects().catch(() => []),
    ]).then(([posts, courses, projects]) => {
      setSearchPosts(posts || []);
      setSearchCourses(courses || []);
      setSearchProjects(projects || []);
    });
  }, [isSearchOpen, searchDataLoaded]);

  type SearchResultItem = {
    id: string;
    group: 'Learning Paths' | 'Discussions' | 'Projects' | 'Studio IDE';
    title: string;
    subtitle: string;
    action: () => void;
  };

  const STUDIO_QUICK_MODES: Array<{ id: StudioLanguageMode; label: string; keywords: string }> = [
    { id: 'WEB', label: 'Web Bundle (HTML + CSS + JS)', keywords: 'html css js javascript web dom frontend' },
    { id: 'PYTHON', label: 'Python 3.14 Runtime', keywords: 'python py algorithms ai ml' },
    { id: 'C', label: 'C (GCC 15) Compiler', keywords: 'c gcc pointers memory systems' },
    { id: 'CPP', label: 'C++ (G++ 15) Compiler', keywords: 'cpp c++ stl competitive' },
    { id: 'JAVA', label: 'Java 25 (OpenJDK)', keywords: 'java jdk oop jvm' },
    { id: 'CSHARP', label: 'C# (.NET 10)', keywords: 'csharp c# dotnet' },
    { id: 'PHP', label: 'PHP 8.5 Runtime', keywords: 'php backend web' },
    { id: 'NODEJS', label: 'JavaScript (Node.js 24)', keywords: 'node nodejs javascript backend' },
    { id: 'SQL', label: 'SQL (SQLite 3)', keywords: 'sql sqlite database queries' },
    { id: 'POWERSHELL', label: 'PowerShell 7.6 (pwsh)', keywords: 'powershell pwsh shell scripting' },
  ];

  const searchResults = useMemo<SearchResultItem[]>(() => {
    const q = searchText.trim().toLowerCase();
    const results: SearchResultItem[] = [];

    const matchedCourses = searchCourses.filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    );
    matchedCourses.slice(0, q ? 4 : 2).forEach((c) => {
      results.push({
        id: `course-${c.id}`,
        group: 'Learning Paths',
        title: c.title,
        subtitle: `${c.domain} • ${c.level}`,
        action: () => {
          onNavigate('learning');
          setIsSearchOpen(false);
        },
      });
    });

    const matchedPosts = searchPosts.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
    matchedPosts.slice(0, q ? 4 : 2).forEach((p) => {
      results.push({
        id: `post-${p.id}`,
        group: 'Discussions',
        title: p.title,
        subtitle: `${p.category} • ${p.voteScore ?? 0} votes`,
        action: () => {
          onGlobalSearch?.(q || p.title);
          onNavigate('community');
          setIsSearchOpen(false);
        },
      });
    });

    const matchedProjects = searchProjects.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
    matchedProjects.slice(0, q ? 3 : 1).forEach((p) => {
      results.push({
        id: `proj-${p.id}`,
        group: 'Projects',
        title: p.title,
        subtitle: `${p.status} • ${p.taskStats?.progressPercent || 0}% done`,
        action: () => {
          onNavigate('projects');
          setIsSearchOpen(false);
        },
      });
    });

    if (q) {
      STUDIO_QUICK_MODES.filter(
        (m) => m.label.toLowerCase().includes(q) || m.keywords.includes(q)
      )
        .slice(0, 3)
        .forEach((m) => {
          results.push({
            id: `studio-${m.id}`,
            group: 'Studio IDE',
            title: m.label,
            subtitle: 'Open in StackOverHub Studio',
            action: () => {
              setLanguageMode(m.id);
              onNavigate('studio');
              setIsSearchOpen(false);
            },
          });
        });
    }

    return results;
  }, [searchText, searchCourses, searchPosts, searchProjects, onNavigate, onGlobalSearch, setLanguageMode]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchText, isSearchOpen]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    api
      .getNotifications()
      .then((res) => {
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {
        // leave empty on failure
      });
  }, [isAuthenticated, user?.id, showNotifications]);

  const handleMarkRead = async (n: NotificationItem) => {
    if (!n.isRead) {
      try {
        await api.markNotificationRead(n.id);
        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setShowNotifications(false);
    if (n.link?.includes('certificate')) onNavigate('certificates');
    else if (n.link?.includes('community')) onNavigate('community');
    else if (n.link?.includes('moderation')) onNavigate('moderation-queue');
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <header className="h-14 flex-shrink-0 border-subtle-b bg-surface px-3 sm:px-4 flex items-center justify-between relative z-40 select-none transition-colors">
      {/* Left: Mobile Hamburger & Logo (Mobile) / Search (Desktop) */}
      <div className="flex items-center gap-2.5">
        {/* Mobile Hamburger Menu button */}
        <button
          onClick={onToggleMobileDrawer}
          className="lg:hidden p-1.5 rounded-badge hover:bg-canvas text-ink border border-muted-ui transition-colors flex items-center justify-center"
          title="Open Navigation Menu"
        >
          {isMobileDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Brand Title on Mobile */}
        <div
          onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'landing')}
          className="flex lg:hidden items-center gap-1.5 cursor-pointer font-bold text-ink text-sm"
        >
          <div className="w-6 h-6 rounded bg-ink text-canvas flex items-center justify-center text-xs">
            <Terminal className="w-3.5 h-3.5" />
          </div>
          <span>StackOverHub</span>
        </div>

        {/* Desktop Instant Command Search */}
        <div ref={searchContainerRef} className="hidden lg:flex items-center w-80 xl:w-96 relative">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchText}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(e) => {
                setSearchText(e.target.value);
                setIsSearchOpen(true);
              }}
              placeholder="Search tracks, Q&A, projects, Studio..."
              className="w-full bg-canvas border border-muted-ui rounded-badge pl-8 pr-14 py-1.5 text-xs text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink transition-colors font-mono"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSelectedIndex((prev) => Math.min(prev + 1, Math.max(0, searchResults.length - 1)));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSelectedIndex((prev) => Math.max(prev - 1, 0));
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  if (searchResults[selectedIndex]) {
                    searchResults[selectedIndex].action();
                  } else if (searchText.trim()) {
                    onGlobalSearch?.(searchText.trim());
                    onNavigate('community');
                    setIsSearchOpen(false);
                  }
                }
              }}
            />
            {searchText ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-ink-muted hover:text-ink rounded"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[9px] font-mono text-ink-muted bg-surface border border-muted-ui rounded pointer-events-none">
                Ctrl K
              </kbd>
            )}
          </div>

          {/* Instant Search Dropdown */}
          {isSearchOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-[28rem] bg-surface border border-muted-ui rounded-card shadow-modal z-50 overflow-hidden font-sans">
              <div className="px-3 py-2 border-subtle-b bg-canvas/60 flex items-center justify-between text-[10px] font-mono text-ink-muted">
                <span>
                  {searchText.trim()
                    ? `${searchResults.length} result${searchResults.length === 1 ? '' : 's'} for "${searchText.trim()}"`
                    : 'Quick Jump — Courses, Q&A, Projects & Studio'}
                </span>
                <span className="flex items-center gap-1">
                  <CornerDownLeft className="w-3 h-3" /> Enter
                </span>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-muted-ui/30">
                {searchResults.length === 0 ? (
                  <div className="p-5 text-center space-y-2">
                    <p className="text-xs font-mono text-ink-muted">
                      No exact matches for &ldquo;{searchText}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onGlobalSearch?.(searchText.trim());
                        onNavigate('community');
                        setIsSearchOpen(false);
                      }}
                      className="px-3 py-1 bg-ink text-canvas rounded-badge text-[11px] font-mono font-semibold"
                    >
                      Search in Technical Community →
                    </button>
                  </div>
                ) : (
                  searchResults.map((item, idx) => {
                    const isSelected = idx === selectedIndex;
                    const GroupIcon =
                      item.group === 'Learning Paths'
                        ? BookOpen
                        : item.group === 'Discussions'
                        ? MessageSquare
                        : item.group === 'Projects'
                        ? FolderGit2
                        : Code2;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={item.action}
                        className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                          isSelected ? 'bg-canvas' : 'hover:bg-canvas/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-badge bg-surface border border-muted-ui flex items-center justify-center flex-shrink-0">
                            <GroupIcon className="w-3.5 h-3.5 text-ink" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-ink truncate">{item.title}</div>
                            <div className="text-[10px] font-mono text-ink-muted truncate">{item.subtitle}</div>
                          </div>
                        </div>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-surface border border-muted-ui text-ink-muted flex-shrink-0">
                          {item.group}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="px-3 py-1.5 border-subtle-t bg-canvas/40 flex items-center justify-between text-[10px] font-mono text-ink-muted">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('certificates');
                    setIsSearchOpen(false);
                  }}
                  className="hover:text-ink flex items-center gap-1"
                >
                  <Award className="w-3 h-3 text-accent-success" />
                  <span>Verify Certificate</span>
                </button>
                <span>↑↓ navigate • Esc close</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Theme Toggle, Login / Notifications, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Theme Mode Toggle (Desktop & Mobile) */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-badge bg-canvas hover:bg-surface-hover border border-muted-ui text-ink transition-colors flex items-center gap-1 shadow-subtle"
          title={theme === 'dark' ? 'Switch to Light Editorial Theme' : 'Switch to Dark Craftsman Theme'}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-accent-warning" />
          ) : (
            <Moon className="w-4 h-4 text-ink" />
          )}
        </button>

        {/* Unauthenticated Visitor State vs Authenticated Member State */}
        {!isAuthenticated ? (
          /* Public Visitor Mode -> Prominent "Sign In / Join" Button */
          <button
            onClick={() => onNavigate('login')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-ink text-canvas hover:bg-ink-dark rounded-badge text-xs font-mono font-semibold transition-all shadow-subtle border border-ink"
          >
            <LogIn className="w-3.5 h-3.5 text-accent-success" />
            <span>Sign In / Join</span>
          </button>
        ) : (
          /* Authenticated Member Controls */
          <>
            {/* Notification Bell (Live DB Notifications) */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1.5 rounded-badge hover:bg-canvas text-ink border border-transparent hover:border-muted-ui transition-colors relative"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-accent-danger rounded-full"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-1.5 w-80 bg-surface border border-muted-ui rounded-card shadow-modal py-2 z-50 font-sans">
                  <div className="px-3 py-1.5 border-subtle-b flex justify-between items-center font-mono">
                    <span className="text-xs font-semibold text-ink">Notifications</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-accent-success bg-canvas px-1.5 py-0.5 rounded border border-muted-ui">
                        {unreadCount} unread
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[10px] text-ink-muted hover:text-ink underline"
                        >
                          Read all
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-muted-ui/30 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-ink-muted font-mono text-center">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 text-xs hover:bg-canvas transition-colors cursor-pointer ${
                            n.isRead ? 'opacity-70' : ''
                          }`}
                          onClick={() => handleMarkRead(n)}
                        >
                          <p className="font-semibold text-ink flex items-center gap-1.5">
                            {!n.isRead && (
                              <span className="w-1.5 h-1.5 rounded-full bg-accent-success flex-shrink-0"></span>
                            )}
                            <span>{n.title}</span>
                          </p>
                          <p className="text-ink-muted text-[11px] mt-1 font-mono leading-snug">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown (GitHub-style top-right menu) */}
            {user && (
              <div className="relative pl-2 border-subtle-l">
                <button
                  type="button"
                  onClick={() => {
                    setShowAccountMenu(!showAccountMenu);
                    setShowNotifications(false);
                  }}
                  className="flex items-center gap-2 hover:bg-canvas px-1.5 py-1 rounded-badge border border-transparent hover:border-muted-ui transition-colors"
                  title={`Account menu (@${user.username})`}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-7 h-7 rounded-full object-cover border border-muted-ui bg-canvas"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-ink text-canvas font-mono text-xs flex items-center justify-center font-bold">
                      {user.username.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="hidden md:block text-left">
                    <div className="text-xs font-semibold text-ink leading-none">{user.fullName.split(' ')[0]}</div>
                    <div className="text-[10px] font-mono text-ink-muted leading-tight mt-0.5">
                      {user.role}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-ink-muted hidden md:block" />
                </button>

                {showAccountMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowAccountMenu(false)}
                    />
                    <div className="absolute right-0 mt-1.5 w-60 bg-surface border border-muted-ui rounded-card shadow-modal py-1.5 z-50 font-sans text-xs">
                      <div className="px-3.5 py-2.5 border-subtle-b">
                        <div className="font-bold text-ink truncate">{user.fullName}</div>
                        <div className="text-[11px] font-mono text-ink-muted truncate">@{user.username}</div>
                        <div className="text-[10px] font-mono text-ink-muted/80 truncate mt-0.5">{user.email}</div>
                      </div>

                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountMenu(false);
                            onOpenProfile?.(user.username);
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-canvas text-ink flex items-center gap-2.5 transition-colors"
                        >
                          <UserIcon className="w-3.5 h-3.5 text-ink-muted" />
                          <span>Your Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountMenu(false);
                            onNavigate('settings');
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-canvas text-ink flex items-center gap-2.5 transition-colors"
                        >
                          <Settings className="w-3.5 h-3.5 text-ink-muted" />
                          <span>Account Settings</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleTheme();
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-canvas text-ink flex items-center justify-between transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            {theme === 'dark' ? (
                              <Sun className="w-3.5 h-3.5 text-accent-warning" />
                            ) : (
                              <Moon className="w-3.5 h-3.5 text-ink-muted" />
                            )}
                            <span>Appearance</span>
                          </span>
                          <span className="text-[10px] font-mono text-ink-muted uppercase">
                            {theme === 'dark' ? 'Dark' : 'Light'}
                          </span>
                        </button>
                      </div>

                      <div className="pt-1 border-subtle-t">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAccountMenu(false);
                            logout();
                            onNavigate('landing');
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-accent-danger-soft text-accent-danger flex items-center gap-2.5 transition-colors font-semibold"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </header>
  );
};
