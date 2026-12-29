import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ReportItem } from '../../types';
import { api } from '../../services/api';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  AlertOctagon,
  Eye,
  Check,
  X,
  Clock,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';

export const ModeratorConsole: React.FC = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [actionNotes, setActionNotes] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadQueue = async () => {
    setIsLoading(true);
    try {
      const data = await api.getModerationQueue();
      setReports(data);
      if (data.length > 0 && !selectedReport) {
        setSelectedReport(data[0]);
      }
    } catch (err) {
      console.error('Failed to load moderation queue:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleAction = async (action: 'DISMISS' | 'WARN_AUTHOR' | 'DELETE_CONTENT') => {
    if (!selectedReport) return;
    try {
      await api.executeModerationAction(selectedReport.id, action, actionNotes);
      alert(`Action ${action} executed successfully.`);
      setActionNotes('');
      loadQueue();
    } catch (err) {
      console.error('Failed moderation action:', err);
    }
  };

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none space-y-6 transition-colors">
      {/* Header Bar */}
      <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 font-mono text-xs">
            <span className="text-accent-danger font-bold flex items-center gap-1">
              <ShieldAlert className="w-4 h-4 text-accent-danger" />
              Moderator Console (Modérateur)
            </span>
            <span className="text-ink-muted">•</span>
            <span className="text-ink-muted">Community Health & Integrity</span>
          </div>

          <h1 className="text-xl font-bold text-ink tracking-tight font-sans">
            Safety Queue & Flagged Content Review
          </h1>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-2xl font-sans">
            Review community incident reports, evaluate potential violations of code standards or etiquette, and apply enforcement actions.
          </p>
        </div>

        <div className="px-3 py-1.5 bg-canvas border border-muted-ui rounded-badge font-mono text-xs text-ink flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent-success"></span>
          <span>Community Health: <strong>Optimal</strong></span>
        </div>
      </div>

      {/* Telemetry Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Pending Flags</span>
          <div className="text-2xl font-bold text-accent-danger mt-1">{reports.filter(r => r.status === 'PENDING').length}</div>
          <span className="text-[10px] text-ink-muted font-semibold">Requires evaluation</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Resolved Cases</span>
          <div className="text-2xl font-bold text-accent-success mt-1">{reports.filter(r => r.status === 'RESOLVED').length}</div>
          <span className="text-[10px] text-accent-success font-semibold">Actions enforced</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Avg Response Time</span>
          <div className="text-2xl font-bold text-ink mt-1">14m</div>
          <span className="text-[10px] text-ink-muted font-semibold">Under SLA target</span>
        </div>

        <div className="p-4 bg-surface border border-muted-ui rounded-card">
          <span className="text-[10px] text-ink-muted uppercase">Spam Block Rate</span>
          <div className="text-2xl font-bold text-ink mt-1">99.4%</div>
          <span className="text-[10px] text-accent-success font-semibold">Zero tolerance</span>
        </div>
      </div>

      {/* Main Grid: Queue & Investigation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Flagged Queue List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-bold px-1 flex items-center justify-between">
            <span>Flagged Queue ({reports.length})</span>
            <span className="text-[10px] text-accent-danger">Incident Reports</span>
          </div>

          {reports.length === 0 ? (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
              Moderation queue is clean. No active flags.
            </div>
          ) : (
            reports.map((rep) => {
              const isSelected = selectedReport?.id === rep.id;
              return (
                <div
                  key={rep.id}
                  onClick={() => setSelectedReport(rep)}
                  className={`p-4 rounded-card border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface border-ink shadow-card ring-1 ring-ink'
                      : 'bg-surface/70 hover:bg-surface border-muted-ui'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 font-mono text-[10px]">
                    <span className="px-1.5 py-0.2 rounded border border-accent-danger/40 bg-accent-danger-soft text-accent-danger font-bold">
                      {rep.reason}
                    </span>
                    <span className="text-ink-muted">{new Date(rep.createdAt).toLocaleDateString()}</span>
                  </div>

                  <h3 className="text-xs font-bold text-ink mb-1 truncate">{rep.targetSummary}</h3>
                  <div className="text-[11px] font-mono text-ink-muted">
                    Reported by: <span className="text-ink font-medium">{rep.reporter.fullName}</span>
                  </div>

                  <div className="mt-2 pt-2 border-subtle-t flex items-center justify-between text-[10px] font-mono">
                    <span className={`font-semibold ${rep.status === 'PENDING' ? 'text-accent-warning' : 'text-accent-success'}`}>
                      Status: {rep.status}
                    </span>
                    <span className="text-ink underline">Investigate →</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Investigation Detail & Action Console (7 cols) */}
        <div className="lg:col-span-7">
          {selectedReport ? (
            <div className="bg-surface border border-muted-ui rounded-card p-6 shadow-card space-y-5">
              <div className="pb-3 border-subtle-b">
                <div className="flex items-center justify-between mb-1.5 text-xs font-mono">
                  <span className="text-[10px] font-mono uppercase bg-accent-danger-soft text-accent-danger px-2 py-0.5 rounded border border-accent-danger/40 font-bold">
                    Violation Type: {selectedReport.reason}
                  </span>
                  <span className="text-ink-muted">Target: {selectedReport.targetType}</span>
                </div>
                <h2 className="text-base font-bold text-ink mt-2">{selectedReport.targetSummary}</h2>
                <p className="text-xs font-mono text-ink-muted mt-1">
                  Filed by: <strong className="text-ink">{selectedReport.reporter.fullName}</strong> (Rep: {selectedReport.reporter.reputation})
                </p>
              </div>

              {/* Reporter's Details */}
              <div className="bg-canvas p-3.5 rounded-badge border border-muted-ui text-xs">
                <span className="text-[10px] font-mono uppercase text-ink-muted font-bold block mb-1">
                  Reporter's Stated Reason / Details:
                </span>
                <p className="text-ink leading-relaxed font-sans">
                  {selectedReport.details || 'No additional details provided by reporter.'}
                </p>
              </div>

              {/* Action Form */}
              <div className="p-4 bg-canvas rounded-badge border border-muted-ui space-y-3 font-mono text-xs">
                <span className="font-bold text-ink block">Moderator Enforcement Decision:</span>

                <div>
                  <label className="text-ink-muted text-[11px] block mb-1">Audit Resolution Notes (Optional):</label>
                  <input
                    type="text"
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    placeholder="e.g. Verified off-topic content. Removed per guidelines."
                    className="w-full bg-surface border border-muted-ui rounded px-3 py-1.5 text-ink focus:outline-none"
                  />
                </div>

                <div className="pt-3 border-subtle-t flex flex-wrap items-center justify-end gap-2">
                  <button
                    onClick={() => handleAction('DISMISS')}
                    className="px-3 py-1.5 bg-surface hover:bg-surface-hover border border-muted-ui text-ink rounded-badge font-semibold transition-colors flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5 text-accent-success" />
                    <span>Dismiss Flag</span>
                  </button>

                  <button
                    onClick={() => handleAction('WARN_AUTHOR')}
                    className="px-3 py-1.5 bg-accent-warning-soft hover:bg-accent-warning text-accent-warning hover:text-canvas border border-accent-warning/50 rounded-badge font-semibold transition-colors flex items-center gap-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Warn Author</span>
                  </button>

                  <button
                    onClick={() => handleAction('DELETE_CONTENT')}
                    className="px-3.5 py-1.5 bg-accent-danger hover:bg-[#852E2E] text-canvas rounded-badge font-semibold transition-colors flex items-center gap-1 shadow-subtle"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Content</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
              Select a flagged report to examine details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

