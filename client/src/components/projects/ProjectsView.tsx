import React, { useState, useEffect } from 'react';
import { Project, ProjectTask } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ConfirmationModal } from '../common/ConfirmationModal';
import {
  FolderGit2,
  Plus,
  GitBranch,
  ExternalLink,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronRight,
  MoreVertical,
  Check,
  X,
  Calendar,
  AlertCircle,
  Tag,
  LogIn,
} from 'lucide-react';

interface ProjectsViewProps {
  onOpenAgent?: () => void;
  onNavigate?: (view: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({ onOpenAgent, onNavigate }) => {
  const { user, isAuthenticated } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // New Project modal state
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newObjectives, setNewObjectives] = useState('');
  const [newRepoUrl, setNewRepoUrl] = useState('');
  const [newDemoUrl, setNewDemoUrl] = useState('');

  // New Task modal state
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskStatus, setTaskStatus] = useState<'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE'>('TODO');
  const [taskPriority, setTaskPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [taskDeadline, setTaskDeadline] = useState('');

  // HubAgent task proposal confirmation modal state
  const [isAgentTaskConfirmOpen, setIsAgentTaskConfirmOpen] = useState(false);
  const [proposedTasks, setProposedTasks] = useState<any[]>([]);

  // Visitor auth prompt modal
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);
  const [authPromptAction, setAuthPromptAction] = useState('create projects or edit Kanban tasks');

  const requireAuth = (actionName: string, callback: () => void) => {
    if (!isAuthenticated) {
      setAuthPromptAction(actionName);
      setIsAuthPromptOpen(true);
      return;
    }
    callback();
  };

  const loadProjects = async () => {
    setIsLoading(true);
    try {
      const data = await api.getProjects();
      setProjects(data);
      if (data.length > 0 && !selectedProject) {
        const detail = await api.getProjectById(data[0].id);
        setSelectedProject(detail);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleSelectProject = async (id: string) => {
    try {
      const detail = await api.getProjectById(id);
      setSelectedProject(detail);
    } catch (err) {
      console.error('Failed to fetch project details:', err);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE') => {
    requireAuth('update task statuses', async () => {
      if (!selectedProject) return;
      try {
        await api.updateTask(selectedProject.id, taskId, { status: newStatus });
        handleSelectProject(selectedProject.id);
        loadProjects();
      } catch (err) {
        console.error('Failed to move task:', err);
      }
    });
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !taskTitle.trim()) return;

    try {
      await api.createTask(selectedProject.id, {
        title: taskTitle,
        description: taskDescription,
        status: taskStatus,
        priority: taskPriority,
        deadline: taskDeadline || undefined,
      });

      setIsCreateTaskModalOpen(false);
      setTaskTitle('');
      setTaskDescription('');
      handleSelectProject(selectedProject.id);
      loadProjects();
    } catch (err) {
      console.error('Create task error:', err);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createProject({
        title: newTitle,
        description: newDescription,
        objectives: newObjectives,
        repoUrl: newRepoUrl || undefined,
        demoUrl: newDemoUrl || undefined,
      });

      setIsCreateProjectModalOpen(false);
      setNewTitle('');
      setNewDescription('');
      setNewObjectives('');
      setNewRepoUrl('');
      setNewDemoUrl('');
      loadProjects();
    } catch (err) {
      console.error('Create project error:', err);
    }
  };

  const handleRequestAITaskBreakdown = () => {
    requireAuth('use HubAgent project automation', () => {
      if (!selectedProject) return;
      const generated = [
        {
          title: `Design database indices for ${selectedProject.title}`,
          description: 'Optimize queries and configure composite primary keys.',
          priority: 'HIGH',
        },
        {
          title: 'Implement unit testing suite with 85% coverage',
          description: 'Mock external services and test edge failure cases.',
          priority: 'MEDIUM',
        },
        {
          title: 'Review sandboxed security policies',
          description: 'Verify cross-origin resource isolation on all incoming frames.',
          priority: 'HIGH',
        },
      ];
      setProposedTasks(generated);
      setIsAgentTaskConfirmOpen(true);
    });
  };

  const handleConfirmAITasks = async () => {
    if (!selectedProject) return;
    try {
      await api.applyAITasks(selectedProject.id, proposedTasks);
      setIsAgentTaskConfirmOpen(false);
      setProposedTasks([]);
      handleSelectProject(selectedProject.id);
      loadProjects();
    } catch (err) {
      console.error('Failed to confirm AI tasks:', err);
    }
  };

  const kanbanColumns = [
    { id: 'TODO', label: 'To Do', color: 'border-muted-ui' },
    { id: 'IN_PROGRESS', label: 'In Progress', color: 'border-accent-warning' },
    { id: 'REVIEW', label: 'Review & QA', color: 'border-accent-success' },
    { id: 'DONE', label: 'Done', color: 'border-ink' },
  ];

  return (
    <div className="flex-1 bg-canvas p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full select-none transition-colors">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-subtle-b">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink tracking-tight flex items-center gap-2 font-sans">
            <FolderGit2 className="w-5 h-5 text-ink" />
            Collaborative Projects
          </h1>
          <p className="text-xs text-ink-muted mt-0.5 font-sans">
            Team workspaces, milestone trackers, member rosters, and AI task orchestration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedProject && (
            <button
              onClick={handleRequestAITaskBreakdown}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-canvas hover:bg-surface border border-muted-ui text-ink text-xs font-semibold rounded-badge transition-colors shadow-subtle font-mono"
              title="HubAgent decomposes goals into Kanban tasks"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent-warning" />
              <span>AI Task Breakdown</span>
            </button>
          )}

          <button
            onClick={() => requireAuth('create projects', () => setIsCreateProjectModalOpen(true))}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-ink hover:bg-ink-dark text-canvas text-xs font-semibold rounded-badge transition-colors shadow-subtle font-mono border border-ink"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Project Selector Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 border-subtle-b snap-x">
        <span className="text-xs font-mono uppercase text-ink-muted flex items-center gap-1 flex-shrink-0">
          Projects:
        </span>
        {projects.map((p) => {
          const isSelected = selectedProject?.id === p.id;
          return (
            <button
              key={p.id}
              onClick={() => handleSelectProject(p.id)}
              className={`px-3 py-1.5 rounded-badge text-xs font-mono transition-all flex items-center gap-2 border flex-shrink-0 snap-start ${
                isSelected
                  ? 'bg-ink text-canvas border-ink font-semibold shadow-subtle'
                  : 'bg-surface hover:bg-surface-hover text-ink border-muted-ui'
              }`}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>{p.title}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                  isSelected
                    ? 'bg-canvas/25 text-canvas'
                    : 'bg-canvas text-ink-muted border border-muted-ui'
                }`}
              >
                {p.taskStats ? `${p.taskStats.progressPercent}%` : '0%'}
              </span>
            </button>
          );
        })}
      </div>

      {selectedProject ? (
        <div className="space-y-6">
          {/* Project Overview Card */}
          <div className="bg-surface border border-muted-ui rounded-card p-4 sm:p-5 shadow-card">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-subtle-b">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-muted-ui bg-canvas text-ink font-bold">
                    {selectedProject.status}
                  </span>
                  <span className="text-[10px] font-mono text-ink-muted">
                    Lead: <strong className="text-ink">{selectedProject.owner.fullName}</strong>
                  </span>
                </div>
                <h2 className="text-lg font-bold text-ink">{selectedProject.title}</h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed max-w-3xl font-sans">
                  {selectedProject.description}
                </p>
              </div>

              {/* Progress & External Links */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-xs">
                {selectedProject.repoUrl && (
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-canvas border border-muted-ui text-ink hover:bg-surface-hover transition-colors"
                  >
                    <GitBranch className="w-3.5 h-3.5 text-accent-warning" />
                    <span>Repository</span>
                    <ExternalLink className="w-3 h-3 text-ink-muted" />
                  </a>
                )}

                <div className="flex items-center gap-2 bg-canvas px-3 py-1.5 rounded border border-muted-ui">
                  <span className="text-[11px] text-ink-muted">Milestones:</span>
                  <div className="w-20 sm:w-24 h-2 bg-surface rounded-full overflow-hidden border border-muted-ui">
                    <div
                      className="h-full bg-accent-success transition-all duration-300"
                      style={{
                        width: `${
                          selectedProject.tasks && selectedProject.tasks.length > 0
                            ? Math.round(
                                (selectedProject.tasks.filter((t) => t.status === 'DONE').length /
                                  selectedProject.tasks.length) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                <button
                  onClick={() => requireAuth('add project tasks', () => setIsCreateTaskModalOpen(true))}
                  className="flex items-center gap-1 px-3 py-1.5 bg-ink text-canvas hover:bg-ink-dark rounded text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>
            </div>

            {/* Member Roster Strip */}
            <div className="pt-3 flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono">
              <span className="text-ink-muted flex items-center gap-1 font-bold">
                <Users className="w-3.5 h-3.5" />
                Team Roster ({selectedProject.members?.length || 1}):
              </span>
              {selectedProject.members &&
                selectedProject.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-1.5 bg-canvas px-2.5 py-1 rounded border border-muted-ui"
                  >
                    <div className="w-4 h-4 rounded-full bg-ink text-canvas text-[9px] flex items-center justify-center font-bold">
                      {m.user.fullName.slice(0, 1)}
                    </div>
                    <span className="text-ink font-medium">{m.user.fullName}</span>
                    <span className="text-[10px] text-ink-muted">({m.role})</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Kanban Board (Horizontal Swipe Container on Mobile, Grid on Desktop) */}
          <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto pb-4 snap-x">
            {kanbanColumns.map((col) => {
              const columnTasks =
                selectedProject.tasks?.filter((t) => t.status === col.id) || [];

              return (
                <div
                  key={col.id}
                  className="min-w-[280px] sm:min-w-[300px] flex-shrink-0 md:min-w-0 snap-start bg-surface/80 border border-muted-ui rounded-card flex flex-col h-[520px]"
                >
                  {/* Column Header */}
                  <div className={`p-3 border-subtle-b border-t-4 ${col.color} bg-surface rounded-t-card flex items-center justify-between`}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-ink font-mono">{col.label}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 bg-canvas border border-muted-ui rounded text-ink font-semibold">
                        {columnTasks.length}
                      </span>
                    </div>
                    <button
                      onClick={() => requireAuth('add task to this column', () => {
                        setTaskStatus(col.id as any);
                        setIsCreateTaskModalOpen(true);
                      })}
                      className="p-1 hover:bg-canvas rounded text-ink-muted hover:text-ink"
                      title="Add task to this column"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Task Cards Container */}
                  <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                    {columnTasks.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs font-mono text-ink-muted italic">
                        Empty column
                      </div>
                    ) : (
                      columnTasks.map((task) => {
                        let priorityColor = 'text-ink bg-canvas';
                        if (task.priority === 'URGENT') priorityColor = 'text-accent-danger bg-accent-danger-soft border-accent-danger/40';
                        else if (task.priority === 'HIGH') priorityColor = 'text-accent-warning bg-accent-warning-soft border-accent-warning/40';
                        else if (task.priority === 'MEDIUM') priorityColor = 'text-ink bg-canvas border-muted-ui';

                        return (
                          <div
                            key={task.id}
                            className="bg-canvas border border-muted-ui rounded-badge p-3 hover:border-ink transition-all shadow-subtle group"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border font-bold ${priorityColor}`}>
                                {task.priority}
                              </span>
                              {task.deadline && (
                                <span className="text-[9px] font-mono text-ink-muted flex items-center gap-1">
                                  <Calendar className="w-2.5 h-2.5" />
                                  {new Date(task.deadline).toLocaleDateString()}
                                </span>
                              )}
                            </div>

                            <h4 className="text-xs font-bold text-ink mb-1 leading-snug">
                              {task.title}
                            </h4>

                            {task.description && (
                              <p className="text-[11px] text-ink-muted leading-relaxed line-clamp-2 mb-2 font-sans">
                                {task.description}
                              </p>
                            )}

                            {/* Task Actions & Move Controls */}
                            <div className="pt-2 border-subtle-t flex items-center justify-between text-[10px] font-mono text-ink-muted">
                              <span>
                                {task.assignee ? task.assignee.fullName.split(' ')[0] : 'Unassigned'}
                              </span>

                              {/* Column Move Selector */}
                              <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                                {col.id !== 'TODO' && (
                                  <button
                                    onClick={() => handleUpdateTaskStatus(task.id, 'TODO')}
                                    className="px-1 py-0.5 bg-surface hover:bg-surface-hover rounded text-[9px] border border-muted-ui text-ink"
                                    title="Move to To Do"
                                  >
                                    To Do
                                  </button>
                                )}
                                {col.id !== 'IN_PROGRESS' && (
                                  <button
                                    onClick={() => handleUpdateTaskStatus(task.id, 'IN_PROGRESS')}
                                    className="px-1 py-0.5 bg-surface hover:bg-surface-hover rounded text-[9px] border border-muted-ui text-ink"
                                    title="Move to In Progress"
                                  >
                                    In Prog
                                  </button>
                                )}
                                {col.id !== 'REVIEW' && (
                                  <button
                                    onClick={() => handleUpdateTaskStatus(task.id, 'REVIEW')}
                                    className="px-1 py-0.5 bg-surface hover:bg-surface-hover rounded text-[9px] border border-muted-ui text-ink"
                                    title="Move to Review"
                                  >
                                    Review
                                  </button>
                                )}
                                {col.id !== 'DONE' && (
                                  <button
                                    onClick={() => handleUpdateTaskStatus(task.id, 'DONE')}
                                    className="px-1 py-0.5 bg-accent-success text-canvas rounded text-[9px]"
                                    title="Mark Done"
                                  >
                                    Done
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-surface border border-muted-ui rounded-card text-xs font-mono text-ink-muted">
          No project selected. Create or select a project above.
        </div>
      )}

      {/* Visitor Action Authentication Guard Modal */}
      {isAuthPromptOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-sm w-full p-5 text-center space-y-3 font-mono text-xs">
            <div className="w-10 h-10 rounded-full bg-accent-warning-soft text-accent-warning mx-auto flex items-center justify-center border border-accent-warning/40">
              <LogIn className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-ink text-sm">Sign In Required</h3>
            <p className="text-ink-muted text-xs font-sans leading-relaxed">
              You are currently exploring as a Public Visitor. Please sign in to {authPromptAction}.
            </p>
            <div className="pt-2 flex gap-2">
              <button
                onClick={() => setIsAuthPromptOpen(false)}
                className="flex-1 py-2 rounded bg-canvas border border-muted-ui text-ink font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsAuthPromptOpen(false);
                  if (onNavigate) onNavigate('login');
                }}
                className="flex-1 py-2 rounded bg-ink text-canvas hover:bg-ink-dark font-semibold border border-ink"
              >
                Go to Sign In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {isCreateTaskModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-md w-full p-5 font-mono text-xs">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-3">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <Plus className="w-4 h-4 text-accent-warning" />
                Add Task to {selectedProject?.title}
              </h3>
              <button
                onClick={() => setIsCreateTaskModalOpen(false)}
                className="p-1 hover:bg-canvas rounded text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement rate-limiting middleware"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Column</label>
                  <select
                    value={taskStatus}
                    onChange={(e: any) => setTaskStatus(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-2.5 py-1.5 text-ink focus:outline-none"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="REVIEW">Review & QA</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e: any) => setTaskPriority(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-2.5 py-1.5 text-ink focus:outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Technical acceptance criteria..."
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge p-2.5 text-ink focus:outline-none focus:border-ink font-sans"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Target Deadline</label>
                <input
                  type="date"
                  value={taskDeadline}
                  onChange={(e) => setTaskDeadline(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-1.5 text-ink focus:outline-none"
                />
              </div>

              <div className="pt-3 border-subtle-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateTaskModalOpen(false)}
                  className="px-3 py-1.5 rounded-badge border border-muted-ui bg-canvas text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-badge bg-ink text-canvas hover:bg-ink-dark font-semibold"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {isCreateProjectModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-lg w-full p-5 font-mono text-xs">
            <div className="flex items-center justify-between pb-3 border-subtle-b mb-3">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-accent-warning" />
                Initialize Collaborative Project
              </h3>
              <button
                onClick={() => setIsCreateProjectModalOpen(false)}
                className="p-1 hover:bg-canvas rounded text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Project Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Task Queue in TypeScript"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  placeholder="High-level engineering problem and architectural overview..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge p-2.5 text-ink focus:outline-none focus:border-ink font-sans"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink mb-1">Key Objectives</label>
                <textarea
                  rows={2}
                  required
                  placeholder="1. Build worker pool\n2. Integrate SQLite queue\n3. Add retry backoff"
                  value={newObjectives}
                  onChange={(e) => setNewObjectives(e.target.value)}
                  className="w-full bg-canvas border border-muted-ui rounded-badge p-2.5 text-ink focus:outline-none focus:border-ink font-sans"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Git Repository (URL)</label>
                  <input
                    type="url"
                    placeholder="https://github.com/org/repo"
                    value={newRepoUrl}
                    onChange={(e) => setNewRepoUrl(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-1.5 text-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-ink mb-1">Live Demo / Preview</label>
                  <input
                    type="url"
                    placeholder="https://preview.app"
                    value={newDemoUrl}
                    onChange={(e) => setNewDemoUrl(e.target.value)}
                    className="w-full bg-canvas border border-muted-ui rounded-badge px-3 py-1.5 text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-subtle-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateProjectModalOpen(false)}
                  className="px-3 py-1.5 rounded-badge border border-muted-ui bg-canvas text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-badge bg-ink text-canvas hover:bg-ink-dark font-semibold"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for AI Generated Tasks */}
      <ConfirmationModal
        isOpen={isAgentTaskConfirmOpen}
        title="Approve HubAgent Project Task Breakdown"
        description="HubAgent generated the following prioritized tasks for your project. Please review and confirm to populate the Kanban board."
        confirmLabel="Append to Board"
        cancelLabel="Discard"
        onConfirm={handleConfirmAITasks}
        onCancel={() => setIsAgentTaskConfirmOpen(false)}
        details={
          <div className="space-y-2">
            {proposedTasks.map((t, i) => (
              <div key={i} className="p-2 bg-surface rounded border border-muted-ui text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-ink">{t.title}</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-canvas border border-muted-ui text-accent-warning font-bold">
                    {t.priority}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted">{t.description}</p>
              </div>
            ))}
          </div>
        }
      />
    </div>
  );
};
