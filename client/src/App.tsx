import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StudioProvider, useStudio } from './context/StudioContext';
import { AgentNavigationAction } from './types';
import { Bot } from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { MobileDrawer } from './components/layout/MobileDrawer';
import { HubAgentDrawer } from './components/agent/HubAgentDrawer';
import { LoginPage } from './components/auth/LoginPage';
import { PublicLanding } from './components/dashboards/PublicLanding';
import { LearnerDashboard } from './components/dashboards/LearnerDashboard';
import { InstructorDashboard } from './components/dashboards/InstructorDashboard';
import { ModeratorConsole } from './components/dashboards/ModeratorConsole';
import { AdminPanel } from './components/dashboards/AdminPanel';
import { CommunityView } from './components/community/CommunityView';
import { LearningView } from './components/learning/LearningView';
import { ProjectsView } from './components/projects/ProjectsView';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { CertificatesView } from './components/certificates/CertificatesView';
import { DownloadsView } from './components/downloads/DownloadsView';
import { ProfileView } from './components/profile/ProfileView';
import { SettingsView } from './components/settings/SettingsView';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AgenticCursor } from './components/common/AgenticCursor';

const VIEW_TO_PATH: Record<string, string> = {
  landing: '/',
  dashboard: '/dashboard',
  login: '/login',
  community: '/community',
  learning: '/learning',
  projects: '/projects',
  studio: '/studio',
  certificates: '/certificates',
  downloads: '/downloads',
  settings: '/settings',
  'instructor-submissions': '/dashboard/instructor',
  'moderation-queue': '/dashboard/moderator',
  'admin-governance': '/dashboard/admin',
};

function parsePath(pathname: string): { view: string; profileUsername?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/profile/')) {
    return { view: 'profile', profileUsername: decodeURIComponent(clean.slice('/profile/'.length)) };
  }
  switch (clean) {
    case '/':
      return { view: 'landing' };
    case '/login':
      return { view: 'login' };
    case '/community':
      return { view: 'community' };
    case '/learning':
      return { view: 'learning' };
    case '/projects':
      return { view: 'projects' };
    case '/studio':
      return { view: 'studio' };
    case '/certificates':
      return { view: 'certificates' };
    case '/downloads':
      return { view: 'downloads' };
    case '/settings':
      return { view: 'settings' };
    case '/dashboard/learner':
    case '/dashboard':
      return { view: 'dashboard' };
    case '/dashboard/instructor':
      return { view: 'instructor-submissions' };
    case '/dashboard/moderator':
      return { view: 'moderation-queue' };
    case '/dashboard/admin':
      return { view: 'admin-governance' };
    default:
      return { view: 'landing' };
  }
}

const MainLayout: React.FC = () => {
  const { role, isAuthenticated, isLoading } = useAuth();
  const { setLanguageMode } = useStudio();
  const [routeState, setRouteState] = useState<{ view: string; profileUsername?: string }>(() =>
    parsePath(typeof window !== 'undefined' ? window.location.pathname : '/')
  );
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [isAgentOpen, setIsAgentOpen] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);

  const currentView = routeState.view;

  const navigate = useCallback((view: string, profileUsername?: string) => {
    setRouteState({ view, profileUsername });
    if (typeof window !== 'undefined') {
      const targetPath =
        view === 'profile' && profileUsername
          ? `/profile/${encodeURIComponent(profileUsername)}`
          : VIEW_TO_PATH[view] || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view, profileUsername }, '', targetPath);
      }
    }
  }, []);

  const openProfile = useCallback(
    (username: string) => {
      navigate('profile', username);
    },
    [navigate]
  );

  // Sync browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRouteState(parsePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Align default root view once auth finishes loading
  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated && currentView === 'landing' && window.location.pathname === '/') {
        navigate('dashboard');
      } else if (!isAuthenticated && currentView === 'dashboard') {
        navigate('landing');
      }
    }
  }, [isAuthenticated, isLoading, currentView, navigate]);

  const renderDashboardByRole = () => {
    switch (role) {
      case 'VISITOR':
        return <PublicLanding onNavigate={navigate} />;
      case 'LEARNER':
        return <LearnerDashboard onNavigate={navigate} onOpenAgent={() => setIsAgentOpen(true)} />;
      case 'INSTRUCTOR':
        return <InstructorDashboard />;
      case 'MODERATOR':
        return <ModeratorConsole />;
      case 'ADMIN':
        return <AdminPanel />;
      default:
        return <PublicLanding onNavigate={navigate} />;
    }
  };

  const renderActiveView = () => {
    switch (currentView) {
      case 'login':
        return <LoginPage onNavigate={navigate} />;
      case 'dashboard':
        return renderDashboardByRole();
      case 'landing':
        return <PublicLanding onNavigate={navigate} />;
      case 'community':
        return (
          <CommunityView
            onNavigate={navigate}
            initialSearchQuery={globalSearchQuery}
            onOpenProfile={openProfile}
          />
        );
      case 'learning':
        return (
          <LearningView
            onOpenStudio={() => navigate('studio')}
            onNavigateToCertificates={() => navigate('certificates')}
            onNavigate={navigate}
          />
        );
      case 'projects':
        return <ProjectsView onOpenAgent={() => setIsAgentOpen(true)} onNavigate={navigate} />;
      case 'studio':
        return <StudioWorkspace onOpenAgent={() => setIsAgentOpen(true)} onNavigate={navigate} />;
      case 'certificates':
        return <CertificatesView />;
      case 'downloads':
        return <DownloadsView />;
      case 'settings':
        return <SettingsView onNavigate={navigate} onOpenProfile={openProfile} />;
      case 'profile':
        return (
          <ProfileView
            username={routeState.profileUsername || 'david.learner'}
            onBack={() => window.history.back()}
            onNavigate={navigate}
          />
        );
      case 'instructor-submissions':
        return <InstructorDashboard />;
      case 'moderation-queue':
        return <ModeratorConsole />;
      case 'admin-governance':
        return <AdminPanel />;
      default:
        return renderDashboardByRole();
    }
  };

  return (
    <div className="h-screen bg-canvas text-ink flex flex-col font-sans transition-colors overflow-hidden">
      <Navbar
        currentView={currentView}
        onNavigate={navigate}
        isAgentOpen={isAgentOpen}
        onToggleAgent={() => setIsAgentOpen(!isAgentOpen)}
        isMobileDrawerOpen={isMobileDrawerOpen}
        onToggleMobileDrawer={() => setIsMobileDrawerOpen(!isMobileDrawerOpen)}
        onGlobalSearch={setGlobalSearchQuery}
        onOpenProfile={openProfile}
      />

      <MobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        currentView={currentView}
        onNavigate={navigate}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar currentView={currentView} onNavigate={navigate} />

        <main className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden bg-canvas transition-colors">
          {renderActiveView()}
        </main>
      </div>

      <HubAgentDrawer
        isOpen={isAgentOpen}
        onClose={() => setIsAgentOpen(false)}
        currentView={currentView}
        onNavigate={(view) => {
          navigate(view);
          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setIsAgentOpen(false);
          }
        }}
        onExecuteAction={(action: AgentNavigationAction) => {
          const targetMap: Record<string, string> = {
            home: 'landing',
            instructor: 'instructor-submissions',
            moderator: 'moderation-queue',
            admin: 'admin-governance',
          };
          if (action.target === 'studio' && action.studioMode) {
            setLanguageMode(action.studioMode);
            navigate('studio');
          } else if (action.target === 'community' && action.searchQuery) {
            setGlobalSearchQuery(action.searchQuery);
            navigate('community');
          } else if (action.target === 'profile' && action.username) {
            openProfile(action.username);
          } else {
            navigate(targetMap[action.target] || action.target);
          }
          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setIsAgentOpen(false);
          }
        }}
      />

      {/* Floating Bottom-Right HubAgent Bubble */}
      {!isAgentOpen && (
        <button
          type="button"
          onClick={() => setIsAgentOpen(true)}
          aria-label="Open HubAgent assistant"
          title="Ask HubAgent — AI Tutor, Code Assistant & Site Guide"
          className="fixed bottom-5 right-5 z-40 group flex items-center gap-2 rounded-full bg-ink text-canvas border border-muted-ui shadow-modal pl-3.5 pr-4 py-2.5 hover:bg-ink-dark transition-all active:scale-95"
        >
          <span className="relative flex items-center justify-center">
            <Bot className="w-5 h-5 text-accent-warning" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent-success border border-ink" />
          </span>
          <span className="text-xs font-semibold tracking-tight hidden sm:inline">
            HubAgent
          </span>
        </button>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <StudioProvider>
            <AgenticCursor />
            <MainLayout />
          </StudioProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
