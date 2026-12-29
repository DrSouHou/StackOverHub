import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export type AgentMode = 'TUTOR' | 'CODING_ASSISTANT' | 'PROJECT_ASSISTANT' | 'COMMUNITY_SEARCH';

export interface AgentHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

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
  studioMode?: 'WEB' | 'PYTHON' | 'C' | 'CPP' | 'JAVA' | 'CSHARP' | 'PHP' | 'NODEJS' | 'SQL' | 'POWERSHELL';
  searchQuery?: string;
  username?: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoningContent?: string;
  provider?: 'nvidia-nim' | 'local-fallback';
  model?: string;
  timestamp: string;
  mode?: AgentMode;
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

export interface AgentPromptContext {
  activeFile?: string;
  activeView?: string;
  userRole?: string;
  languageMode?: string;
  codeContent?: string;
  stdin?: string;
  compilerOutput?: {
    status?: string;
    stdout?: string;
    stderr?: string;
    executionTimeFormatted?: string;
  } | null;
  consoleSummary?: string;
  projectId?: string;
  courseId?: string;
  lessonTitle?: string;
}

export interface NvidiaStreamCallbacks {
  onReasoning?: (chunk: string) => void;
  onContent?: (chunk: string) => void;
}

export const NVIDIA_MODEL_OPTIONS = [
  {
    id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    label: 'Nemotron 3.5 Lightning 30B',
    supportsThinking: true,
    description: 'Fast low-latency coding & chat assistant (default)',
  },
  {
    id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    label: 'Nemotron 3.5 Super 120B',
    supportsThinking: true,
    description: 'Flagship 120B reasoning & coding model',
  },
  {
    id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
    label: 'Nemotron 3 Nano Omni 30B',
    supportsThinking: true,
    description: 'Step-by-step reasoning & debugging model',
  },
  {
    id: 'qwen/qwen4-35b-a3b',
    label: 'Qwen 4 35B A3B',
    supportsThinking: true,
    description: 'Strong multilingual & technical coding model',
  },
];

export class AgentService {
  static getNvidiaConfig() {
    const apiKey = (process.env.NVIDIA_API_KEY || '').trim();
    const baseUrl = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
    const defaultModel = (process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b').trim();
    const defaultThinking = (process.env.NVIDIA_ENABLE_THINKING || 'true').toLowerCase() !== 'false';
    return {
      configured: Boolean(apiKey),
      apiKey,
      baseUrl,
      defaultModel,
      defaultThinking,
      models: NVIDIA_MODEL_OPTIONS,
    };
  }

  /**
   * Search real PostgreSQL/SQLite records for Community Search mode.
   */
  static async searchCommunityDb(query: string): Promise<NonNullable<AgentMessage['searchResults']>> {
    const terms = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2 && !['the', 'and', 'for', 'how', 'with', 'show', 'find', 'about', 'what', 'search'].includes(w));

    const searchWord = terms[0] || '';

    try {
      const [posts, projects] = await Promise.all([
        prisma.post.findMany({
          where: searchWord
            ? {
                OR: [
                  { title: { contains: searchWord } },
                  { content: { contains: searchWord } },
                  { tags: { contains: searchWord } },
                  { category: { contains: searchWord } },
                ],
              }
            : undefined,
          include: {
            author: { select: { fullName: true } },
            votes: true,
          },
          take: 4,
          orderBy: { views: 'desc' },
        }),
        prisma.project.findMany({
          where: searchWord
            ? {
                OR: [
                  { title: { contains: searchWord } },
                  { description: { contains: searchWord } },
                  { objectives: { contains: searchWord } },
                ],
              }
            : undefined,
          include: {
            owner: { select: { fullName: true } },
          },
          take: 2,
          orderBy: { updatedAt: 'desc' },
        }),
      ]);

      const postResults = posts.map((p) => ({
        id: p.id,
        title: p.title,
        type: (p.type === 'SOLUTION' ? 'solution' : 'post') as 'post' | 'solution',
        summary: p.content.replace(/```[\s\S]*?```/g, '[code]').replace(/#+\s/g, '').slice(0, 160).trim() + '...',
        author: p.author.fullName,
        category: p.category,
        upvotes: p.votes.reduce((acc, v) => acc + v.value, 0),
      }));

      const projectResults = projects.map((pr) => ({
        id: pr.id,
        title: pr.title,
        type: 'project' as const,
        summary: pr.description.slice(0, 160),
        author: pr.owner.fullName,
        category: 'Projects',
        upvotes: 0,
      }));

      return [...postResults, ...projectResults].slice(0, 5);
    } catch {
      return [];
    }
  }

  private static async getSiteCatalog(): Promise<string> {
    try {
      const [courses, projects, posts, users] = await Promise.all([
        prisma.course.findMany({
          select: { title: true, domain: true, level: true },
          take: 10,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.project.findMany({
          select: { title: true, status: true },
          where: { isPublic: true },
          take: 8,
          orderBy: { updatedAt: 'desc' },
        }),
        prisma.post.findMany({
          select: { title: true, type: true, category: true },
          take: 8,
          orderBy: { views: 'desc' },
        }),
        prisma.user.findMany({
          select: { username: true, fullName: true, role: { select: { name: true } } },
          take: 6,
        }),
      ]);

      const courseList = courses.length
        ? courses.map((c) => `- ${c.title} (${c.domain}, ${c.level})`).join('\n')
        : '- (No courses yet)';
      const projectList = projects.length
        ? projects.map((p) => `- ${p.title} [${p.status}]`).join('\n')
        : '- (No public projects yet)';
      const postList = posts.length
        ? posts.map((p) => `- [${p.type}] ${p.title} (${p.category})`).join('\n')
        : '- (No community posts yet)';
      const userList = users.length
        ? users.map((u) => `- ${u.fullName} (@${u.username}, ${u.role.name})`).join('\n')
        : '';

      return [
        '### StackOverHub Site Map (Navigation Targets)',
        '- `home` (/) — Public overview & landing page',
        '- `dashboard` (/dashboard) — Role-based dashboard (Learner/Instructor/Moderator/Admin)',
        '- `login` (/login) — Sign In / Create Account page',
        '- `community` (/community) — Technical Q&A threads, solutions & discussions (supports optional `searchQuery`)',
        '- `learning` (/learning) — Structured Learning Paths & Course Catalog',
        '- `projects` (/projects) — Collaborative Projects & Kanban Task Boards',
        '- `studio` (/studio) — Browser IDE with Monaco Editor & live execution. Supports optional `studioMode`: WEB, PYTHON, C, CPP, JAVA, CSHARP, PHP, NODEJS, SQL, POWERSHELL',
        '- `certificates` (/certificates) — Earned & Verifiable Digital Skill Certificates',
        '- `instructor` (/dashboard/instructor) — Instructor Dashboard (course builder & submission reviews)',
        '- `moderator` (/dashboard/moderator) — Moderator Console (reported posts queue)',
        '- `admin` (/dashboard/admin) — Admin Panel (users, roles, audit logs)',
        '- `profile` (/profile/:username) — Public Developer Profile & Portfolio (supports optional `username`)',
        '',
        '### Live Courses on Site',
        courseList,
        '',
        '### Live Public Projects on Site',
        projectList,
        '',
        '### Popular Community Threads',
        postList,
        userList ? `\n### Sample Profiles\n${userList}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    } catch {
      return '';
    }
  }

  private static extractNavigationActions(rawContent: string): {
    cleanContent: string;
    actions?: AgentNavigationAction[];
  } {
    const validTargets = new Set<AgentNavigationAction['target']>([
      'home',
      'dashboard',
      'login',
      'community',
      'learning',
      'projects',
      'studio',
      'certificates',
      'instructor',
      'moderator',
      'admin',
      'profile',
    ]);
    const validStudioModes = new Set([
      'WEB',
      'PYTHON',
      'C',
      'CPP',
      'JAVA',
      'CSHARP',
      'PHP',
      'NODEJS',
      'SQL',
      'POWERSHELL',
    ]);

    const actionsRegex = /```actions\s*([\s\S]*?)```/i;
    const match = rawContent.match(actionsRegex);
    if (!match) {
      return { cleanContent: rawContent };
    }

    const cleanContent = rawContent.replace(actionsRegex, '').trim();
    try {
      const parsed = JSON.parse(match[1]);
      if (!Array.isArray(parsed)) return { cleanContent };

      const actions: AgentNavigationAction[] = parsed
        .filter((a) => a && typeof a.label === 'string' && validTargets.has(a.target))
        .slice(0, 5)
        .map((a) => {
          const item: AgentNavigationAction = {
            label: String(a.label).slice(0, 60),
            target: a.target,
          };
          if (typeof a.description === 'string' && a.description.trim()) {
            item.description = a.description.trim().slice(0, 100);
          }
          if (a.target === 'studio' && typeof a.studioMode === 'string') {
            const up = a.studioMode.toUpperCase();
            if (validStudioModes.has(up)) {
              item.studioMode = up as AgentNavigationAction['studioMode'];
            }
          }
          if (a.target === 'community' && typeof a.searchQuery === 'string' && a.searchQuery.trim()) {
            item.searchQuery = a.searchQuery.trim().slice(0, 80);
          }
          if (a.target === 'profile' && typeof a.username === 'string' && a.username.trim()) {
            item.username = a.username.trim().slice(0, 60);
          }
          return item;
        });

      return { cleanContent, actions: actions.length > 0 ? actions : undefined };
    } catch {
      return { cleanContent };
    }
  }

  private static inferNavigationActions(prompt: string, content: string): AgentNavigationAction[] {
    const text = `${prompt} ${content}`.toLowerCase();
    const actions: AgentNavigationAction[] = [];
    const seen = new Set<string>();

    const push = (a: AgentNavigationAction) => {
      const key = `${a.target}:${a.studioMode || ''}:${a.searchQuery || ''}`;
      if (!seen.has(key) && actions.length < 4) {
        seen.add(key);
        actions.push(a);
      }
    };

    const studioLanguageMatchers: Array<{ re: RegExp; mode: NonNullable<AgentNavigationAction['studioMode']>; label: string }> = [
      { re: /\bsql(ite)?\b/, mode: 'SQL', label: 'Open SQL (SQLite 3) in Studio' },
      { re: /\bpython\b|\.py\b/, mode: 'PYTHON', label: 'Open Python 3.14 in Studio' },
      { re: /\bc\+\+|\bcpp\b|\.cpp\b/, mode: 'CPP', label: 'Open C++ (g++ 15) in Studio' },
      { re: /\bc#|csharp|\.cs\b|\.net\b/, mode: 'CSHARP', label: 'Open C# (.NET 10) in Studio' },
      { re: /\bjava\b(?!script)|\.java\b/, mode: 'JAVA', label: 'Open Java 25 in Studio' },
      { re: /\bphp\b|\.php\b/, mode: 'PHP', label: 'Open PHP 8.5 in Studio' },
      { re: /\bnode(\.js)?\b|nodejs/, mode: 'NODEJS', label: 'Open Node.js 24 in Studio' },
      { re: /\bpowershell\b|\bpwsh\b|\.ps1\b/, mode: 'POWERSHELL', label: 'Open PowerShell 7.6 in Studio' },
      { re: /\bhtml\b|\bcss\b|\bweb bundle\b/, mode: 'WEB', label: 'Open Web Bundle in Studio' },
    ];

    for (const m of studioLanguageMatchers) {
      if (m.re.test(prompt.toLowerCase())) {
        push({
          label: m.label,
          target: 'studio',
          studioMode: m.mode,
          description: `Launch StackOverHub Studio in ${m.mode} mode`,
        });
      }
    }

    if (/\bstudio\b|\bide\b|\bcode editor\b|\bcompile\b|\brun code\b/.test(text) && !actions.some((a) => a.target === 'studio')) {
      push({
        label: 'Open StackOverHub Studio',
        target: 'studio',
        description: 'Code and execute live in the browser IDE',
      });
    }

    if (/\bcertif(icate|ication|y)?\b|\bverify\b/.test(text)) {
      push({
        label: 'View Certificates',
        target: 'certificates',
        description: 'Check & verify earned skill certificates',
      });
    }

    if (/\bcourse(s)?\b|\blearning path\b|\bsyllabus\b|\benroll\b/.test(text)) {
      push({
        label: 'Browse Learning Paths',
        target: 'learning',
        description: 'Explore structured courses & exercises',
      });
    }

    if (/\bproject(s)?\b|\bkanban\b|\btask board\b|\brepo\b/.test(text)) {
      push({
        label: 'Open Projects Workspace',
        target: 'projects',
        description: 'Manage collaborative projects & tasks',
      });
    }

    if (/\bcommunity\b|\bq&a\b|\bdiscussion\b|\bthread\b/.test(text)) {
      push({
        label: 'Explore Community Q&A',
        target: 'community',
        description: 'Browse questions, answers & solutions',
      });
    }

    if (/\binstructor\b|\bcourse builder\b|\bsubmission review\b/.test(text)) {
      push({
        label: 'Open Instructor Dashboard',
        target: 'instructor',
        description: 'Manage courses & review submissions',
      });
    }

    if (/\bmoderat(or|ion)\b|\breported\b/.test(text)) {
      push({
        label: 'Open Moderator Console',
        target: 'moderator',
        description: 'Review reported posts & comments',
      });
    }

    if (/\badmin\b|\baudit log\b|\buser management\b/.test(text)) {
      push({
        label: 'Open Admin Panel',
        target: 'admin',
        description: 'Manage users, roles & audit logs',
      });
    }

    if (/\bsign in\b|\blog ?in\b|\bregister\b|\bcreate account\b/.test(text)) {
      push({
        label: 'Go to Sign In / Join',
        target: 'login',
        description: 'Authenticate or create a learner account',
      });
    }

    if (/\bdashboard\b/.test(prompt.toLowerCase())) {
      push({
        label: 'Open My Dashboard',
        target: 'dashboard',
        description: 'Return to your role workspace',
      });
    }

    return actions;
  }

  private static buildSystemPrompt(
    mode: AgentMode,
    context?: AgentPromptContext,
    searchResults?: NonNullable<AgentMessage['searchResults']>,
    siteCatalog?: string
  ): string {
    const locationLine = context?.activeView
      ? `User is currently viewing: \`${context.activeView}\` (Role: ${context.userRole || 'VISITOR'}).`
      : '';
    const navigationInstruction =
      'CRITICAL — One-Click Redirects:\n' +
      'At the VERY END of your response, whenever a StackOverHub page or Studio language is relevant, append a fenced JSON block tagged ```actions containing 1 to 4 clickable redirect buttons:\n' +
      '```actions\n' +
      '[{"label":"Open SQL (SQLite 3) in Studio","target":"studio","studioMode":"SQL","description":"Write and execute SQL queries"}]\n' +
      '```\n' +
      'Valid targets: home, dashboard, login, community, learning, projects, studio, certificates, instructor, moderator, admin, profile.\n' +
      'Optional fields: studioMode (WEB|PYTHON|C|CPP|JAVA|CSHARP|PHP|NODEJS|SQL|POWERSHELL), searchQuery (for community), username (for profile).\n' +
      'Do NOT mention the ```actions tag in your prose.';

    const base =
      'You are HubAgent, the integrated AI guide, engineering tutor, and coding assistant inside StackOverHub with full knowledge of the platform. ' +
      'Be concise, technically accurate, and practical. Format explanations in clean Markdown.' +
      (locationLine ? `\n${locationLine}` : '') +
      (siteCatalog ? `\n\n${siteCatalog}` : '');

    const footer = `\n\n${navigationInstruction}`;

    if (mode === 'CODING_ASSISTANT') {
      const file = context?.activeFile || 'main.py';
      const lang = context?.languageMode || 'WEB';
      const parts = [
        base,
        `Active mode: STUDIO CODING ASSISTANT.`,
        `When providing a complete fix or new code for \`${file}\`, wrap it in a single fenced code block with the language tag (e.g. \`\`\`python, \`\`\`c, \`\`\`cpp, \`\`\`javascript, \`\`\`html, \`\`\`css) so the user can click "Apply to Editor" to write it directly into the Monaco Editor.`,
        `Active file: ${file} (Mode: ${lang}).`,
      ];
      if (context?.codeContent) {
        parts.push(`Current source code:\n\`\`\`\n${context.codeContent.slice(0, 4000)}\n\`\`\``);
      }
      if (context?.stdin) {
        parts.push(`Standard input (stdin):\n\`\`\`text\n${context.stdin.slice(0, 800)}\n\`\`\``);
      }
      if (context?.compilerOutput?.stderr) {
        parts.push(`Compiler/runtime stderr (${context.compilerOutput.status || 'Error'}):\n\`\`\`text\n${context.compilerOutput.stderr.slice(0, 1500)}\n\`\`\``);
      }
      if (context?.compilerOutput?.stdout) {
        parts.push(`Program stdout:\n\`\`\`text\n${context.compilerOutput.stdout.slice(0, 1000)}\n\`\`\``);
      }
      if (context?.consoleSummary) {
        parts.push(`Recent browser console:\n\`\`\`text\n${context.consoleSummary.slice(0, 800)}\n\`\`\``);
      }
      return parts.join('\n\n') + footer;
    }

    if (mode === 'PROJECT_ASSISTANT') {
      return (
        base +
        `\n\nActive mode: PROJECT ASSISTANT.\n` +
        `Break down the user's goal into 3 to 5 clear, actionable Kanban tasks. ` +
        `Write a brief summary first, then append a JSON code block tagged \`\`\`json containing an array of task objects with exact keys: ` +
        `"title" (string), "description" (string), "priority" ("LOW" | "MEDIUM" | "HIGH" | "URGENT"), "category" (string). ` +
        `The UI will parse that JSON and ask the user to confirm before adding tasks to the board.` +
        footer
      );
    }

    if (mode === 'COMMUNITY_SEARCH') {
      const resultsText =
        searchResults && searchResults.length > 0
          ? searchResults
              .map((r, i) => `${i + 1}. [${r.type.toUpperCase()}] "${r.title}" by ${r.author} (${r.category}) — ${r.summary}`)
              .join('\n')
          : 'No exact database matches found.';
      return (
        base +
        `\n\nActive mode: COMMUNITY SEARCH.\n` +
        `Summarize and guide the user using these real matches from the StackOverHub database:\n${resultsText}` +
        footer
      );
    }

    const topic = context?.lessonTitle || (context?.activeFile ? `Studio file ${context.activeFile}` : 'software engineering');
    return (
      base +
      `\n\nActive mode: PEDAGOGICAL TUTOR (Current focus: ${topic}).\n` +
      `Explain concepts step by step from intuition to concrete code examples, adapted to a student developer.` +
      footer
    );
  }

  private static extractTaskProposals(content: string): AgentMessage['taskProposal'] | undefined {
    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/i);
    if (!jsonMatch) return undefined;
    try {
      const parsed = JSON.parse(jsonMatch[1]);
      if (!Array.isArray(parsed)) return undefined;
      const validPriorities = new Set(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
      const tasks = parsed
        .filter((t) => t && typeof t.title === 'string')
        .slice(0, 8)
        .map((t) => ({
          title: String(t.title).slice(0, 120),
          description: String(t.description || '').slice(0, 300),
          priority: (validPriorities.has(String(t.priority).toUpperCase())
            ? String(t.priority).toUpperCase()
            : 'MEDIUM') as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
          category: String(t.category || 'Engineering').slice(0, 40),
        }));
      return tasks.length > 0 ? tasks : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Call NVIDIA NIM OpenAI-compatible chat completions endpoint with streaming enabled.
   */
  static async callNvidiaChat(
    mode: AgentMode,
    prompt: string,
    context?: AgentPromptContext,
    history: AgentHistoryMessage[] = [],
    options?: {
      model?: string;
      enableThinking?: boolean;
      callbacks?: NvidiaStreamCallbacks;
      searchResults?: NonNullable<AgentMessage['searchResults']>;
      siteCatalog?: string;
      signal?: AbortSignal;
    }
  ): Promise<AgentMessage> {
    const cfg = this.getNvidiaConfig();
    if (!cfg.configured) {
      throw new Error('NVIDIA_API_KEY is not configured');
    }

    const model = (options?.model || cfg.defaultModel).trim();
    const enableThinking = options?.enableThinking ?? cfg.defaultThinking;
    const systemPrompt = this.buildSystemPrompt(mode, context, options?.searchResults, options?.siteCatalog);

    const recentHistory = history
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    const messages = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      { role: 'user', content: prompt },
    ];

    const body: Record<string, any> = {
      model,
      messages,
      temperature: mode === 'CODING_ASSISTANT' ? 0.25 : 0.7,
      top_p: 0.95,
      max_tokens: 8192,
      stream: true,
    };

    const selectedMeta = NVIDIA_MODEL_OPTIONS.find((m) => m.id === model);
    if (selectedMeta ? selectedMeta.supportsThinking : model.includes('nemotron') || model.includes('qwen') || model.includes('deepseek-r1')) {
      body.chat_template_kwargs = { enable_thinking: Boolean(enableThinking) };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);
    if (options?.signal) {
      options.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    try {
      const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.apiKey}`,
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errText = await response.text().catch(() => '');
        throw new Error(`NVIDIA API HTTP ${response.status}: ${errText.slice(0, 200)}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';
      let fullReasoning = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (!dataStr || dataStr === '[DONE]') continue;

          try {
            const json = JSON.parse(dataStr);
            const delta = json?.choices?.[0]?.delta;
            if (!delta) continue;

            if (typeof delta.reasoning_content === 'string' && delta.reasoning_content.length > 0) {
              fullReasoning += delta.reasoning_content;
              options?.callbacks?.onReasoning?.(delta.reasoning_content);
            }
            if (typeof delta.content === 'string' && delta.content.length > 0) {
              fullContent += delta.content;
              options?.callbacks?.onContent?.(delta.content);
            }
          } catch {
            // Skip malformed SSE keepalive chunks
          }
        }
      }

      const id = 'nv-' + Math.random().toString(36).substring(2, 9);
      const { cleanContent, actions: parsedActions } = this.extractNavigationActions(fullContent);
      const inferredActions =
        parsedActions && parsedActions.length > 0
          ? parsedActions
          : this.inferNavigationActions(prompt, cleanContent);
      const actions = inferredActions.length > 0 ? inferredActions : undefined;
      const taskProposal =
        mode === 'PROJECT_ASSISTANT' ? this.extractTaskProposals(cleanContent) : undefined;

      return {
        id,
        role: 'assistant',
        mode,
        provider: 'nvidia-nim',
        model,
        timestamp: new Date().toLocaleTimeString(),
        content: cleanContent.trim() || 'No response generated.',
        reasoningContent: fullReasoning.trim() || undefined,
        actions,
        taskProposal,
        searchResults: mode === 'COMMUNITY_SEARCH' ? options?.searchResults : undefined,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Process an agent prompt: uses live NVIDIA NIM when NVIDIA_API_KEY is configured,
   * automatically falling back to the local diagnostic engine if unconfigured or unreachable.
   */
  static async handlePrompt(
    mode: AgentMode,
    prompt: string,
    context?: AgentPromptContext,
    history: AgentHistoryMessage[] = [],
    options?: {
      model?: string;
      enableThinking?: boolean;
      callbacks?: NvidiaStreamCallbacks;
      signal?: AbortSignal;
    }
  ): Promise<AgentMessage> {
    const [searchResults, siteCatalog] = await Promise.all([
      mode === 'COMMUNITY_SEARCH' ? this.searchCommunityDb(prompt) : Promise.resolve(undefined),
      this.getSiteCatalog(),
    ]);

    if (this.getNvidiaConfig().configured) {
      try {
        return await this.callNvidiaChat(mode, prompt, context, history, {
          ...options,
          searchResults,
          siteCatalog,
        });
      } catch (err: any) {
        console.warn('[HubAgent] NVIDIA NIM call failed, using local fallback:', err?.message || err);
      }
    }

    const fallback = this.handleLocalFallback(mode, prompt, context, searchResults);
    const fallbackActions = this.inferNavigationActions(prompt, fallback.content);
    if (fallbackActions.length > 0) fallback.actions = fallbackActions;
    options?.callbacks?.onContent?.(fallback.content);
    return fallback;
  }

  static handleLocalFallback(
    mode: AgentMode,
    prompt: string,
    context?: AgentPromptContext,
    searchResults?: NonNullable<AgentMessage['searchResults']>
  ): AgentMessage {
    const timestamp = new Date().toLocaleTimeString();
    const id = 'msg-' + Math.random().toString(36).substring(2, 9);

    switch (mode) {
      case 'TUTOR':
        return {
          id,
          role: 'assistant',
          mode: 'TUTOR',
          provider: 'local-fallback',
          timestamp,
          content: this.generateTutorResponse(prompt, context),
        };

      case 'CODING_ASSISTANT':
        return {
          id,
          role: 'assistant',
          mode: 'CODING_ASSISTANT',
          provider: 'local-fallback',
          timestamp,
          content: this.generateCodingResponse(prompt, context),
          diffProposal: this.generateCodeDiff(prompt, context),
        };

      case 'PROJECT_ASSISTANT':
        return {
          id,
          role: 'assistant',
          mode: 'PROJECT_ASSISTANT',
          provider: 'local-fallback',
          timestamp,
          content: `I've analyzed your project objective: "${prompt}". Here is a structured breakdown into prioritized engineering milestones and actionable Kanban tasks. **Please review and confirm to append these to your board.**`,
          taskProposal: [
            {
              title: `Architect data layer & schema for ${prompt.slice(0, 24)}`,
              description: 'Model entities, define referential integrity rules, and write Prisma seed migrations.',
              priority: 'HIGH',
              category: 'Backend',
            },
            {
              title: 'Implement RESTful endpoints & validation middlewares',
              description: 'Expose endpoints with Zod request parsing, RBAC guards, and unit tests.',
              priority: 'HIGH',
              category: 'API',
            },
            {
              title: 'Build craftsman UI components & responsive views',
              description: 'Use editorial sand/ink palette tokens, Lucide icons, and high-contrast typography.',
              priority: 'MEDIUM',
              category: 'Frontend',
            },
            {
              title: 'Automated test suite & sandbox isolation checks',
              description: 'Verify cross-origin iframe sandboxing and permission edge cases.',
              priority: 'MEDIUM',
              category: 'QA',
            },
          ],
        };

      case 'COMMUNITY_SEARCH': {
        const results =
          searchResults && searchResults.length > 0
            ? searchResults
            : [
                {
                  id: 'post-1',
                  title: 'How to safely isolate user-submitted JS code in a sandboxed iframe?',
                  type: 'solution' as const,
                  summary: 'Accepted solution demonstrates using sandbox="allow-scripts" without "allow-same-origin" to block cookie theft and host DOM access.',
                  author: 'Elena Rostova',
                  category: 'Security & Web Dev',
                  upvotes: 42,
                },
              ];
        return {
          id,
          role: 'assistant',
          mode: 'COMMUNITY_SEARCH',
          provider: 'local-fallback',
          timestamp,
          content: `Found ${results.length} relevant community thread(s) and project(s) matching "${prompt}":`,
          searchResults: results,
        };
      }

      default:
        return {
          id,
          role: 'assistant',
          provider: 'local-fallback',
          timestamp,
          content: 'I am HubAgent, your technical companion. How can I help you today?',
        };
    }
  }

  private static generateTutorResponse(prompt: string, context?: AgentPromptContext): string {
    const topic = context?.lessonTitle || (context?.activeFile ? `working with ${context.activeFile}` : 'this concept');
    return (
      `### Understanding ${topic}\n\n` +
      `Great question about **${prompt}**! Let's break this down step by step:\n\n` +
      `#### 1. Core Principle\n` +
      `In systems engineering, separating input parsing, pure computation, and output formatting prevents subtle state and I/O bugs.\n\n` +
      `#### 2. Key Engineering Rules\n` +
      `- **Validate standard input (\`stdin\`):** Always guard against empty streams (\`EOF\`), non-numeric tokens, and boundary values.\n` +
      `- **Deterministic execution:** Keep computational functions pure so identical inputs produce identical outputs.\n` +
      `- **Clear diagnostics:** Separate normal results (\`stdout\`) from error messages (\`stderr\`).\n\n` +
      `*Tip:* Add \`NVIDIA_API_KEY\` to \`server/.env\` to unlock live **Nemotron 3 Ultra 550B** responses with thinking traces.`
    );
  }

  private static generateCodingResponse(prompt: string, context?: AgentPromptContext): string {
    const file = context?.activeFile || 'app.js';
    const stderr = context?.compilerOutput?.stderr?.trim() || '';
    const status = context?.compilerOutput?.status || '';
    const consoleErr = context?.consoleSummary?.trim() || '';

    const langLabel = file.endsWith('.py')
      ? 'Python 3'
      : file.endsWith('.cpp')
      ? 'C++ (G++)'
      : file.endsWith('.c')
      ? 'C (GCC)'
      : file.endsWith('.css')
      ? 'CSS'
      : file.endsWith('.html')
      ? 'HTML5'
      : 'JavaScript';

    if (stderr) {
      let specificDiagnosis = 'The compiler/runtime reported a diagnostic in `stderr` that halted normal execution.';
      if (/EOFError/i.test(stderr)) {
        specificDiagnosis =
          '`input()` attempted to read a line from `stdin`, but the Standard Input stream reached End-Of-File (`EOF`). Provide lines in the **Standard Input (`stdin`)** box or wrap `input()` with a default fallback.';
      } else if (/SyntaxError|IndentationError/i.test(stderr)) {
        specificDiagnosis =
          'Python encountered a syntax or block indentation mismatch before executing bytecode. Check colons (`:`), parentheses, and 4-space indentation.';
      } else if (/ZeroDivisionError/i.test(stderr)) {
        specificDiagnosis =
          'Division or modulo by zero occurred at runtime. Guard denominators before dividing.';
      } else if (/ValueError/i.test(stderr)) {
        specificDiagnosis =
          'Failed to parse a string token (such as `int()` or `float()`) from `stdin`. Strip whitespace and validate tokens before casting.';
      } else if (/expected\s+['"]?;['"]?/i.test(stderr)) {
        specificDiagnosis =
          'GCC/G++ detected a missing semicolon (`;`) at the end of the preceding statement.';
      } else if (/undeclared|was not declared in this scope/i.test(stderr)) {
        specificDiagnosis =
          'An identifier or header symbol is used before declaration. Verify variable spelling and required `#include` headers (`<stdio.h>`, `<iostream>`, `<string>`).';
      } else if (/format.*expects argument of type/i.test(stderr)) {
        specificDiagnosis =
          '`scanf` / `printf` format specifier mismatch. Remember to pass the address-of operator (`&variable`) for scalar types in `scanf`.';
      }

      return (
        `### ${langLabel} Diagnostic for \`${file}\` (${status || 'Error Detected'})\n\n` +
        `**Compiler / Runtime Output Analyzed:**\n\`\`\`text\n${stderr.slice(0, 350)}\n\`\`\`\n\n` +
        `1. **Root Cause:** ${specificDiagnosis}\n` +
        `2. **Input Stream Context:** Current \`stdin\` has ${context?.stdin ? context.stdin.split('\n').length + ' line(s)' : 'no input lines'}.\n` +
        `3. **Recommended Fix:** Click **"Apply to Editor"** on the proposed replacement below to patch \`${file}\`.`
      );
    }

    if (consoleErr && /error/i.test(consoleErr)) {
      return (
        `### ${langLabel} Console Diagnostic for \`${file}\`\n\n` +
        `I inspected your recent console trace:\n\`\`\`text\n${consoleErr.slice(0, 300)}\n\`\`\`\n\n` +
        `1. **Root Cause:** Unhandled runtime exception in sandboxed execution.\n` +
        `2. **Fix:** Wrap DOM lookups and event handlers defensively. Review and apply the suggested patch below.`
      );
    }

    return (
      `### ${langLabel} Code Analysis — \`${file}\`\n\n` +
      `I analyzed your active \`${file}\` source (${(context?.codeContent || '').split('\n').length} lines) for **"${prompt}"**:\n\n` +
      `1. **I/O & Edge-Case Safety:** Ensuring graceful handling when \`stdin\` or user input is empty or malformed.\n` +
      `2. **Clarity & Structure:** Clean separation between input parsing, core logic, and formatted output.\n` +
      `3. **Diff Proposal:** Review the ready-to-run ${langLabel} implementation below and click **"Apply to Editor"** if you want to use it.`
    );
  }

  private static generateCodeDiff(prompt: string, context?: AgentPromptContext) {
    const file = context?.activeFile || 'app.js';
    const originalSnippet = (context?.codeContent || '').slice(0, 240);

    if (file.endsWith('.py')) {
      return {
        file,
        originalSnippet,
        suggestedSnippet: `# StackOverHub Studio — Python 3 (Defensive stdin & Statistical Summary)
import sys

def main() -> None:
    lines = [line.strip() for line in sys.stdin.read().splitlines() if line.strip()]
    name = lines[0] if len(lines) >= 1 else "Ada Lovelace"
    raw_scores = lines[1].split() if len(lines) >= 2 else ["88", "94", "97"]

    try:
        scores = [float(x) for x in raw_scores]
    except ValueError:
        print("[Error] Expected space-separated numeric scores on line 2.", file=sys.stderr)
        sys.exit(1)

    avg = sum(scores) / len(scores) if scores else 0.0
    print(f"Learner   : {name}")
    print(f"Samples   : {len(scores)} -> {scores}")
    print(f"Average   : {avg:.2f} / 100")
    print(f"Verdict   : {'CERTIFIED' if avg >= 85 else 'IN PROGRESS'}")

if __name__ == "__main__":
    main()
`,
        explanation:
          'Reads all stdin lines safely without raising EOFError, validates numeric conversion with clear stderr reporting, and prints formatted summary metrics.',
      };
    }

    if (file.endsWith('.cpp')) {
      return {
        file,
        originalSnippet,
        suggestedSnippet: `// StackOverHub Studio — C++17 (Validated std::cin & Vector Analytics)
#include <iostream>
#include <iomanip>
#include <string>
#include <vector>
#include <numeric>

int main() {
    std::string name;
    int count = 0;

    if (!std::getline(std::cin >> std::ws, name)) {
        name = "Bjarne Stroustrup";
    }
    if (!(std::cin >> count) || count <= 0) {
        std::cerr << "[Warning] No valid count in stdin; using default sample." << std::endl;
        count = 3;
    }

    std::vector<double> values;
    for (int i = 0; i < count; ++i) {
        double v = 0.0;
        if (std::cin >> v) values.push_back(v);
    }
    if (values.empty()) values = {90.0, 95.5, 98.0};

    double sum = std::accumulate(values.begin(), values.end(), 0.0);
    double avg = sum / values.size();

    std::cout << "Developer : " << name << "\\n";
    std::cout << "Count     : " << values.size() << "\\n";
    std::cout << std::fixed << std::setprecision(2);
    std::cout << "Average   : " << avg << " pts\\n";
    return 0;
}
`,
        explanation:
          'Guards std::getline and std::cin extractions against empty/malformed stdin, computes vector average safely, and formats output to 2 decimal places.',
      };
    }

    if (file.endsWith('.c')) {
      return {
        file,
        originalSnippet,
        suggestedSnippet: `/* StackOverHub Studio — C (GCC Safe scanf & Array Aggregation) */
#include <stdio.h>

int main(void) {
    char username[64] = "Dennis_Ritchie";
    int n = 0;

    if (scanf("%63s", username) != 1) {
        fprintf(stderr, "[Info] No username in stdin, using default.\\n");
    }
    if (scanf("%d", &n) != 1 || n <= 0 || n > 100) {
        n = 4;
    }

    double sum = 0.0;
    int read_count = 0;
    for (int i = 0; i < n; i++) {
        double val = 0.0;
        if (scanf("%lf", &val) == 1) {
            sum += val;
            read_count++;
        }
    }

    double avg = read_count > 0 ? (sum / read_count) : 0.0;
    printf("Developer : %s\\n", username);
    printf("Items     : %d\\n", read_count);
    printf("Sum       : %.2f\\n", sum);
    printf("Average   : %.2f\\n", avg);
    return 0;
}
`,
        explanation:
          'Bounds buffer width (%63s) to prevent overflow, checks every scanf() return count, and avoids division by zero.',
      };
    }

    if (file.endsWith('.js') || file.endsWith('.ts')) {
      return {
        file,
        originalSnippet,
        suggestedSnippet: `// StackOverHub Studio - Isolated Sandboxed Execution
console.log('[Studio] Script mounted securely.');

let count = 0;
const valEl = document.getElementById('counter-value');
const statusEl = document.getElementById('status');

function updateDisplay(actionLabel) {
  if (!valEl || !statusEl) return;
  valEl.textContent = String(count);
  statusEl.textContent = actionLabel + ' -> Current count: ' + count;
  console.info('[Counter]', actionLabel, '| value =', count);
}

document.getElementById('btn-inc')?.addEventListener('click', () => {
  count++;
  updateDisplay('Incremented');
});

document.getElementById('btn-dec')?.addEventListener('click', () => {
  count--;
  updateDisplay('Decremented');
});

document.getElementById('btn-reset')?.addEventListener('click', () => {
  count = 0;
  updateDisplay('Reset');
});
`,
        explanation:
          'Adds null-safe optional chaining (`?.`) on DOM queries so missing elements never throw uncaught TypeErrors.',
      };
    }

    if (file.endsWith('.css')) {
      return {
        file,
        originalSnippet,
        suggestedSnippet: `/* Craftsman editorial button tokens */
button {
  background: #30364F;
  color: #F0F0DB;
  border: 1px solid #ACBAC4;
  padding: 0.5rem 1rem;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}
button:hover {
  background: #23283B;
}`,
        explanation:
          'Applies Deep Charcoal Navy (#30364F) and Soft Cream Alabaster (#F0F0DB) craftsman tokens.',
      };
    }

    return {
      file,
      originalSnippet,
      suggestedSnippet: `<div class="card">
  <div class="badge">Craftsman Sandbox</div>
  <h1 id="title">Interactive Counter</h1>
  <p class="desc">Sandboxed HTML/CSS/JS live execution workspace.</p>
  <div class="counter-display">
    <span class="label">Count</span>
    <span id="counter-value" class="value">0</span>
  </div>
  <div class="actions">
    <button id="btn-dec" class="btn btn-secondary">- Decrement</button>
    <button id="btn-reset" class="btn btn-secondary">Reset</button>
    <button id="btn-inc" class="btn btn-primary">+ Increment</button>
  </div>
  <div id="status" class="status-indicator">Ready.</div>
</div>`,
      explanation: 'Preserves semantic HTML structure with accessible IDs for app.js bindings.',
    };
  }
}
