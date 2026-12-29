interface Env {
  NVIDIA_API_KEY?: string;
  NVIDIA_BASE_URL?: string;
  NVIDIA_MODEL?: string;
  NVIDIA_ENABLE_THINKING?: string;
}

interface ActionItem {
  label: string;
  target: string;
  description?: string;
  studioMode?: string;
  searchQuery?: string;
  username?: string;
}

const VALID_TARGETS = new Set([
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

const VALID_STUDIO_MODES = new Set([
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

const SITE_MAP = `### StackOverHub Site Map (Navigation Targets)
- \`home\` (/) — Public overview & landing page
- \`dashboard\` (/dashboard) — Role-based dashboard (Learner/Instructor/Moderator/Admin)
- \`login\` (/login) — Sign In / Create Account page
- \`community\` (/community) — Technical Q&A threads, solutions & discussions (supports optional \`searchQuery\`)
- \`learning\` (/learning) — Structured Learning Paths & Course Catalog
- \`projects\` (/projects) — Collaborative Projects & Kanban Task Boards
- \`studio\` (/studio) — Browser IDE with Monaco Editor & live execution. Supports optional \`studioMode\`: WEB, PYTHON, C, CPP, JAVA, CSHARP, PHP, NODEJS, SQL, POWERSHELL
- \`certificates\` (/certificates) — Earned & Verifiable Digital Skill Certificates
- \`instructor\` (/dashboard/instructor) — Instructor Dashboard
- \`moderator\` (/dashboard/moderator) — Moderator Console
- \`admin\` (/dashboard/admin) — Admin Panel
- \`profile\` (/profile/:username) — Public Developer Profile (supports optional \`username\`)`;

function buildSystemPrompt(mode: string, ctx: any): string {
  const locationLine = ctx?.activeView
    ? `User is currently viewing: \`${ctx.activeView}\` (Role: ${ctx.userRole || 'VISITOR'}).`
    : '';
  const navInstruction =
    'CRITICAL — One-Click Redirects:\n' +
    'At the VERY END of your response, whenever a StackOverHub page or Studio language is relevant, append a fenced JSON block tagged ```actions containing 1 to 4 clickable redirect buttons:\n' +
    '```actions\n' +
    '[{"label":"Open SQL (SQLite 3) in Studio","target":"studio","studioMode":"SQL","description":"Write and execute SQL queries"}]\n' +
    '```\n' +
    'Valid targets: home, dashboard, login, community, learning, projects, studio, certificates, instructor, moderator, admin, profile.\n' +
    'Optional fields: studioMode (WEB|PYTHON|C|CPP|JAVA|CSHARP|PHP|NODEJS|SQL|POWERSHELL), searchQuery (for community), username (for profile).\n' +
    'Do NOT mention the ```actions tag in your prose.';

  const parts = [
    'You are HubAgent, the integrated AI guide, engineering tutor, and coding assistant inside StackOverHub. Be concise, technically accurate, and practical. Format in clean Markdown.',
    locationLine,
    SITE_MAP,
  ].filter(Boolean);

  if (mode === 'CODING_ASSISTANT') {
    parts.push(`Active mode: STUDIO CODING ASSISTANT. Active file: ${ctx?.activeFile || 'main.py'} (${ctx?.languageMode || 'WEB'}). Wrap fixes in a single fenced code block so the user can click "Apply to Editor".`);
    if (ctx?.codeContent) parts.push(`Current source code:\n\`\`\`\n${String(ctx.codeContent).slice(0, 4000)}\n\`\`\``);
    if (ctx?.stdin) parts.push(`stdin:\n\`\`\`text\n${String(ctx.stdin).slice(0, 800)}\n\`\`\``);
    if (ctx?.compilerOutput?.stderr) parts.push(`stderr:\n\`\`\`text\n${String(ctx.compilerOutput.stderr).slice(0, 1500)}\n\`\`\``);
    if (ctx?.compilerOutput?.stdout) parts.push(`stdout:\n\`\`\`text\n${String(ctx.compilerOutput.stdout).slice(0, 1000)}\n\`\`\``);
  } else if (mode === 'PROJECT_ASSISTANT') {
    parts.push('Active mode: PROJECT ASSISTANT. Break down the user goal into 3-5 Kanban tasks and append a ```json array with keys title, description, priority (LOW|MEDIUM|HIGH|URGENT), category.');
  } else if (mode === 'COMMUNITY_SEARCH') {
    parts.push('Active mode: COMMUNITY SEARCH. Help the user find relevant Q&A threads, learning paths, and community projects on StackOverHub.');
  } else {
    parts.push('Active mode: PEDAGOGICAL TUTOR. Explain concepts step by step adapted to a student developer.');
  }

  parts.push(navInstruction);
  return parts.join('\n\n');
}

function extractActions(raw: string): { cleanContent: string; actions?: ActionItem[] } {
  const re = /```actions\s*([\s\S]*?)```/i;
  const match = raw.match(re);
  if (!match) return { cleanContent: raw };
  const cleanContent = raw.replace(re, '').trim();
  try {
    const parsed = JSON.parse(match[1]);
    if (!Array.isArray(parsed)) return { cleanContent };
    const actions: ActionItem[] = parsed
      .filter((a: any) => a && typeof a.label === 'string' && VALID_TARGETS.has(a.target))
      .slice(0, 5)
      .map((a: any) => {
        const item: ActionItem = { label: String(a.label).slice(0, 60), target: a.target };
        if (typeof a.description === 'string' && a.description.trim()) item.description = a.description.trim().slice(0, 100);
        if (a.target === 'studio' && typeof a.studioMode === 'string' && VALID_STUDIO_MODES.has(a.studioMode.toUpperCase())) {
          item.studioMode = a.studioMode.toUpperCase();
        }
        if (a.target === 'community' && typeof a.searchQuery === 'string' && a.searchQuery.trim()) {
          item.searchQuery = a.searchQuery.trim().slice(0, 80);
        }
        if (a.target === 'profile' && typeof a.username === 'string' && a.username.trim()) {
          item.username = a.username.trim().slice(0, 60);
        }
        return item;
      });
    return { cleanContent, actions: actions.length ? actions : undefined };
  } catch {
    return { cleanContent };
  }
}

function inferActions(prompt: string, content: string): ActionItem[] {
  const p = prompt.toLowerCase();
  const text = `${prompt} ${content}`.toLowerCase();
  const out: ActionItem[] = [];
  const seen = new Set<string>();
  const push = (a: ActionItem) => {
    const key = `${a.target}:${a.studioMode || ''}`;
    if (!seen.has(key) && out.length < 4) {
      seen.add(key);
      out.push(a);
    }
  };
  const langs: Array<[RegExp, string, string]> = [
    [/\bsql(ite)?\b/, 'SQL', 'Open SQL (SQLite 3) in Studio'],
    [/\bpython\b|\.py\b/, 'PYTHON', 'Open Python 3.14 in Studio'],
    [/\bc\+\+|\bcpp\b|\.cpp\b/, 'CPP', 'Open C++ (g++ 15) in Studio'],
    [/\bc#|csharp|\.cs\b|\.net\b/, 'CSHARP', 'Open C# (.NET 10) in Studio'],
    [/\bjava\b(?!script)|\.java\b/, 'JAVA', 'Open Java 25 in Studio'],
    [/\bphp\b|\.php\b/, 'PHP', 'Open PHP 8.5 in Studio'],
    [/\bnode(\.js)?\b|nodejs/, 'NODEJS', 'Open Node.js 24 in Studio'],
    [/\bpowershell\b|\bpwsh\b|\.ps1\b/, 'POWERSHELL', 'Open PowerShell 7.6 in Studio'],
    [/\bhtml\b|\bcss\b|\bweb bundle\b/, 'WEB', 'Open Web Bundle in Studio'],
  ];
  for (const [re, mode, label] of langs) {
    if (re.test(p)) push({ label, target: 'studio', studioMode: mode, description: `Launch Studio in ${mode} mode` });
  }
  if (/\bstudio\b|\bide\b|\bcompile\b/.test(text) && !out.some((a) => a.target === 'studio')) {
    push({ label: 'Open StackOverHub Studio', target: 'studio', description: 'Code and execute live in the browser IDE' });
  }
  if (/\bcertif/.test(text)) push({ label: 'View Certificates', target: 'certificates', description: 'Check & verify earned skill certificates' });
  if (/\bcourse|\blearning path|\benroll/.test(text)) push({ label: 'Browse Learning Paths', target: 'learning', description: 'Explore structured courses & exercises' });
  if (/\bproject|\bkanban/.test(text)) push({ label: 'Open Projects Workspace', target: 'projects', description: 'Manage collaborative projects & tasks' });
  if (/\bcommunity|\bq&a|\bthread/.test(text)) push({ label: 'Explore Community Q&A', target: 'community', description: 'Browse questions & solutions' });
  return out;
}

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const apiKey = (context.env.NVIDIA_API_KEY || '').trim();
  const baseUrl = (context.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
  const defaultModel = (context.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b').trim();

  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'NVIDIA_API_KEY is not configured on Cloudflare Pages.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: any;
  try {
    body = await context.request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body.' }), { status: 400 });
  }

  const mode = body.mode || 'TUTOR';
  const prompt = String(body.prompt || '').trim();
  if (!prompt) {
    return new Response(JSON.stringify({ error: 'Prompt is required.' }), { status: 400 });
  }

  const model = (body.model || defaultModel).trim();
  const enableThinking = typeof body.enableThinking === 'boolean' ? body.enableThinking : true;
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

  const messages = [
    { role: 'system', content: buildSystemPrompt(mode, body.context) },
    ...history
      .filter((m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 2000) })),
    { role: 'user', content: prompt },
  ];

  const nvidiaPayload: Record<string, any> = {
    model,
    messages,
    temperature: mode === 'CODING_ASSISTANT' ? 0.25 : 0.7,
    top_p: 0.95,
    max_tokens: 8192,
    stream: true,
    chat_template_kwargs: { enable_thinking: enableThinking },
  };

  const upstream = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(nvidiaPayload),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => '');
    return new Response(JSON.stringify({ error: `NVIDIA API HTTP ${upstream.status}: ${errText.slice(0, 200)}` }), {
      status: upstream.status || 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      const reader = upstream.body!.getReader();
      let buffer = '';
      let fullContent = '';
      let fullReasoning = '';

      try {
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
                send('reasoning', { chunk: delta.reasoning_content });
              }
              if (typeof delta.content === 'string' && delta.content.length > 0) {
                fullContent += delta.content;
                send('token', { chunk: delta.content });
              }
            } catch {
              // ignore keepalive chunks
            }
          }
        }

        const { cleanContent, actions: parsedActions } = extractActions(fullContent);
        const actions = parsedActions?.length ? parsedActions : inferActions(prompt, cleanContent);

        send('done', {
          message: {
            id: 'cf-' + Math.random().toString(36).slice(2, 9),
            role: 'assistant',
            mode,
            provider: 'nvidia-nim',
            model,
            timestamp: new Date().toLocaleTimeString(),
            content: cleanContent.trim() || 'No response generated.',
            reasoningContent: fullReasoning.trim() || undefined,
            actions: actions.length ? actions : undefined,
          },
        });
      } catch (err: any) {
        send('error', { error: err?.message || 'Streaming error' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
};
