import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStudio } from '../../context/StudioContext';
import { Course, Project, Certificate } from '../../types';
import { api } from '../../services/api';
import {
  Terminal,
  BookOpen,
  Award,
  FolderGit2,
  Code2,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Play,
} from 'lucide-react';

interface LearnerDashboardProps {
  onNavigate: (view: string) => void;
  onOpenAgent?: () => void;
}

interface ChallengeItem {
  id: string;
  title: string;
  instructions: string;
  difficulty: string;
  type: string;
  validationCriteria: string;
  initialCode?: string;
  course?: { id: string; title: string; domain: string };
  submission?: {
    id: string;
    status: string;
    score?: number;
    feedback?: string;
    createdAt: string;
  } | null;
}

export const LearnerDashboard: React.FC<LearnerDashboardProps> = ({ onNavigate, onOpenAgent }) => {
  const { user } = useAuth();
  const { startChallenge } = useStudio();
  const [courses, setCourses] = useState<Course[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [pendingChallenges, setPendingChallenges] = useState<ChallengeItem[]>([]);
  const [submittedChallenges, setSubmittedChallenges] = useState<ChallengeItem[]>([]);
  const [completedChallenges, setCompletedChallenges] = useState<ChallengeItem[]>([]);

  const fetchData = async () => {
    try {
      const [c, p, certs, ch] = await Promise.all([
        api.getCourses(),
        api.getProjects(),
        api.getCertificates(),
        api.getMyChallenges().catch(() => ({ pending: [], submitted: [], completed: [] })),
      ]);
      setCourses(c);
      setProjects(p);
      setCertificates(certs);
      setPendingChallenges(ch.pending || []);
      setSubmittedChallenges(ch.submitted || []);
      setCompletedChallenges(ch.completed || []);
    } catch (err) {
      console.error('Failed to load learner dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const enrolledCourses = courses.filter((c) => c.enrollment);
  const completedCoursesCount = enrolledCourses.filter(
    (c) => c.enrollment?.status === 'COMPLETED' || (c.enrollment?.progressPercent || 0) >= 100
  ).length;
  const joinedProjects = projects.filter(
    (p: any) =>
      user &&
      (p.owner?.id === user.id ||
        p.ownerId === user.id ||
        (Array.isArray(p.members) &&
          p.members.some((m: any) => m.userId === user.id || m.user?.id === user.id)))
  );
  const totalProjectTasks = joinedProjects.reduce((sum, p) => sum + (p.taskStats?.total || 0), 0);
  const completedProjectTasks = joinedProjects.reduce((sum, p) => sum + (p.taskStats?.completed || 0), 0);
  const latestCert = certificates[0] || null;

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none space-y-6 transition-colors">
      {/* Welcome Banner */}
      <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 font-mono text-xs">
            <span className="text-accent-success font-bold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-accent-success"></span>
              Learner Workspace
            </span>
            <span className="text-ink-muted">•</span>
            <span className="text-ink-muted">Reputation: {user?.reputation ?? 0}</span>
          </div>

          <h1 className="text-xl font-bold text-ink tracking-tight font-sans">
            Welcome back, {user?.fullName || 'Learner'}
          </h1>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-2xl font-sans">
            Continue your enrolled tracks, submit practical coding challenges, track project tasks, or launch the browser IDE.
          </p>
        </div>

        {/* Quick Launch Buttons */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            onClick={() => onNavigate('studio')}
            className="px-4 py-2 bg-ink hover:bg-ink-dark text-canvas font-semibold rounded-badge transition-colors flex items-center gap-2 shadow-subtle border border-ink"
          >
            <Code2 className="w-4 h-4 text-accent-warning" />
            <span>Launch Studio IDE</span>
          </button>

          {onOpenAgent && (
            <button
              onClick={onOpenAgent}
              className="px-3 py-2 bg-canvas hover:bg-surface border border-muted-ui text-ink rounded-badge transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent-warning" />
              <span>Ask Tutor</span>
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row (Live API Data) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Active Tracks</span>
          <div className="text-2xl font-bold text-ink mt-1">{enrolledCourses.length}</div>
          <span className="text-[10px] text-accent-success font-semibold">{completedCoursesCount} completed</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Challenges Passed</span>
          <div className="text-2xl font-bold text-ink mt-1">{completedChallenges.length}</div>
          <span className="text-[10px] text-accent-warning font-semibold">{pendingChallenges.length} pending</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Joined Projects</span>
          <div className="text-2xl font-bold text-ink mt-1">{joinedProjects.length}</div>
          <span className="text-[10px] text-ink-muted font-semibold">
            {joinedProjects.length > 0
              ? `${Math.max(0, totalProjectTasks - completedProjectTasks)} active tasks`
              : `${projects.length} public available`}
          </span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Verified Certificates</span>
          <div className="text-2xl font-bold text-ink mt-1">{certificates.length}</div>
          <span className="text-[10px] text-accent-success font-semibold">{courses.length} tracks open</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Learning Paths & Real Challenges (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-surface border border-muted-ui rounded-card p-5">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-4 font-mono">
              <h2 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-accent-success" />
                Active Learning Paths &amp; Progress
              </h2>
              <button onClick={() => onNavigate('learning')} className="text-[11px] text-ink hover:underline">
                Explore Tracks →
              </button>
            </div>

            <div className="space-y-4">
              {enrolledCourses.length > 0 ? (
                enrolledCourses.map((c) => (
                  <div key={c.id} className="p-4 bg-canvas border border-muted-ui rounded-badge">
                    <div className="flex items-center justify-between mb-1.5 font-mono text-xs">
                      <span className="font-bold text-ink">{c.title}</span>
                      <span className="text-accent-success font-bold">
                        {c.enrollment?.progressPercent || 0}%
                      </span>
                    </div>

                    <div className="w-full h-2 bg-surface rounded-full overflow-hidden border border-muted-ui mb-3">
                      <div
                        className="h-full bg-accent-success transition-all duration-300"
                        style={{ width: `${c.enrollment?.progressPercent || 0}%` }}
                      ></div>
                    </div>

                    <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                      <span>Status: {c.enrollment?.status}</span>
                      <button
                        onClick={() => onNavigate('learning')}
                        className="text-ink hover:underline font-semibold flex items-center gap-1"
                      >
                        <span>Continue Lessons</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-canvas border border-muted-ui rounded-badge text-xs font-mono text-ink-muted text-center">
                  No courses enrolled yet. Head to Learning Paths to begin!
                </div>
              )}
            </div>
          </div>

          {/* REAL Database-Backed Practical Challenges */}
          <div className="bg-surface border border-muted-ui rounded-card p-5 space-y-3">
            <div className="flex items-center justify-between pb-3 border-subtle-b font-mono">
              <h2 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-accent-warning" />
                Practical Challenges
              </h2>
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="bg-canvas px-1.5 py-0.5 rounded border border-muted-ui text-accent-warning font-bold">
                  {pendingChallenges.length} Pending
                </span>
                {completedChallenges.length > 0 && (
                  <span className="bg-accent-success-soft px-1.5 py-0.5 rounded border border-accent-success/40 text-accent-success font-bold">
                    {completedChallenges.length} Done
                  </span>
                )}
              </div>
            </div>

            {pendingChallenges.length === 0 ? (
              <div className="p-5 bg-canvas border border-muted-ui rounded-badge text-center space-y-1">
                <CheckCircle2 className="w-5 h-5 text-accent-success mx-auto" />
                <p className="text-xs font-bold text-ink">All caught up!</p>
                <p className="text-[11px] text-ink-muted font-mono">
                  {submittedChallenges.length > 0
                    ? `${submittedChallenges.length} submission(s) awaiting instructor review.`
                    : 'You have completed every available challenge.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingChallenges.slice(0, 4).map((ch) => (
                  <div
                    key={ch.id}
                    className="p-3.5 bg-canvas border border-muted-ui rounded-badge flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-[9px] font-mono uppercase bg-accent-warning-soft text-accent-warning px-1.5 py-0.2 rounded font-bold border border-accent-warning/40">
                          {ch.type.replace('_', ' ')}
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-surface border border-muted-ui text-ink-muted">
                          {ch.difficulty}
                        </span>
                        {ch.course && (
                          <span className="text-[10px] font-mono text-ink-muted truncate">
                            • {ch.course.title}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-ink">{ch.title}</h3>
                      <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed line-clamp-2">
                        {ch.instructions}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          startChallenge({
                            id: ch.id,
                            title: ch.title,
                            instructions: ch.instructions,
                            difficulty: ch.difficulty,
                            type: ch.type,
                            validationCriteria: ch.validationCriteria,
                            initialCode: ch.initialCode,
                            courseTitle: ch.course?.title,
                            courseDomain: ch.course?.domain,
                          });
                          onNavigate('studio');
                        }}
                        className="px-3 py-1.5 bg-ink text-canvas hover:bg-ink-dark rounded-badge text-xs font-mono font-semibold flex items-center gap-1"
                        title="Open this challenge in Studio, test your solution, and submit once checks pass"
                      >
                        <Play className="w-3 h-3 text-accent-success" />
                        <span>Solve &amp; Submit in Studio</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Submitted / Under Review section */}
            {submittedChallenges.length > 0 && (
              <div className="pt-2 border-subtle-t space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-ink-muted font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3 text-accent-warning" />
                  Awaiting Instructor Review ({submittedChallenges.length})
                </span>
                {submittedChallenges.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-2.5 bg-canvas/70 border border-muted-ui rounded-badge flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-ink truncate">{ch.title}</span>
                    <span className="text-[10px] font-mono text-accent-warning font-semibold flex-shrink-0">
                      Under Review
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Joined Projects & Certificates (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-subtle">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-3 font-mono">
              <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-accent-success" />
                Verified Credential
              </h3>
              <button onClick={() => onNavigate('certificates')} className="text-[11px] text-ink hover:underline">
                View All →
              </button>
            </div>

            {latestCert ? (
              <div className="p-4 bg-canvas border border-muted-ui rounded-badge text-center">
                <div className="w-10 h-10 rounded-full bg-accent-success-soft text-accent-success mx-auto flex items-center justify-center mb-2 border border-accent-success/40">
                  <Award className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-ink leading-tight mb-1">
                  {latestCert.skill?.name || 'Verified Skill'}
                </h4>
                <p className="text-[10px] font-mono text-ink-muted mb-2">
                  ID: {latestCert.certificateNumber}
                </p>
                <span className="text-[10px] font-mono text-accent-success font-semibold bg-accent-success-soft px-2 py-0.5 rounded border border-accent-success/40 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {latestCert.status === 'VALID' ? 'Verified' : latestCert.status}
                </span>
              </div>
            ) : (
              <div className="p-4 bg-canvas border border-muted-ui rounded-badge text-center text-xs font-mono text-ink-muted">
                No certificates earned yet. Complete a track challenge to unlock your first credential.
              </div>
            )}
          </div>

          <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-subtle">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-3 font-mono">
              <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
                <FolderGit2 className="w-4 h-4 text-accent-warning" />
                Collaborative Projects
              </h3>
              <button onClick={() => onNavigate('projects')} className="text-[11px] text-ink hover:underline">
                Open Projects →
              </button>
            </div>

            <div className="space-y-2.5">
              {joinedProjects.length > 0 ? (
                joinedProjects.slice(0, 2).map((proj) => (
                  <div
                    key={proj.id}
                    onClick={() => onNavigate('projects')}
                    className="p-3 bg-canvas hover:bg-surface-subtle border border-muted-ui rounded-badge transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted mb-1">
                      <span>{proj.status}</span>
                      <span className="text-accent-success font-semibold">
                        {proj.taskStats?.progressPercent || 0}%
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-ink truncate">{proj.title}</h4>
                  </div>
                ))
              ) : (
                <div className="p-3 bg-canvas border border-muted-ui rounded-badge text-xs font-mono text-ink-muted text-center">
                  You haven&apos;t joined any projects yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
