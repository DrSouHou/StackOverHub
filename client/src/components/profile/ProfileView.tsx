import React, { useEffect, useState } from 'react';
import { PublicProfile } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  FolderGit2,
  MessageSquare,
  ExternalLink,
  Layers,
  Calendar,
  GitBranch,
  AlertCircle,
  BookOpen,
  Link2,
  Settings,
  ThumbsUp,
} from 'lucide-react';

interface ProfileViewProps {
  username: string;
  onBack: () => void;
  onNavigate: (view: string) => void;
}

type ProfileTab = 'overview' | 'projects' | 'discussions' | 'credentials';

export const ProfileView: React.FC<ProfileViewProps> = ({ username, onBack, onNavigate }) => {
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError('');
      try {
        const data = await api.getPublicProfile(username);
        if (active) setProfile(data);
      } catch (err: any) {
        if (active) setError(err?.message || 'Unable to load developer profile.');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [username]);

  if (isLoading) {
    return (
      <div className="flex-1 bg-canvas p-8 text-center font-mono text-xs text-ink-muted">
        Loading developer profile @{username}...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex-1 bg-canvas p-6 max-w-4xl mx-auto w-full">
        <button
          onClick={onBack}
          className="mb-4 text-xs font-mono text-ink-muted hover:text-ink flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
        <div className="bg-surface border border-muted-ui rounded-card p-8 text-center space-y-2">
          <AlertCircle className="w-6 h-6 text-accent-danger mx-auto" />
          <h2 className="text-sm font-bold text-ink">Profile not found</h2>
          <p className="text-xs text-ink-muted">
            {error || `No developer found with username "@${username}".`}
          </p>
        </div>
      </div>
    );
  }

  const isOwnProfile = Boolean(currentUser && currentUser.username === profile.username);

  // Build real 16-week (112-day) contribution activity heatmap from actual timestamps
  const weeks = 16;
  const days = 7;
  const totalDays = weeks * days;
  const activityMap = profile.activityMap || {};
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const heatmapCells = Array.from({ length: totalDays }).map((_, idx) => {
    const daysAgo = totalDays - 1 - idx;
    const d = new Date(today.getTime() - daysAgo * 86400000);
    const key = d.toISOString().slice(0, 10);
    const count = activityMap[key] || 0;
    return { date: key, count };
  });

  const totalActivity =
    profile.stats.totalContributions ??
    heatmapCells.reduce((acc, cell) => acc + cell.count, 0);

  const tabs: { id: ProfileTab; label: string; icon: any; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'projects', label: 'Projects', icon: FolderGit2, count: profile.projects.length },
    { id: 'discussions', label: 'Discussions', icon: MessageSquare, count: profile.posts.length },
    {
      id: 'credentials',
      label: 'Certificates & Skills',
      icon: Award,
      count: profile.certificates.length + profile.skills.length,
    },
  ];

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full transition-colors">
      {/* Top GitHub-style underline navigation tabs */}
      <div className="flex items-center justify-between gap-4 border-subtle-b mb-6 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          <button
            onClick={onBack}
            className="mr-2 p-1.5 rounded-badge text-ink-muted hover:text-ink hover:bg-surface transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-2.5 text-xs font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                  active
                    ? 'border-b-ink text-ink font-bold'
                    : 'border-b-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-surface border border-muted-ui text-ink-muted">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main GitHub-style 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* LEFT SIDEBAR: Identity Card */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="flex lg:flex-col items-center lg:items-start gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="w-20 h-20 lg:w-56 lg:h-56 rounded-full object-cover border-2 border-muted-ui bg-surface shadow-card flex-shrink-0"
              />
            ) : (
              <div className="w-20 h-20 lg:w-56 lg:h-56 rounded-full bg-ink text-canvas font-mono font-bold text-2xl lg:text-6xl flex items-center justify-center border-2 border-muted-ui shadow-card flex-shrink-0">
                {(profile.username || profile.fullName || 'SO').slice(0, 2).toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <h1 className="text-xl lg:text-2xl font-bold text-ink tracking-tight leading-tight">
                {profile.fullName}
              </h1>
              <p className="text-sm font-mono text-ink-muted mt-0.5">@{profile.username}</p>
              <span className="inline-block mt-2 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-surface border border-muted-ui text-accent-success font-bold">
                {profile.role}
              </span>
            </div>
          </div>

          {profile.headline && (
            <p className="text-xs font-medium text-ink">{profile.headline}</p>
          )}
          {profile.bio && (
            <p className="text-xs text-ink-muted leading-relaxed">{profile.bio}</p>
          )}

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="w-full py-1.5 px-3 bg-surface hover:bg-surface-hover border border-muted-ui hover:border-ink rounded-badge text-xs font-semibold text-ink flex items-center justify-center gap-1.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          )}

          {/* Quick Stats Row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-ink-muted pt-1">
            <span
              title="Earned from real activity: +50 per certificate, +25 per accepted answer, +20 per passed challenge, +10 per discussion, +5 per comment"
              className="cursor-help underline decoration-dotted decoration-muted-ui"
            >
              <strong className="text-ink">{profile.reputation}</strong> pts
            </span>
            <span>•</span>
            <span>
              <strong className="text-ink">{profile.stats.certificatesCount}</strong> certs
            </span>
            <span>•</span>
            <span>
              <strong className="text-ink">{profile.stats.postsCount}</strong> posts
            </span>
          </div>

          {/* Metadata Links */}
          <div className="pt-3 border-subtle-t space-y-2 text-xs font-mono text-ink-muted">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Joined {new Date(profile.createdAt).toLocaleDateString()}</span>
            </div>
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-ink hover:underline truncate"
              >
                <GitBranch className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{profile.githubUrl.replace(/^https?:\/\//, '')}</span>
                <ExternalLink className="w-3 h-3 flex-shrink-0 text-ink-muted" />
              </a>
            )}
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-ink hover:underline truncate"
              >
                <Link2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{profile.linkedinUrl.replace(/^https?:\/\//, '')}</span>
                <ExternalLink className="w-3 h-3 flex-shrink-0 text-ink-muted" />
              </a>
            )}
          </div>
        </aside>

        {/* RIGHT CONTENT AREA */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-6 min-w-0">
          {activeTab === 'overview' && (
            <>
              {/* Pinned / Public Projects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider">
                    Pinned &amp; Public Projects
                  </h2>
                  {profile.projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('projects')}
                      className="text-[11px] font-mono text-ink-muted hover:text-ink underline"
                    >
                      View all ({profile.projects.length})
                    </button>
                  )}
                </div>

                {profile.projects.length === 0 ? (
                  <div className="bg-surface border border-muted-ui rounded-card p-6 text-center text-xs text-ink-muted font-mono">
                    No public projects yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {profile.projects.slice(0, 4).map((proj) => (
                      <div
                        key={proj.id}
                        onClick={() => onNavigate('projects')}
                        className="bg-surface border border-muted-ui hover:border-ink rounded-card p-4 cursor-pointer transition-colors flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-bold text-ink flex items-center gap-1.5 truncate">
                              <FolderGit2 className="w-3.5 h-3.5 text-accent-warning flex-shrink-0" />
                              <span className="truncate">{proj.title}</span>
                            </span>
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-full bg-canvas border border-muted-ui text-ink-muted flex-shrink-0">
                              {proj.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-ink-muted line-clamp-2 leading-relaxed">
                            {proj.description}
                          </p>
                        </div>
                        <div className="space-y-1 pt-1">
                          <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden border border-muted-ui">
                            <div
                              className="h-full bg-accent-success"
                              style={{ width: `${proj.progressPercent}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted">
                            <span>{proj.progressPercent}% completed</span>
                            {proj.repoUrl && <span className="text-ink">Repo ↗</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Contribution Activity Heatmap (GitHub-inspired) */}
              <div className="bg-surface border border-muted-ui rounded-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider">
                    Platform Activity ({totalActivity} contributions)
                  </h2>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-ink-muted">
                    <span>Less</span>
                    <span className="w-2.5 h-2.5 rounded-sm bg-canvas border border-muted-ui/60" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-success/30 border border-accent-success/30" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-success/60 border border-accent-success/50" />
                    <span className="w-2.5 h-2.5 rounded-sm bg-accent-success border border-accent-success" />
                    <span>More</span>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="inline-grid grid-flow-col gap-1" style={{ gridTemplateRows: `repeat(${days}, minmax(0, 1fr))` }}>
                    {heatmapCells.map((cell) => {
                      const cls =
                        cell.count >= 4
                          ? 'bg-accent-success border-accent-success'
                          : cell.count >= 2
                          ? 'bg-accent-success/65 border-accent-success/50'
                          : cell.count === 1
                          ? 'bg-accent-success/35 border-accent-success/40'
                          : 'bg-canvas border-muted-ui/50';
                      return (
                        <span
                          key={cell.date}
                          className={`w-3 h-3 rounded-sm border ${cls}`}
                          title={
                            cell.count === 0
                              ? `${cell.date}: No activity`
                              : `${cell.date}: ${cell.count} contribution${cell.count === 1 ? '' : 's'}`
                          }
                        />
                      );
                    })}
                  </div>
                </div>
                <p className="text-[10px] font-mono text-ink-muted">
                  Real daily activity from posts, comments, enrollments, challenges, projects, and earned certificates (last 16 weeks).
                </p>
              </div>

              {/* Recent Discussions Preview */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider">
                    Recent Discussions ({profile.posts.length})
                  </h2>
                  {profile.posts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('discussions')}
                      className="text-[11px] font-mono text-ink-muted hover:text-ink underline"
                    >
                      View all ({profile.posts.length})
                    </button>
                  )}
                </div>

                {profile.posts.length === 0 ? (
                  <div className="bg-surface border border-muted-ui rounded-card p-6 text-center text-xs text-ink-muted font-mono">
                    No community discussions authored yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {profile.posts.slice(0, 3).map((p) => (
                      <div
                        key={p.id}
                        onClick={() => onNavigate('community')}
                        className="bg-surface border border-muted-ui hover:border-ink rounded-card p-3.5 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted mb-1">
                          <span>
                            {p.type} • {p.category}
                            {p.createdAt ? ` • ${new Date(p.createdAt).toLocaleDateString()}` : ''}
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="flex items-center gap-1 text-accent-success font-semibold">
                              <ThumbsUp className="w-3 h-3" /> {p.voteScore}
                            </span>
                            {p.commentCount !== undefined && (
                              <span className="flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" /> {p.commentCount}
                              </span>
                            )}
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-ink">{p.title}</h3>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Earned Certificates Preview */}
              {profile.certificates.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider">
                    Verified Credentials ({profile.certificates.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {profile.certificates.slice(0, 2).map((cert) => (
                      <div
                        key={cert.id}
                        onClick={() => onNavigate('certificates')}
                        className="p-3.5 bg-surface border border-muted-ui hover:border-ink rounded-card cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                          <span className="font-bold text-ink">{cert.certificateNumber}</span>
                          <span className="text-accent-success font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-ink">{cert.skillName}</h3>
                        <p className="text-[10px] font-mono text-ink-muted mt-1">{cert.domain}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'projects' && (
            <div className="space-y-3">
              {profile.projects.length === 0 ? (
                <div className="bg-surface border border-muted-ui rounded-card p-8 text-center text-xs text-ink-muted font-mono">
                  No public projects published yet.
                </div>
              ) : (
                profile.projects.map((proj) => (
                  <div
                    key={proj.id}
                    onClick={() => onNavigate('projects')}
                    className="bg-surface border border-muted-ui hover:border-ink rounded-card p-4 cursor-pointer transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                        <FolderGit2 className="w-4 h-4 text-accent-warning" />
                        {proj.title}
                      </h3>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-canvas border border-muted-ui text-ink-muted">
                        {proj.status}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">{proj.description}</p>
                    <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted pt-1">
                      <span className="text-accent-success font-semibold">{proj.progressPercent}% done</span>
                      {proj.repoUrl && <span className="text-ink hover:underline">Repository ↗</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'discussions' && (
            <div className="space-y-3">
              {profile.posts.length === 0 ? (
                <div className="bg-surface border border-muted-ui rounded-card p-8 text-center text-xs text-ink-muted font-mono">
                  No community discussions authored yet.
                </div>
              ) : (
                profile.posts.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => onNavigate('community')}
                    className="bg-surface border border-muted-ui hover:border-ink rounded-card p-4 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted mb-1">
                      <span>
                        {p.type} • {p.category}
                        {p.createdAt ? ` • ${new Date(p.createdAt).toLocaleDateString()}` : ''}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-accent-success font-semibold">
                          <ThumbsUp className="w-3 h-3" /> {p.voteScore}
                        </span>
                        {p.commentCount !== undefined && (
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> {p.commentCount}
                          </span>
                        )}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-ink">{p.title}</h3>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'credentials' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-accent-success" />
                  Verifiable Certificates ({profile.certificates.length})
                </h2>
                {profile.certificates.length === 0 ? (
                  <div className="bg-surface border border-muted-ui rounded-card p-6 text-center text-xs text-ink-muted font-mono">
                    No certificates earned yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {profile.certificates.map((cert) => (
                      <div
                        key={cert.id}
                        onClick={() => onNavigate('certificates')}
                        className="p-4 bg-surface border border-muted-ui hover:border-ink rounded-card cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                          <span className="font-bold text-ink">{cert.certificateNumber}</span>
                          <span className="text-accent-success font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-ink">{cert.skillName}</h3>
                        <p className="text-[11px] text-ink-muted mt-0.5">{cert.criteriaLevel}</p>
                        <p className="text-[10px] font-mono text-ink-muted mt-1.5">
                          Issued {new Date(cert.issueDate).toLocaleDateString()} • {cert.domain}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-xs font-bold text-ink font-mono uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  Skill Portfolio ({profile.skills.length})
                </h2>
                {profile.skills.length === 0 ? (
                  <div className="bg-surface border border-muted-ui rounded-card p-6 text-center text-xs text-ink-muted font-mono">
                    No skills tracked yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {profile.skills.map((s) => (
                      <div key={s.id} className="p-3.5 bg-surface border border-muted-ui rounded-card">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold text-ink">{s.name}</span>
                          <span className="text-[10px] font-mono text-accent-success font-semibold">
                            {s.progress}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden border border-muted-ui">
                          <div
                            className="h-full bg-accent-success"
                            style={{ width: `${s.progress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted mt-1.5">
                          <span>{s.domain} • {s.level}</span>
                          <span>{s.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
