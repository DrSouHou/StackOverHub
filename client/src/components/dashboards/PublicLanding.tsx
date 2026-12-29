import React from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen,
  FolderGit2,
  Award,
  MessageSquare,
  ArrowRight,
  Code2,
  LogIn,
  Download,
} from 'lucide-react';

interface PublicLandingProps {
  onNavigate: (view: string) => void;
}

export const PublicLanding: React.FC<PublicLandingProps> = ({ onNavigate }) => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full select-none space-y-10 sm:space-y-12 pb-16 transition-colors">
      {/* Hero Section */}
      <section className="pt-6 sm:pt-10 pb-4 text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-badge bg-surface border border-muted-ui text-ink text-xs font-mono shadow-subtle">
          <span className="w-2 h-2 rounded-full bg-accent-success animate-pulse"></span>
          <span>Open Technical Learning • Live Multi-Language Studio</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight leading-tight font-sans">
          The Full-Stack Developer Platform Connecting Theory, Code & Verifiable Credentials.
        </h1>

        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed font-sans max-w-2xl mx-auto">
          StackOverHub bridges asking technical questions, taking structured courses, coding in an integrated browser studio, collaborating on production projects, and earning cryptographically verifiable skill certificates.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs pt-2">
          {isAuthenticated ? (
            <button
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2.5 bg-ink hover:bg-ink-dark text-canvas font-semibold rounded-badge transition-all flex items-center gap-2 shadow-subtle border border-ink"
            >
              <span>Continue to {user?.role} Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              className="px-5 py-2.5 bg-ink hover:bg-ink-dark text-canvas font-semibold rounded-badge transition-all flex items-center gap-2 shadow-subtle border border-ink"
            >
              <LogIn className="w-3.5 h-3.5 text-accent-success" />
              <span>Sign In / Create Account</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => onNavigate('studio')}
            className="px-5 py-2.5 bg-surface hover:bg-surface-hover text-ink font-semibold rounded-badge transition-all flex items-center gap-2 border border-muted-ui"
          >
            <Code2 className="w-3.5 h-3.5 text-accent-warning" />
            <span>Launch Studio IDE</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('downloads')}
            className="px-5 py-2.5 bg-surface hover:bg-surface-hover text-ink font-semibold rounded-badge transition-all flex items-center gap-2 border border-muted-ui"
          >
            <Download className="w-3.5 h-3.5 text-accent-success" />
            <span>Download Apps</span>
          </button>
        </div>
      </section>

      {/* Platform Pillars (Bento Grid) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div
          onClick={() => onNavigate('community')}
          className="p-5 bg-surface hover:bg-surface-hover border border-muted-ui rounded-card transition-all cursor-pointer shadow-subtle hover:shadow-card"
        >
          <div className="w-8 h-8 rounded-badge bg-canvas border border-muted-ui flex items-center justify-center mb-3">
            <MessageSquare className="w-4 h-4 text-ink" />
          </div>
          <h3 className="font-bold text-ink text-sm mb-1">Technical Q&A</h3>
          <p className="text-xs text-ink-muted leading-relaxed font-sans">
            Ask precise architectural questions, vote on peer solutions, and earn reputation.
          </p>
        </div>

        <div
          onClick={() => onNavigate('learning')}
          className="p-5 bg-surface hover:bg-surface-hover border border-muted-ui rounded-card transition-all cursor-pointer shadow-subtle hover:shadow-card"
        >
          <div className="w-8 h-8 rounded-badge bg-canvas border border-muted-ui flex items-center justify-center mb-3">
            <BookOpen className="w-4 h-4 text-accent-success" />
          </div>
          <h3 className="font-bold text-ink text-sm mb-1">Learning Paths</h3>
          <p className="text-xs text-ink-muted leading-relaxed font-sans">
            Structured tracks in Web Dev, Databases, and AI with practical coding exercises.
          </p>
        </div>

        <div
          onClick={() => onNavigate('projects')}
          className="p-5 bg-surface hover:bg-surface-hover border border-muted-ui rounded-card transition-all cursor-pointer shadow-subtle hover:shadow-card"
        >
          <div className="w-8 h-8 rounded-badge bg-canvas border border-muted-ui flex items-center justify-center mb-3">
            <FolderGit2 className="w-4 h-4 text-accent-warning" />
          </div>
          <h3 className="font-bold text-ink text-sm mb-1">Team Projects</h3>
          <p className="text-xs text-ink-muted leading-relaxed font-sans">
            Collaborative task boards, milestone tracking, and AI task decomposition.
          </p>
        </div>

        <div
          onClick={() => onNavigate('certificates')}
          className="p-5 bg-surface hover:bg-surface-hover border border-muted-ui rounded-card transition-all cursor-pointer shadow-subtle hover:shadow-card"
        >
          <div className="w-8 h-8 rounded-badge bg-canvas border border-muted-ui flex items-center justify-center mb-3">
            <Award className="w-4 h-4 text-accent-danger" />
          </div>
          <h3 className="font-bold text-ink text-sm mb-1">Verifiable Credentials</h3>
          <p className="text-xs text-ink-muted leading-relaxed font-sans">
            Tamper-proof digital certificates anchored by SHA-256 validation hashes.
          </p>
        </div>
      </section>

      {/* Featured Tracks & Open Projects Showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Track Preview */}
        <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 border-subtle-b mb-4 font-mono">
            <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-accent-success" />
              Featured Learning Path
            </h3>
            <button onClick={() => onNavigate('learning')} className="text-[11px] text-ink hover:underline">
              View Catalog →
            </button>
          </div>

          <div className="bg-canvas border border-muted-ui rounded-badge p-4">
            <div className="flex items-center gap-2 mb-1.5 font-mono text-[10px]">
              <span className="bg-surface px-1.5 py-0.2 rounded border border-muted-ui text-ink font-bold">
                Databases & Backend
              </span>
              <span className="text-ink-muted">Advanced Level</span>
            </div>
            <h4 className="text-sm font-bold text-ink mb-1">
              Backend Engineering with Node.js & Distributed PostgreSQL
            </h4>
            <p className="text-xs text-ink-muted mb-3 font-sans leading-relaxed">
              Build high-throughput REST APIs, enforce zero-trust RBAC middleware, optimize schema relations, and issue cryptographic certifications.
            </p>
            <div className="flex items-center justify-between font-mono text-[11px] pt-2 border-subtle-t text-ink">
              <span>Author: Sarah Lin, PhD</span>
              <span className="text-accent-success font-semibold">Includes Certificate</span>
            </div>
          </div>
        </div>

        {/* Studio Sandbox Preview */}
        <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-5">
          <div className="flex items-center justify-between pb-3 border-subtle-b mb-4 font-mono">
            <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-accent-warning" />
              StackOverHub Studio IDE
            </h3>
            <button onClick={() => onNavigate('studio')} className="text-[11px] text-ink hover:underline">
              Launch Studio →
            </button>
          </div>

          <div className="bg-[#30364F] text-[#F0F0DB] border border-muted-ui rounded-badge p-4 font-mono text-xs">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#434C6E] text-[10px] text-[#ACBAC4]">
              <span>HTML/CSS/JS • Python 3 • C • C++</span>
              <span className="text-accent-success">live execution</span>
            </div>
            <pre className="text-[11px] leading-relaxed overflow-x-auto text-[#E1D9BC]">
{`// Sandboxed Web DOM & Cloud GCC/G++/Python3
window.addEventListener('DOMContentLoaded', () => {
  console.info('Live Studio playground ready.');
});`}
            </pre>
            <div className="mt-3 pt-2 border-t border-[#434C6E] flex justify-between items-center text-[10px] text-[#ACBAC4]">
              <span>Monaco Editor + stdin / stdout</span>
              <span className="text-accent-warning">Console & HubAgent integrated</span>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Get Started CTA */}
      {!isAuthenticated && (
        <section className="bg-surface border border-muted-ui rounded-card p-6 sm:p-8 text-center space-y-3 shadow-subtle">
          <h3 className="text-base sm:text-lg font-bold text-ink font-sans">
            Start Building &amp; Earning Verifiable Credentials
          </h3>
          <p className="text-xs text-ink-muted max-w-xl mx-auto leading-relaxed font-sans">
            Create a free account with GitHub, Google, or email to enroll in learning paths, run code in 10 languages inside StackOverHub Studio, and publish your verified skill portfolio.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3 font-mono text-xs">
            <button
              onClick={() => onNavigate('login')}
              className="px-5 py-2.5 bg-ink hover:bg-ink-dark text-canvas font-semibold rounded-badge transition-colors flex items-center gap-2 border border-ink shadow-subtle"
            >
              <LogIn className="w-3.5 h-3.5 text-accent-success" />
              <span>Create Free Account</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('learning')}
              className="px-5 py-2.5 bg-canvas hover:bg-surface-hover text-ink font-semibold rounded-badge transition-colors border border-muted-ui"
            >
              Browse Learning Paths
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
