import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { api } from '../../services/api';
import {
  UserCog,
  Shield,
  Activity,
  Database,
  Users,
  Award,
  Layers,
  History,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'audit' | 'database'>('users');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadAdminData = async () => {
    setIsLoading(true);
    try {
      const [st, us, logs] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getAdminAuditLogs(),
      ]);
      setStats(st);
      setUsersList(us);
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await api.updateAdminUserRole(userId, newRole);
      alert(`User role updated to ${newRole}`);
      loadAdminData();
    } catch (err) {
      console.error('Update role failed:', err);
    }
  };

  const availableRoles: UserRole[] = ['VISITOR', 'LEARNER', 'INSTRUCTOR', 'MODERATOR', 'ADMIN'];

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none space-y-6 transition-colors">
      {/* Header Bar */}
      <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 font-mono text-xs">
            <span className="text-ink font-bold flex items-center gap-1">
              <UserCog className="w-4 h-4 text-ink" />
              Admin Panel (Administrateur)
            </span>
            <span className="text-ink-muted">•</span>
            <span className="text-ink-muted">Master Governance</span>
          </div>

          <h1 className="text-xl font-bold text-ink tracking-tight font-sans">
            Platform Infrastructure & RBAC Governance
          </h1>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-2xl font-sans">
            Manage user authorization levels, audit cryptographic certificate issuance, oversee community categories, and inspect system audit telemetry.
          </p>
        </div>

        <button
          onClick={loadAdminData}
          className="px-3.5 py-2 bg-canvas hover:bg-surface border border-muted-ui rounded-badge font-mono text-xs font-semibold text-ink flex items-center gap-1.5 shadow-subtle"
        >
          <RefreshCw className="w-3.5 h-3.5 text-ink-muted" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Telemetry Metrics Row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 font-mono">
          <div className="p-4 bg-surface border border-muted-ui rounded-card">
            <span className="text-[10px] text-ink-muted uppercase">Total Users</span>
            <div className="text-2xl font-bold text-ink mt-1">{stats.metrics.totalUsers}</div>
            <span className="text-[10px] text-accent-success font-semibold">5 Active Personas</span>
          </div>

          <div className="p-4 bg-surface border border-muted-ui rounded-card">
            <span className="text-[10px] text-ink-muted uppercase">Posts & Q&A</span>
            <div className="text-2xl font-bold text-ink mt-1">{stats.metrics.totalPosts}</div>
            <span className="text-[10px] text-ink font-semibold">Active threads</span>
          </div>

          <div className="p-4 bg-surface border border-muted-ui rounded-card">
            <span className="text-[10px] text-ink-muted uppercase">Projects</span>
            <div className="text-2xl font-bold text-ink mt-1">{stats.metrics.totalProjects}</div>
            <span className="text-[10px] text-accent-warning font-semibold">Kanban tracked</span>
          </div>

          <div className="p-4 bg-surface border border-muted-ui rounded-card">
            <span className="text-[10px] text-ink-muted uppercase">Learning Tracks</span>
            <div className="text-2xl font-bold text-ink mt-1">{stats.metrics.totalCourses}</div>
            <span className="text-[10px] text-ink font-semibold">Curriculum live</span>
          </div>

          <div className="p-4 bg-surface border border-muted-ui rounded-card">
            <span className="text-[10px] text-ink-muted uppercase">Certificates</span>
            <div className="text-2xl font-bold text-accent-success mt-1">{stats.metrics.totalCertificates}</div>
            <span className="text-[10px] text-accent-success font-semibold">Cryptographic SHA</span>
          </div>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-subtle-b pb-2 font-mono text-xs">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-3 py-1.5 rounded-badge border transition-colors flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'bg-ink text-canvas border-ink font-semibold'
              : 'bg-surface hover:bg-surface-hover text-ink border-muted-ui'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>User Role Assignments ({usersList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3 py-1.5 rounded-badge border transition-colors flex items-center gap-1.5 ${
            activeTab === 'audit'
              ? 'bg-ink text-canvas border-ink font-semibold'
              : 'bg-surface hover:bg-surface-hover text-ink border-muted-ui'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>System Audit Activity ({auditLogs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`px-3 py-1.5 rounded-badge border transition-colors flex items-center gap-1.5 ${
            activeTab === 'database'
              ? 'bg-ink text-canvas border-ink font-semibold'
              : 'bg-surface hover:bg-surface-hover text-ink border-muted-ui'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Database & Integrity</span>
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'users' && (
        <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-card font-mono text-xs">
          <div className="flex items-center justify-between pb-3 border-subtle-b mb-4">
            <span className="font-bold text-ink">User Directory & Server-Side RBAC Enforcement</span>
            <span className="text-[11px] text-ink-muted">Modifying role takes immediate effect</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-subtle-b text-[11px] text-ink-muted uppercase">
                  <th className="py-2 px-3">User</th>
                  <th className="py-2 px-3">Email</th>
                  <th className="py-2 px-3">Reputation</th>
                  <th className="py-2 px-3">Posts / Certs</th>
                  <th className="py-2 px-3">Active Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-muted-ui/40">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/50 transition-colors">
                    <td className="py-2.5 px-3">
                      <strong className="text-ink">{u.fullName}</strong>
                      <span className="block text-[10px] text-ink-muted">@{u.username}</span>
                    </td>
                    <td className="py-2.5 px-3 text-ink-muted">{u.email}</td>
                    <td className="py-2.5 px-3 font-bold text-accent-success">{u.reputation}</td>
                    <td className="py-2.5 px-3 text-ink-muted">
                      {u.counts.posts} posts • {u.counts.certificates} certs
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="bg-canvas border border-muted-ui rounded px-2 py-1 text-xs text-ink font-bold focus:outline-none"
                      >
                        {availableRoles.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-card font-mono text-xs space-y-3">
          <span className="font-bold text-ink block pb-2 border-subtle-b">
            Security & System Event Audit Trail
          </span>

          <div className="space-y-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 bg-canvas border border-muted-ui rounded-badge flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-surface border border-muted-ui text-ink font-bold">
                      {log.action}
                    </span>
                    <span className="text-ink-muted text-[10px]">
                      Actor: <strong className="text-ink">{log.actor}</strong>
                    </span>
                  </div>
                  <p className="text-ink">{log.target}</p>
                </div>

                <div className="text-right text-[10px] text-ink-muted">
                  <span className="block">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className="font-bold text-accent-warning">{log.severity}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'database' && (
        <div className="bg-surface border border-muted-ui rounded-card p-5 shadow-card font-mono text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-subtle-b">
            <span className="font-bold text-ink">Database Health & Schema Topology</span>
            <span className="text-accent-success flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              21 Core Models Synced
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3 bg-canvas border border-muted-ui rounded-badge">
              <span className="text-[10px] text-ink-muted uppercase block mb-1">Engine</span>
              <strong className="text-ink">SQLite (Local In-Process)</strong>
              <p className="text-[10px] text-ink-muted mt-1">Zero external daemon requirement. Fast deterministic testability.</p>
            </div>

            <div className="p-3 bg-canvas border border-muted-ui rounded-badge">
              <span className="text-[10px] text-ink-muted uppercase block mb-1">ORM / Data Client</span>
              <strong className="text-ink">Prisma Client v5.22.0</strong>
              <p className="text-[10px] text-ink-muted mt-1">Type-safe queries with full relation cascades and integrity.</p>
            </div>

            <div className="p-3 bg-canvas border border-muted-ui rounded-badge">
              <span className="text-[10px] text-ink-muted uppercase block mb-1">Total Core Entities</span>
              <strong className="text-accent-success">21 Entities Mapped</strong>
              <p className="text-[10px] text-ink-muted mt-1">Users, Posts, Projects, Tasks, Courses, Certificates, Reports, etc.</p>
            </div>
          </div>

          <div className="p-3 bg-canvas border border-muted-ui rounded-badge">
            <span className="font-bold text-ink block mb-2">21 Synchronized Entity Models:</span>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {[
                'Users', 'Roles', 'Communities', 'CommunityMembers', 'Posts', 'Comments',
                'Votes', 'Projects', 'ProjectMembers', 'Tasks', 'Courses', 'Lessons',
                'Enrollments', 'Exercises', 'Submissions', 'Skills', 'UserSkills',
                'Certificates', 'Notifications', 'Reports', 'AgentSessions'
              ].map((model) => (
                <span key={model} className="px-2 py-0.5 bg-surface border border-muted-ui rounded text-ink font-semibold">
                  {model}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

