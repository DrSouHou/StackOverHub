import {
  User,
  Post,
  Project,
  Course,
  Certificate,
  ReportItem,
  SubmissionItem,
  AgentChatMessage,
  AgentModelOption,
  AgentSessionSummary,
  HubAgentMode,
  NotificationItem,
  PublicProfile,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('stackoverhub_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const api = {
  // Auth
  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Invalid credentials');
    }
    return res.json();
  },

  async register(data: { email: string; username: string; fullName: string; password: string }) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Registration failed');
    }
    return res.json();
  },

  async switchDemoRole(role: string): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/demo-switch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) throw new Error('Role switch failed');
    return res.json();
  },

  async getMe(): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Unauthorized');
    const data = await res.json();
    return data?.user ? data.user : data;
  },

  async exchangeOAuthToken(accessToken: string): Promise<{ token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/oauth/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'OAuth sign-in failed');
    }
    return res.json();
  },

  // Posts
  async getPosts(params?: { category?: string; type?: string; search?: string; tag?: string }): Promise<Post[]> {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_BASE}/posts?${query}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch posts');
    return res.json();
  },

  async getPostById(id: string): Promise<Post> {
    const res = await fetch(`${API_BASE}/posts/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch post');
    return res.json();
  },

  async createPost(data: { title: string; content: string; category: string; tags: string; type: string }): Promise<Post> {
    const res = await fetch(`${API_BASE}/posts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create post');
    return res.json();
  },

  async addComment(postId: string, content: string, parentId?: string | null) {
    const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ content, parentId }),
    });
    if (!res.ok) throw new Error('Failed to add comment');
    return res.json();
  },

  async vote(targetId: string, value: number, isComment = false) {
    const res = await fetch(`${API_BASE}/posts/${targetId}/vote`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ value, commentId: isComment ? targetId : undefined }),
    });
    if (!res.ok) throw new Error('Failed to vote');
    return res.json();
  },

  async acceptSolution(postId: string, commentId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/accept-solution`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ commentId }),
    });
    if (!res.ok) throw new Error('Failed to accept solution');
    return res.json();
  },

  async deletePost(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete discussion');
    }
    return res.json();
  },

  async deleteComment(postId: string, commentId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete comment');
    }
    return res.json();
  },

  // Projects
  async getProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE}/projects`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch projects');
    return res.json();
  },

  async getProjectById(id: string): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch project');
    return res.json();
  },

  async createProject(data: { title: string; description: string; objectives: string; repoUrl?: string; demoUrl?: string; isPublic?: boolean }) {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create project');
    return res.json();
  },

  async createTask(projectId: string, data: { title: string; description?: string; status: string; priority: string; deadline?: string }) {
    const res = await fetch(`${API_BASE}/projects/${projectId}/tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create task');
    return res.json();
  },

  async updateTask(projectId: string, taskId: string, updates: any) {
    const res = await fetch(`${API_BASE}/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update task');
    return res.json();
  },

  async applyAITasks(projectId: string, tasks: any[]) {
    const res = await fetch(`${API_BASE}/projects/${projectId}/apply-ai-tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ tasks }),
    });
    if (!res.ok) throw new Error('Failed to apply AI tasks');
    return res.json();
  },

  // Courses
  async getCourses(domain?: string): Promise<Course[]> {
    const query = domain && domain !== 'ALL' ? `?domain=${encodeURIComponent(domain)}` : '';
    const res = await fetch(`${API_BASE}/courses${query}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch courses');
    return res.json();
  },

  async getCourseById(id: string): Promise<Course> {
    const res = await fetch(`${API_BASE}/courses/${id}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch course');
    return res.json();
  },

  async enrollCourse(courseId: string) {
    const res = await fetch(`${API_BASE}/courses/${courseId}/enroll`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to enroll in course');
    return res.json();
  },

  async completeLesson(courseId: string, lessonId: string) {
    const res = await fetch(`${API_BASE}/courses/${courseId}/lessons/${lessonId}/complete`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to complete lesson');
    return res.json();
  },

  async submitExercise(exerciseId: string, code?: string, answersJson?: any) {
    const res = await fetch(`${API_BASE}/courses/exercises/${exerciseId}/submit`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ code, answersJson }),
    });
    if (!res.ok) throw new Error('Failed to submit exercise');
    return res.json();
  },

  async getMyChallenges(): Promise<{ pending: any[]; submitted: any[]; completed: any[] }> {
    const res = await fetch(`${API_BASE}/courses/my-challenges`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch challenges');
    return res.json();
  },

  async getInstructorSubmissions(): Promise<SubmissionItem[]> {
    const res = await fetch(`${API_BASE}/courses/instructor/submissions-queue`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch instructor submissions');
    return res.json();
  },

  async reviewSubmission(id: string, data: { status: string; score: number; feedback: string; issueCertificate: boolean }) {
    const res = await fetch(`${API_BASE}/courses/instructor/submissions/${id}/review`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to review submission');
    return res.json();
  },

  // Certificates
  async getCertificates(): Promise<Certificate[]> {
    const res = await fetch(`${API_BASE}/certificates`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch certificates');
    return res.json();
  },

  async verifyCertificate(identifier: string) {
    const res = await fetch(`${API_BASE}/certificates/verify/${encodeURIComponent(identifier)}`);
    if (!res.ok) throw new Error('Certificate not found');
    return res.json();
  },

  // Moderation
  async getModerationQueue(): Promise<ReportItem[]> {
    const res = await fetch(`${API_BASE}/moderation/queue`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch moderation queue');
    return res.json();
  },

  async submitReport(data: { targetType: string; targetId: string; reason: string; details?: string }) {
    const res = await fetch(`${API_BASE}/moderation/report`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to submit report');
    return res.json();
  },

  async executeModerationAction(reportId: string, action: string, resolutionNotes?: string) {
    const res = await fetch(`${API_BASE}/moderation/action`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reportId, action, resolutionNotes }),
    });
    if (!res.ok) throw new Error('Failed to execute moderation action');
    return res.json();
  },

  // Admin
  async getAdminStats() {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch admin statistics');
    return res.json();
  },

  async getAdminUsers() {
    const res = await fetch(`${API_BASE}/admin/users`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch admin users');
    return res.json();
  },

  async updateAdminUserRole(userId: string, roleName: string) {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ roleName }),
    });
    if (!res.ok) throw new Error('Failed to update user role');
    return res.json();
  },

  async getAdminAuditLogs() {
    const res = await fetch(`${API_BASE}/admin/audit-logs`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return res.json();
  },

  async createCourse(data: {
    title: string;
    description: string;
    domain: string;
    level: string;
    lessonTitle?: string;
    lessonContent?: string;
    rubric?: string;
  }) {
    const res = await fetch(`${API_BASE}/courses`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create course');
    return res.json();
  },

  // Notifications
  async getNotifications(): Promise<{ notifications: NotificationItem[]; unreadCount: number }> {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
  },

  async markNotificationRead(id: string) {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark notification read');
    return res.json();
  },

  async markAllNotificationsRead() {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark notifications read');
    return res.json();
  },

  // Public Developer Profiles & Account Settings
  async getPublicProfile(username: string): Promise<PublicProfile> {
    const res = await fetch(`${API_BASE}/users/${encodeURIComponent(username)}/profile`);
    if (!res.ok) throw new Error('Developer profile not found');
    return res.json();
  },

  async updateMyProfile(data: {
    fullName?: string;
    username?: string;
    headline?: string;
    bio?: string;
    githubUrl?: string;
    linkedinUrl?: string;
    avatarUrl?: string;
  }): Promise<{ user: User; token?: string }> {
    const res = await fetch(`${API_BASE}/users/me`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update profile');
    }
    return res.json();
  },

  async changePassword(newPassword: string) {
    const res = await fetch(`${API_BASE}/users/me/password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ newPassword }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to change password');
    }
    return res.json();
  },

  async deleteMyAccount() {
    const res = await fetch(`${API_BASE}/users/me`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete account');
    }
    return res.json();
  },

  // HubAgent (NVIDIA NIM + streaming + sessions)
  async getAgentModels(): Promise<{
    provider: 'nvidia-nim' | 'local-fallback';
    configured: boolean;
    defaultModel: string;
    enableThinkingDefault: boolean;
    models: AgentModelOption[];
  }> {
    const res = await fetch(`${API_BASE}/agent/models`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch agent models');
    return res.json();
  },

  async getAgentSessions(): Promise<AgentSessionSummary[]> {
    const res = await fetch(`${API_BASE}/agent/sessions`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch agent sessions');
    return res.json();
  },

  async deleteAgentSession(id: string) {
    const res = await fetch(`${API_BASE}/agent/sessions/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete agent session');
    return res.json();
  },

  async askHubAgent(
    mode: HubAgentMode,
    prompt: string,
    context?: any,
    options?: {
      sessionId?: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
      model?: string;
      enableThinking?: boolean;
    }
  ): Promise<AgentChatMessage & { sessionId?: string }> {
    const res = await fetch(`${API_BASE}/agent/chat`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ mode, prompt, context, ...options }),
    });
    if (!res.ok) throw new Error('HubAgent query failed');
    return res.json();
  },

  async streamHubAgent(
    payload: {
      mode: HubAgentMode;
      prompt: string;
      context?: any;
      sessionId?: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
      model?: string;
      enableThinking?: boolean;
    },
    handlers: {
      onReasoning?: (chunk: string) => void;
      onToken?: (chunk: string) => void;
      onDone?: (message: AgentChatMessage, sessionId?: string) => void;
    },
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch(`${API_BASE}/agent/chat/stream`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
      signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`HubAgent stream failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() || '';

      for (const frame of frames) {
        let eventName = 'message';
        let dataLine = '';
        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          if (line.startsWith('data:')) dataLine += line.slice(5).trim();
        }
        if (!dataLine) continue;
        try {
          const data = JSON.parse(dataLine);
          if (eventName === 'reasoning' && data.chunk) handlers.onReasoning?.(data.chunk);
          else if (eventName === 'token' && data.chunk) handlers.onToken?.(data.chunk);
          else if (eventName === 'done' && data.message) handlers.onDone?.(data.message, data.sessionId);
          else if (eventName === 'error') throw new Error(data.error || 'Stream error');
        } catch (err) {
          if (eventName === 'error') throw err;
        }
      }
    }
  },
};

