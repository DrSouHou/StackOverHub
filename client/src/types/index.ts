export type UserRole = 'VISITOR' | 'LEARNER' | 'INSTRUCTOR' | 'MODERATOR' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  reputation: number;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  type: 'QUESTION' | 'SOLUTION' | 'DISCUSSION';
  status: 'OPEN' | 'RESOLVED' | 'CLOSED';
  category: string;
  tags: string[];
  views: number;
  isPinned: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl?: string;
    reputation: number;
    headline?: string;
    role?: { name: string };
  };
  voteScore: number;
  userVote: number;
  commentCount: number;
  hasAcceptedSolution: boolean;
  comments?: CommentItem[];
}

export interface CommentItem {
  id: string;
  content: string;
  isAcceptedSolution: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl?: string;
    reputation: number;
    role?: { name: string };
  };
  voteScore: number;
  userVote: number;
  replies?: CommentItem[];
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  deadline?: string | null;
  position: number;
  assignee?: { id: string; username: string; fullName: string } | null;
}

export interface ProjectMember {
  id: string;
  userId: string;
  role: 'LEAD' | 'DEVELOPER' | 'REVIEWER' | 'CONTRIBUTOR';
  user: {
    id: string;
    username: string;
    fullName: string;
    headline?: string;
    avatarUrl?: string;
  };
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  objectives: string;
  repoUrl?: string;
  demoUrl?: string;
  status: 'PLANNING' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  owner: { id: string; username: string; fullName: string; headline?: string };
  memberCount: number;
  members?: ProjectMember[];
  tasks?: ProjectTask[];
  taskStats: {
    total: number;
    completed: number;
    progressPercent: number;
  };
}

export interface Lesson {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  orderIndex: number;
  durationMinutes: number;
  videoUrl?: string;
  exercises?: Exercise[];
}

export interface Exercise {
  id: string;
  title: string;
  instructions: string;
  initialCode?: string;
  solutionCode?: string;
  testCases?: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  type: 'QUIZ' | 'CODING_CHALLENGE' | 'MINI_PROJECT';
  validationCriteria: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  domain: 'Web Dev' | 'Programming' | 'Databases' | 'AI' | 'IoT';
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  thumbnail?: string;
  instructor: { id: string; username: string; fullName: string; headline?: string };
  lessonCount: number;
  exerciseCount: number;
  totalDurationMinutes: number;
  lessons?: Lesson[];
  exercises?: Exercise[];
  enrollment?: {
    progressPercent: number;
    status: 'ENROLLED' | 'IN_PROGRESS' | 'COMPLETED';
    completedAt?: string | null;
  } | null;
}

export interface Certificate {
  id: string;
  certificateNumber: string;
  issueDate: string;
  criteriaLevel: string;
  verificationHash: string;
  pdfUrl?: string;
  status: 'VALID' | 'REVOKED';
  user: { id: string; username: string; fullName: string; avatarUrl?: string; headline?: string };
  skill: {
    id: string;
    name: string;
    slug: string;
    domain: string;
    description: string;
    criteria: string;
    level: string;
  };
  course?: { id: string; title: string; domain: string };
}

export interface ReportItem {
  id: string;
  reporterId: string;
  targetType: 'POST' | 'COMMENT' | 'USER' | 'PROJECT';
  targetId: string;
  targetSummary?: string;
  reason: string;
  details?: string;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  actionTaken?: string;
  createdAt: string;
  reporter: { id: string; username: string; fullName: string; reputation: number };
  resolver?: { id: string; username: string; fullName: string };
}

export interface SubmissionItem {
  id: string;
  exerciseId: string;
  userId: string;
  code?: string;
  answersJson?: string;
  status: 'PENDING' | 'PASSED' | 'FAILED' | 'REVIEW_REQUIRED';
  score?: number;
  feedback?: string;
  createdAt: string;
  user: { id: string; username: string; fullName: string; email: string };
  exercise: {
    id: string;
    title: string;
    type: string;
    validationCriteria: string;
    course?: { id: string; title: string };
  };
}

export type StudioLanguageMode =
  | 'WEB'
  | 'PYTHON'
  | 'C'
  | 'CPP'
  | 'JAVA'
  | 'CSHARP'
  | 'PHP'
  | 'NODEJS'
  | 'SQL'
  | 'POWERSHELL';

export interface StudioFile {
  /** Stable Monaco model path, e.g. "PYTHON/main.py" */
  id: string;
  name: string;
  language:
    | 'html'
    | 'css'
    | 'javascript'
    | 'python'
    | 'c'
    | 'cpp'
    | 'java'
    | 'csharp'
    | 'php'
    | 'sql'
    | 'powershell';
  content: string;
  /** Default starter files cannot be deleted */
  isDefault?: boolean;
}

export type ExecutionVerdict =
  | 'Accepted'
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Network Offline';

export type RuntimeEnvironment = 'ONLINE_CLOUD' | 'LOCAL_BROWSER';

export interface CompilerExecutionResult {
  status: ExecutionVerdict;
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
  executionTimeFormatted: string;
  memoryKb?: number;
  compiler: string;
  runtimeEnvironment: RuntimeEnvironment;
  runtimeLabel: string;
  timestamp: string;
}

export interface ConsoleMessage {
  id: string;
  type: 'log' | 'info' | 'warn' | 'error';
  text: string;
  timestamp: string;
}

export type HubAgentMode = 'TUTOR' | 'CODING_ASSISTANT' | 'PROJECT_ASSISTANT' | 'COMMUNITY_SEARCH';

export interface AgentNavigationAction {
  label: string;
  target:
    | 'home'
    | 'dashboard'
    | 'login'
    | 'community'
    | 'learning'
    | 'projects'
    | 'studio'
    | 'certificates'
    | 'instructor'
    | 'moderator'
    | 'admin'
    | 'profile';
  description?: string;
  studioMode?: StudioLanguageMode;
  searchQuery?: string;
  username?: string;
}

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoningContent?: string;
  provider?: 'nvidia-nim' | 'local-fallback';
  model?: string;
  timestamp: string;
  mode?: HubAgentMode;
  actions?: AgentNavigationAction[];
  diffProposal?: {
    file: string;
    originalSnippet: string;
    suggestedSnippet: string;
    explanation: string;
  };
  taskProposal?: {
    title: string;
    description: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    category: string;
  }[];
  searchResults?: {
    id: string;
    title: string;
    type: 'post' | 'solution' | 'project';
    summary: string;
    author: string;
    category: string;
    upvotes: number;
  }[];
}

export interface AgentModelOption {
  id: string;
  label: string;
  supportsThinking: boolean;
  description: string;
}

export interface AgentSessionSummary {
  id: string;
  title: string;
  mode: HubAgentMode;
  messages: AgentChatMessage[];
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link?: string | null;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface PublicProfile {
  id: string;
  username: string;
  fullName: string;
  avatarUrl?: string | null;
  role: UserRole;
  headline?: string | null;
  bio?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  reputation: number;
  createdAt: string;
  stats: {
    postsCount: number;
    acceptedAnswersCount: number;
    projectsCount: number;
    certificatesCount: number;
    commentsCount?: number;
    passedChallengesCount?: number;
    totalContributions?: number;
  };
  activityMap?: Record<string, number>;
  skills: {
    id: string;
    name: string;
    domain: string;
    level: string;
    status: string;
    progress: number;
    verifiedAt?: string | null;
  }[];
  certificates: {
    id: string;
    certificateNumber: string;
    skillName: string;
    domain: string;
    criteriaLevel: string;
    issueDate: string;
    verificationHash: string;
    courseTitle?: string;
  }[];
  projects: {
    id: string;
    title: string;
    description: string;
    status: string;
    repoUrl?: string | null;
    progressPercent: number;
  }[];
  posts: {
    id: string;
    title: string;
    type: string;
    category: string;
    views: number;
    voteScore: number;
    commentCount: number;
    hasAcceptedSolution: boolean;
    createdAt: string;
  }[];
}

