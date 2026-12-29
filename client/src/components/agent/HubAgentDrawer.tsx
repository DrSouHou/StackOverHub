import React, { useState, useEffect, useRef } from 'react';
import { useStudio } from '../../context/StudioContext';
import { useAuth } from '../../context/AuthContext';
import {
  HubAgentMode,
  AgentChatMessage,
  AgentModelOption,
  AgentSessionSummary,
  AgentNavigationAction,
} from '../../types';
import { api } from '../../services/api';
import { ConfirmationModal } from '../common/ConfirmationModal';
import {
  Bot,
  X,
  Send,
  Sparkles,
  BookOpen,
  Code2,
  ListTodo,
  Search,
  Check,
  ExternalLink,
  ThumbsUp,
  FileCode,
  AlertTriangle,
  History,
  Trash2,
  Plus,
  Brain,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  FolderKanban,
  Award,
  LayoutDashboard,
  Shield,
  User,
  LogIn,
  Home,
  Copy,
  Square,
} from 'lucide-react';

interface HubAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (view: string) => void;
  currentView?: string;
  onExecuteAction?: (action: AgentNavigationAction) => void;
}

const DEFAULT_WELCOME: AgentChatMessage = {
  id: 'welcome',
  role: 'assistant',
  mode: 'TUTOR',
  timestamp: new Date().toLocaleTimeString(),
  content:
    `### Welcome to HubAgent\n` +
    `Powered by **NVIDIA NIM (\`nvidia/nemotron-3.5-lightning-30b-a3b\`)** with thinking & live streaming (plus automatic offline fallback).\n\n` +
    `Select a mode above or click **Explain Error** / **Debug Code** inside Studio to analyze your active code immediately.`,
};

function generateClientSideStudioDiagnosis(
  prompt: string,
  activeFile: string,
  _languageMode: string,
  codeContent: string,
  stdin: string,
  stdout: string,
  stderr: string
): AgentChatMessage {
  const id = 'local-ai-' + Date.now();
  const timestamp = new Date().toLocaleTimeString();
  const cleanErr = stderr.trim();

  const langLabel = activeFile.endsWith('.py')
    ? 'Python 3'
    : activeFile.endsWith('.cpp')
    ? 'C++ (G++)'
    : activeFile.endsWith('.c')
    ? 'C (GCC)'
    : activeFile.endsWith('.css')
    ? 'CSS'
    : activeFile.endsWith('.html')
    ? 'HTML5'
    : 'JavaScript';

  let patchedCode = codeContent;
  let patchExplanation = `Applies defensive ${langLabel} input validation and error handling.`;
  let diagnosis = `I reviewed \`${activeFile}\` (${langLabel}) along with your \`stdin\` and console output.`;

  const semiLineMatch = cleanErr.match(/:(\d+)(?::\d+)?:\s*error:\s*expected\s*['"]?;['"]?/i);
  if (semiLineMatch && (activeFile.endsWith('.c') || activeFile.endsWith('.cpp'))) {
    const errLine = Math.max(1, parseInt(semiLineMatch[1], 10));
    const lines = codeContent.split('\n');
    for (const candidateIdx of [errLine - 1, errLine - 2]) {
      if (candidateIdx >= 0 && candidateIdx < lines.length) {
        const trimmed = lines[candidateIdx].replace(/\/\/.*$/, '').trimEnd();
        if (
          trimmed &&
          !trimmed.endsWith(';') &&
          !trimmed.endsWith('{') &&
          !trimmed.endsWith('}') &&
          !trimmed.startsWith('#')
        ) {
          lines[candidateIdx] = trimmed + ';';
          patchedCode = lines.join('\n');
          patchExplanation = `Appends the missing semicolon (;) at line ${candidateIdx + 1}.`;
          diagnosis =
            `### ${langLabel} Compilation Error Fixed\n\n` +
            `- **Compiler stderr:** \`${cleanErr.split('\n')[0]}\`\n` +
            `- **Root Cause:** Statement on **line ${candidateIdx + 1}** is missing a terminating semicolon (\`;\`).\n` +
            `- **Fix:** Added \`;\` on line ${candidateIdx + 1}. Click **Apply to Editor** below and re-run.`;
          break;
        }
      }
    }
  }

  if (patchedCode === codeContent) {
    diagnosis = cleanErr
      ? `### ${langLabel} Error Analysis for \`${activeFile}\`\n\n\`\`\`text\n${cleanErr.slice(0, 300)}\n\`\`\`\n\n- **stdin lines:** ${stdin.trim() ? stdin.split('\n').length : 0}\n- **Next step:** Click **Apply to Editor** on the suggestion below or add \`NVIDIA_API_KEY\` in \`server/.env\` for live Nemotron 3 Ultra reasoning.`
      : `### ${langLabel} Review — \`${activeFile}\`\n\nI inspected your code for **"${prompt.slice(0, 90)}"** (${stdout ? 'produces stdout' : 'ready to run'}).`;
  }

  return {
    id,
    role: 'assistant',
    mode: 'CODING_ASSISTANT',
    provider: 'local-fallback',
    timestamp,
    content: diagnosis,
    diffProposal:
      patchedCode !== codeContent
        ? {
            file: activeFile,
            originalSnippet: codeContent.slice(0, 200),
            suggestedSnippet: patchedCode,
            explanation: patchExplanation,
          }
        : undefined,
  };
}

export const HubAgentDrawer: React.FC<HubAgentDrawerProps> = ({
  isOpen,
  onClose,
  onNavigate,
  currentView,
  onExecuteAction,
}) => {
  const { user, isAuthenticated } = useAuth();
  const {
    languageMode,
    activeFileName,
    activeFile,
    stdin,
    lastExecutionResult,
    consoleLogs,
    pendingAgentRequest,
    clearPendingAgentRequest,
    addConsoleLog,
    applyCodeToActiveFile,
  } = useStudio();

  const [mode, setMode] = useState<HubAgentMode>('TUTOR');
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<AgentChatMessage[]>([DEFAULT_WELCOME]);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [appliedKey, setAppliedKey] = useState<string | null>(null);

  // NVIDIA NIM settings
  const [nvidiaConfigured, setNvidiaConfigured] = useState(false);
  const [models, setModels] = useState<AgentModelOption[]>([
    {
      id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      label: 'Nemotron 3.5 Lightning 30B',
      supportsThinking: true,
      description: 'Fast low-latency coding & chat assistant',
    },
  ]);
  const [selectedModel, setSelectedModel] = useState('nvidia/nemotron-3.5-lightning-30b-a3b');
  const [enableThinking, setEnableThinking] = useState(true);
  const [expandedReasoning, setExpandedReasoning] = useState<Record<string, boolean>>({});

  // Saved session history drawer
  const [showHistory, setShowHistory] = useState(false);
  const [sessions, setSessions] = useState<AgentSessionSummary[]>([]);

  const [pendingTaskConfirmation, setPendingTaskConfirmation] = useState<{
    isOpen: boolean;
    tasks: any[];
  }>({
    isOpen: false,
    tasks: [],
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const streamEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastHandledRequestIdRef = useRef<string | null>(null);

  // Focus composer when drawer opens
  useEffect(() => {
    if (isOpen && !showHistory) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, showHistory]);

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  // Load NVIDIA model configuration on drawer open
  useEffect(() => {
    if (!isOpen) return;
    api
      .getAgentModels()
      .then((info) => {
        setNvidiaConfigured(info.configured);
        if (info.models?.length) setModels(info.models);
        if (info.defaultModel) setSelectedModel(info.defaultModel);
        if (typeof info.enableThinkingDefault === 'boolean') {
          setEnableThinking(info.enableThinkingDefault);
        }
      })
      .catch(() => {
        setNvidiaConfigured(false);
      });
  }, [isOpen]);

  // Load saved chat sessions when History is opened
  useEffect(() => {
    if (!showHistory || !isAuthenticated) return;
    api
      .getAgentSessions()
      .then(setSessions)
      .catch(() => setSessions([]));
  }, [showHistory, isAuthenticated]);

  useEffect(() => {
    if (isOpen) {
      streamEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  const startNewChat = () => {
    setSessionId(undefined);
    setMessages([{ ...DEFAULT_WELCOME, timestamp: new Date().toLocaleTimeString() }]);
    setShowHistory(false);
  };

  const loadSession = (s: AgentSessionSummary) => {
    setSessionId(s.id);
    setMode(s.mode || 'TUTOR');
    setMessages(s.messages && s.messages.length > 0 ? s.messages : [DEFAULT_WELCOME]);
    setShowHistory(false);
  };

  const handleDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await api.deleteAgentSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (sessionId === id) startNewChat();
    } catch {
      // ignore
    }
  };

  const dispatchPrompt = async (
    text: string,
    activeMode: HubAgentMode,
    explicitSnapshot?: NonNullable<typeof pendingAgentRequest>['contextSnapshot']
  ) => {
    if (!text.trim()) return;

    const targetFile = explicitSnapshot?.activeFile || activeFileName;
    const targetLangMode = explicitSnapshot?.languageMode || languageMode;
    const targetCode = explicitSnapshot?.codeContent ?? activeFile?.content ?? '';
    const targetStdin = explicitSnapshot?.stdin ?? stdin;
    const targetStdout = explicitSnapshot?.stdout ?? lastExecutionResult?.stdout ?? '';
    const targetStderr =
      explicitSnapshot?.stderr ??
      lastExecutionResult?.stderr ??
      consoleLogs
        .filter((l) => l.type === 'error')
        .map((l) => l.text)
        .join('\n');

    const userMsg: AgentChatMessage = {
      id: 'usr-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      role: 'user',
      mode: activeMode,
      timestamp: new Date().toLocaleTimeString(),
      content: text,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
      .slice(-8)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const streamingId = 'stream-' + Date.now();
    const streamingPlaceholder: AgentChatMessage = {
      id: streamingId,
      role: 'assistant',
      mode: activeMode,
      provider: nvidiaConfigured ? 'nvidia-nim' : 'local-fallback',
      model: nvidiaConfigured ? selectedModel : undefined,
      timestamp: new Date().toLocaleTimeString(),
      content: '',
      reasoningContent: '',
    };

    setMessages((prev) => [...prev, userMsg, streamingPlaceholder]);
    setIsLoading(true);

    const compilerContext =
      explicitSnapshot || lastExecutionResult
        ? {
            status: explicitSnapshot?.status || lastExecutionResult?.status,
            stdout: targetStdout,
            stderr: targetStderr,
            executionTimeFormatted: lastExecutionResult?.executionTimeFormatted,
          }
        : null;

    const consoleSummary = consoleLogs
      .slice(-6)
      .map((l) => `[${l.type.toUpperCase()}] ${l.text}`)
      .join('\n');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      let receivedFinal = false;
      await api.streamHubAgent(
        {
          mode: activeMode,
          prompt: text,
          sessionId,
          history: historyPayload,
          model: selectedModel,
          enableThinking,
          context: {
            activeView: currentView,
            userRole: user?.role || 'VISITOR',
            activeFile: targetFile,
            languageMode: targetLangMode,
            codeContent: targetCode,
            stdin: targetStdin,
            compilerOutput: compilerContext,
            consoleSummary,
          },
        },
        {
          onReasoning: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingId
                  ? { ...m, reasoningContent: (m.reasoningContent || '') + chunk }
                  : m
              )
            );
          },
          onToken: (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamingId ? { ...m, content: m.content + chunk } : m))
            );
          },
          onDone: (finalMsg, newSessionId) => {
            receivedFinal = true;
            if (newSessionId) setSessionId(newSessionId);
            setMessages((prev) =>
              prev.map((m) => (m.id === streamingId ? { ...finalMsg, id: streamingId } : m))
            );
          },
        },
        controller.signal
      );

      if (!receivedFinal && !controller.signal.aborted) {
        throw new Error('Empty stream');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamingId && !m.content.trim()
              ? { ...m, content: '_Generation stopped._' }
              : m
          )
        );
      } else {
        const fallbackMsg = generateClientSideStudioDiagnosis(
          text,
          targetFile,
          targetLangMode,
          targetCode,
          targetStdin,
          targetStdout,
          targetStderr
        );
        setMessages((prev) => prev.map((m) => (m.id === streamingId ? fallbackMsg : m)));
      }
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (
      isOpen &&
      pendingAgentRequest &&
      pendingAgentRequest.id !== lastHandledRequestIdRef.current
    ) {
      lastHandledRequestIdRef.current = pendingAgentRequest.id;
      const { prompt, mode: targetMode, contextSnapshot } = pendingAgentRequest;
      setMode(targetMode);
      setInputPrompt('');
      setShowHistory(false);
      clearPendingAgentRequest();
      dispatchPrompt(prompt, targetMode, contextSnapshot);
    }
  }, [isOpen, pendingAgentRequest]);

  if (!isOpen) return null;

  const modeDescriptions: Record<HubAgentMode, { title: string; desc: string; icon: any }> = {
    TUTOR: {
      title: 'Pedagogical Tutor',
      desc: 'Step-by-step technical explanations tailored to your level.',
      icon: BookOpen,
    },
    CODING_ASSISTANT: {
      title: 'Studio Code Assistant',
      desc: 'Analyzes Python, C, C++, and JS code, explains errors, and proposes diffs.',
      icon: Code2,
    },
    PROJECT_ASSISTANT: {
      title: 'Project Assistant',
      desc: 'Deconstructs project goals into actionable Kanban tasks.',
      icon: ListTodo,
    },
    COMMUNITY_SEARCH: {
      title: 'Community Search',
      desc: 'Finds verified solutions, Q&A threads, and shared repos.',
      icon: Search,
    },
  };

  const hasActiveStudioError =
    (languageMode !== 'WEB' &&
      lastExecutionResult &&
      (lastExecutionResult.status !== 'Accepted' || Boolean(lastExecutionResult.stderr))) ||
    (languageMode === 'WEB' && consoleLogs.some((l) => l.type === 'error'));

  const samplePrompts: Record<HubAgentMode, string[]> = {
    TUTOR: [
      'Show me around StackOverHub and what I can do here',
      'I want to write SQL queries and check my certificates',
      'Explain how stdin and stdout streams work in C, C++, and Python',
      'What is the difference between compilation errors and runtime errors?',
    ],
    CODING_ASSISTANT: [
      hasActiveStudioError
        ? `Explain Error in ${activeFileName} and propose a working fix`
        : `Debug ${activeFileName} and add defensive input validation`,
      `Explain how ${activeFileName} processes inputs step-by-step`,
      `Refactor ${activeFileName} for cleaner structure and edge-case safety`,
    ],
    PROJECT_ASSISTANT: [
      'Break down building a Multi-Language Online Judge into Kanban tasks',
      'Generate tasks for implementing digital certificate verification with SHA-256',
      'Draft engineering sprint tasks for a Monaco Editor playground',
    ],
    COMMUNITY_SEARCH: [
      'Show discussions regarding iframe sandbox security',
      'Find projects implementing verifiable skill credentials',
      'Search questions about Express TypeScript middleware',
    ],
  };

  const handleApplyCode = (key: string, code: string) => {
    applyCodeToActiveFile(code);
    setAppliedKey(key);
    window.setTimeout(() => setAppliedKey((cur) => (cur === key ? null : cur)), 2400);
  };

  const renderApplyButton = (key: string, code: string) => {
    const applied = appliedKey === key;
    return (
      <button
        type="button"
        onClick={() => handleApplyCode(key, code)}
        className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 border transition-colors flex-shrink-0 ${
          applied
            ? 'bg-accent-success-soft text-accent-success border-accent-success/50'
            : 'bg-ink text-canvas hover:bg-ink-dark border-ink'
        }`}
        title={`Write this code into ${activeFileName}`}
      >
        <Check className="w-3 h-3" />
        <span>{applied ? `Applied to ${activeFileName}` : 'Apply to Editor'}</span>
      </button>
    );
  };

  const renderInlineMarkdown = (text: string, keyPrefix: string): React.ReactNode[] => {
    const tokens: React.ReactNode[] = [];
    const inlineRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
    let last = 0;
    let idx = 0;
    let m: RegExpExecArray | null;

    while ((m = inlineRegex.exec(text)) !== null) {
      if (m.index > last) {
        tokens.push(text.slice(last, m.index));
      }
      const part = m[0];
      if (part.startsWith('**') && part.endsWith('**')) {
        tokens.push(
          <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        );
      } else if (part.startsWith('`') && part.endsWith('`')) {
        tokens.push(
          <code
            key={`${keyPrefix}-c-${idx}`}
            className="px-1 py-0.2 rounded bg-canvas border border-muted-ui/70 font-mono text-[10.5px] text-ink"
          >
            {part.slice(1, -1)}
          </code>
        );
      } else if (part.startsWith('*') && part.endsWith('*')) {
        tokens.push(
          <em key={`${keyPrefix}-i-${idx}`} className="italic">
            {part.slice(1, -1)}
          </em>
        );
      }
      last = m.index + part.length;
      idx++;
    }

    if (last < text.length) tokens.push(text.slice(last));
    return tokens;
  };

  const renderMarkdownBlock = (raw: string, keyPrefix: string): React.ReactNode => {
    const lines = raw.split(/\r?\n/);
    const out: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        out.push(
          <div
            key={`${keyPrefix}-h-${i}`}
            className={`font-bold text-ink tracking-tight ${
              level <= 2 ? 'text-sm mt-2 mb-1' : 'text-xs mt-2 mb-0.5'
            }`}
          >
            {renderInlineMarkdown(text, `${keyPrefix}-h-${i}`)}
          </div>
        );
        i++;
        continue;
      }

      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        out.push(
          <ul key={`${keyPrefix}-ul-${i}`} className="list-disc pl-4 my-1 space-y-0.5">
            {items.map((item, j) => (
              <li key={j}>{renderInlineMarkdown(item, `${keyPrefix}-ul-${i}-${j}`)}</li>
            ))}
          </ul>
        );
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        out.push(
          <ol key={`${keyPrefix}-ol-${i}`} className="list-decimal pl-4 my-1 space-y-0.5">
            {items.map((item, j) => (
              <li key={j}>{renderInlineMarkdown(item, `${keyPrefix}-ol-${i}-${j}`)}</li>
            ))}
          </ol>
        );
        continue;
      }

      out.push(
        <p key={`${keyPrefix}-p-${i}`} className="my-1 leading-relaxed break-words">
          {renderInlineMarkdown(line, `${keyPrefix}-p-${i}`)}
        </p>
      );
      i++;
    }

    return <div key={keyPrefix}>{out}</div>;
  };

  const renderMessageBody = (msg: AgentChatMessage) => {
    if (msg.role !== 'assistant') {
      return <div className="whitespace-pre-wrap break-words">{msg.content}</div>;
    }

    if (!msg.content && isLoading) {
      return (
        <div className="flex items-center gap-2 text-ink-muted text-[11px] font-mono">
          <Sparkles className="w-3.5 h-3.5 animate-spin text-accent-warning" />
          <span>{msg.reasoningContent ? 'Thinking...' : `Connecting to ${nvidiaConfigured ? 'NVIDIA NIM' : 'HubAgent'}...`}</span>
        </div>
      );
    }

    // Hide raw ```actions JSON blocks while streaming or after completion
    const visibleContent = msg.content.replace(/```actions[\s\S]*?(```|$)/gi, '').trim();

    const nodes: React.ReactNode[] = [];
    const regex = /```([\w+#-]*)[ \t]*\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let blockIdx = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(visibleContent)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(renderMarkdownBlock(visibleContent.slice(lastIndex, match.index), `${msg.id}-t-${blockIdx}`));
      }

      const lang = (match[1] || 'text').toLowerCase();
      const code = match[2].replace(/\n$/, '');
      const key = `${msg.id}-code-${blockIdx}`;
      const isPlainOutput = lang === 'text' || lang === 'plaintext' || lang === 'console' || lang === 'json';

      nodes.push(
        <div key={key} className="my-2 rounded-badge border border-muted-ui overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-2 py-1 bg-canvas border-subtle-b">
            <span className="text-[10px] font-mono uppercase text-ink-muted">{lang}</span>
            {!isPlainOutput && renderApplyButton(key, code)}
          </div>
          <pre className="p-2 bg-[#23283B] text-[#F0F0DB] text-[10px] font-mono overflow-x-auto max-h-48 whitespace-pre">
            <code>{code}</code>
          </pre>
        </div>
      );

      lastIndex = match.index + match[0].length;
      blockIdx++;
    }

    if (lastIndex < visibleContent.length) {
      nodes.push(renderMarkdownBlock(visibleContent.slice(lastIndex), `${msg.id}-tail`));
    }

    return <>{nodes}</>;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-ink/50 backdrop-blur-xs z-40 lg:hidden"
      />
      <div className="fixed inset-y-0 right-0 w-[480px] max-w-full bg-surface border-subtle-l shadow-modal z-50 flex flex-col justify-between animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-3 border-subtle-b bg-surface flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-card bg-ink text-canvas flex items-center justify-center font-bold flex-shrink-0">
              <Bot className="w-4 h-4 text-accent-warning" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                <span>HubAgent</span>
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.2 bg-canvas border border-muted-ui rounded font-semibold ${
                    nvidiaConfigured ? 'text-accent-success' : 'text-accent-warning'
                  }`}
                  title={
                    nvidiaConfigured
                      ? `Live NVIDIA NIM (${selectedModel})`
                      : 'Add NVIDIA_API_KEY in server/.env to enable live Nemotron 3 Ultra'
                  }
                >
                  {nvidiaConfigured ? 'NVIDIA NIM' : 'Local Fallback'}
                </span>
              </div>
              <div className="text-[10px] text-ink-muted truncate font-mono">
                {selectedModel.split('/').pop()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={startNewChat}
              className="p-1.5 rounded-badge hover:bg-canvas text-ink transition-colors border border-transparent hover:border-muted-ui"
              title="New Conversation"
            >
              <Plus className="w-4 h-4" />
            </button>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setShowHistory((h) => !h)}
                className={`p-1.5 rounded-badge transition-colors border ${
                  showHistory
                    ? 'bg-ink text-canvas border-ink'
                    : 'hover:bg-canvas text-ink border-transparent hover:border-muted-ui'
                }`}
                title="Saved Chat History"
              >
                <History className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-badge hover:bg-canvas text-ink transition-colors border border-transparent hover:border-muted-ui"
              title="Close HubAgent"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Selector & Thinking Controls */}
        <div className="px-3 py-1.5 border-subtle-b bg-surface-subtle flex items-center justify-between gap-2 text-[10px] font-mono">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="flex-1 min-w-0 bg-canvas border border-muted-ui rounded px-2 py-1 text-ink focus:outline-none focus:border-ink truncate"
            title="Select NVIDIA NIM model"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id} className="bg-surface text-ink">
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setEnableThinking((t) => !t)}
            className={`px-2 py-1 rounded border flex items-center gap-1 flex-shrink-0 font-semibold transition-colors ${
              enableThinking
                ? 'bg-ink text-canvas border-ink'
                : 'bg-canvas text-ink-muted border-muted-ui hover:text-ink'
            }`}
            title="Toggle enable_thinking reasoning trace"
          >
            <Brain className="w-3 h-3" />
            <span>Thinking</span>
          </button>
        </div>

        {/* Mode Selector Tabs (4 Modes) */}
        <div className="p-2 border-subtle-b bg-surface-subtle grid grid-cols-4 gap-1">
          {(Object.keys(modeDescriptions) as HubAgentMode[]).map((m) => {
            const conf = modeDescriptions[m];
            const Icon = conf.icon;
            const isSelected = mode === m;
            return (
              <button
                type="button"
                key={m}
                onClick={() => {
                  setMode(m);
                  setShowHistory(false);
                }}
                className={`p-1.5 rounded-badge text-[11px] font-semibold transition-all flex flex-col items-center gap-1 border ${
                  isSelected
                    ? 'bg-ink text-canvas border-ink shadow-subtle'
                    : 'bg-canvas hover:bg-surface text-ink border-muted-ui/70'
                }`}
                title={conf.desc}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-accent-warning' : 'text-ink-muted'}`} />
                <span className="truncate w-full text-center leading-none">
                  {m === 'CODING_ASSISTANT'
                    ? 'Coding'
                    : m === 'PROJECT_ASSISTANT'
                    ? 'Projects'
                    : m === 'COMMUNITY_SEARCH'
                    ? 'Search'
                    : 'Tutor'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subheader */}
        <div className="px-3 py-1.5 bg-canvas border-subtle-b flex flex-wrap items-center justify-between gap-1.5 text-xs font-mono text-ink-muted">
          <span>
            Mode: <strong className="text-ink">{modeDescriptions[mode].title}</strong>
          </span>
          {mode === 'CODING_ASSISTANT' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] bg-surface px-1.5 py-0.5 rounded border border-muted-ui text-ink flex items-center gap-1">
                <FileCode className="w-3 h-3 text-accent-success" />
                {activeFileName} ({languageMode})
              </span>
              {hasActiveStudioError && (
                <span className="text-[10px] bg-accent-danger-soft px-1.5 py-0.5 rounded border border-accent-danger/40 text-accent-danger flex items-center gap-0.5 font-semibold">
                  <AlertTriangle className="w-3 h-3" />
                  stderr
                </span>
              )}
            </div>
          )}
        </div>

        {/* History Drawer View OR Message Stream */}
        {showHistory ? (
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-canvas/40">
            <div className="flex items-center justify-between pb-2 border-subtle-b text-xs font-mono">
              <span className="font-bold text-ink">Saved Sessions ({sessions.length})</span>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="text-ink-muted hover:text-ink underline text-[11px]"
              >
                Back to chat
              </button>
            </div>
            {sessions.length === 0 ? (
              <p className="text-xs font-mono text-ink-muted text-center py-8">
                No saved conversations yet. Send a message to save one automatically.
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => loadSession(s)}
                  className={`p-3 rounded-card border cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                    sessionId === s.id
                      ? 'bg-surface border-ink'
                      : 'bg-surface/70 border-muted-ui hover:border-ink'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink truncate">{s.title}</div>
                    <div className="text-[10px] font-mono text-ink-muted mt-0.5">
                      {s.mode} • {s.messages?.length || 0} messages • {new Date(s.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(e, s.id)}
                    className="p-1 text-ink-muted hover:text-accent-danger rounded"
                    title="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 bg-canvas/40">
            {messages.map((msg) => {
              const isReasoningOpen = expandedReasoning[msg.id] ?? false;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] font-mono text-ink-muted">
                    <span className="font-semibold text-ink/80">{msg.role === 'user' ? 'You' : 'HubAgent'}</span>
                    {msg.provider === 'nvidia-nim' && (
                      <span className="text-accent-success font-semibold">• NIM</span>
                    )}
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                    {msg.role === 'assistant' && msg.content && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="ml-1 inline-flex items-center gap-0.5 hover:text-ink transition-colors"
                        title="Copy message"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-accent-success" />
                            <span className="text-accent-success">Copied</span>
                          </>
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>

                  <div
                    className={`rounded-card p-3.5 text-xs max-w-[94%] border leading-relaxed shadow-subtle ${
                      msg.role === 'user'
                        ? 'bg-ink text-canvas border-ink max-h-60 overflow-y-auto'
                        : 'bg-surface text-ink border-muted-ui'
                    }`}
                  >
                    {/* Collapsible Thinking / Reasoning Trace */}
                    {msg.reasoningContent && (
                      <div className="mb-2.5 rounded-badge border border-muted-ui bg-canvas/70 overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedReasoning((prev) => ({
                              ...prev,
                              [msg.id]: !isReasoningOpen,
                            }))
                          }
                          className="w-full px-2.5 py-1 flex items-center justify-between text-[10px] font-mono text-ink-muted hover:text-ink"
                        >
                          <span className="flex items-center gap-1 font-semibold">
                            <Brain className="w-3 h-3 text-accent-warning" />
                            Reasoning trace ({msg.reasoningContent.length} chars)
                          </span>
                          {isReasoningOpen ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                        </button>
                        {isReasoningOpen && (
                          <pre className="px-2.5 py-2 border-subtle-t text-[10px] font-mono text-ink-muted whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                            {msg.reasoningContent}
                          </pre>
                        )}
                      </div>
                    )}

                    {renderMessageBody(msg)}

                    {/* One-Click Navigation & Action Redirects */}
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3 pt-2.5 border-subtle-t space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted font-bold">
                          Quick Actions
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {msg.actions.map((action, idx) => {
                            const IconComp =
                              action.target === 'studio'
                                ? Code2
                                : action.target === 'learning'
                                ? BookOpen
                                : action.target === 'projects'
                                ? FolderKanban
                                : action.target === 'certificates'
                                ? Award
                                : action.target === 'community'
                                ? Search
                                : action.target === 'dashboard'
                                ? LayoutDashboard
                                : action.target === 'instructor' || action.target === 'moderator' || action.target === 'admin'
                                ? Shield
                                : action.target === 'profile'
                                ? User
                                : action.target === 'login'
                                ? LogIn
                                : Home;

                            return (
                              <button
                                type="button"
                                key={`${msg.id}-act-${idx}`}
                                onClick={() => {
                                  if (onExecuteAction) {
                                    onExecuteAction(action);
                                  } else if (onNavigate) {
                                    onNavigate(action.target);
                                  }
                                }}
                                className="w-full text-left px-2.5 py-2 rounded-badge bg-canvas hover:bg-ink hover:text-canvas border border-muted-ui hover:border-ink transition-colors flex items-center justify-between gap-2 group"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <IconComp className="w-3.5 h-3.5 text-accent-warning group-hover:text-accent-warning flex-shrink-0" />
                                  <span className="min-w-0">
                                    <span className="block text-[11px] font-semibold truncate">
                                      {action.label}
                                    </span>
                                    {action.description && (
                                      <span className="block text-[10px] text-ink-muted group-hover:text-canvas/80 truncate">
                                        {action.description}
                                      </span>
                                    )}
                                  </span>
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-ink-muted group-hover:text-canvas" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Diff Proposal Box */}
                    {msg.diffProposal && (
                      <div className="mt-3 p-2.5 bg-canvas rounded-badge border border-muted-ui font-mono text-[11px] text-ink">
                        <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-subtle-b">
                          <span className="font-bold flex items-center gap-1 text-ink">
                            <FileCode className="w-3.5 h-3.5 text-accent-warning" />
                            Proposed Fix for {msg.diffProposal.file}
                          </span>
                          {renderApplyButton(`${msg.id}-diff`, msg.diffProposal.suggestedSnippet)}
                        </div>

                        <p className="text-ink-muted text-[10px] mb-2">{msg.diffProposal.explanation}</p>

                        <div className="bg-[#23283B] text-[#F0F0DB] p-2 rounded text-[10px] overflow-x-auto max-h-40 border border-muted-ui whitespace-pre">
                          <code>{msg.diffProposal.suggestedSnippet}</code>
                        </div>
                      </div>
                    )}

                    {/* Project Task Breakdown Proposal */}
                    {msg.taskProposal && (
                      <div className="mt-3 p-2.5 bg-canvas rounded-badge border border-muted-ui text-xs">
                        <div className="flex items-center justify-between pb-1.5 mb-2 border-subtle-b">
                          <span className="font-bold text-ink flex items-center gap-1">
                            <ListTodo className="w-3.5 h-3.5 text-accent-warning" />
                            Proposed Kanban Tasks ({msg.taskProposal.length})
                          </span>
                        </div>

                        <div className="space-y-1.5 mb-3">
                          {msg.taskProposal.map((t, idx) => (
                            <div
                              key={idx}
                              className="p-2 bg-surface rounded border border-muted-ui/60 flex items-start justify-between gap-2"
                            >
                              <div>
                                <p className="font-semibold text-ink text-[11px]">{t.title}</p>
                                <p className="text-[10px] text-ink-muted">{t.description}</p>
                              </div>
                              <span className="text-[9px] font-mono px-1 rounded bg-canvas border border-muted-ui text-accent-warning font-bold">
                                {t.priority}
                              </span>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPendingTaskConfirmation({ isOpen: true, tasks: msg.taskProposal! })
                          }
                          className="w-full py-1.5 bg-ink hover:bg-ink-dark text-canvas rounded text-xs font-semibold flex items-center justify-center gap-1.5 border border-ink"
                        >
                          <Check className="w-3.5 h-3.5 text-accent-success" />
                          Review & Confirm Addition to Project
                        </button>
                      </div>
                    )}

                    {/* Community Search Results */}
                    {msg.searchResults && msg.searchResults.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {msg.searchResults.map((res) => (
                          <div
                            key={res.id}
                            className="p-2.5 bg-canvas rounded-badge border border-muted-ui hover:border-ink transition-colors cursor-pointer text-xs"
                            onClick={() => {
                              if (onNavigate) {
                                if (res.type === 'project') onNavigate('projects');
                                else onNavigate('community');
                              }
                            }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-mono uppercase text-ink-muted">
                                {res.category}
                              </span>
                              <span className="flex items-center gap-1 text-[10px] font-mono text-accent-success font-semibold">
                                <ThumbsUp className="w-3 h-3" />
                                {res.upvotes}
                              </span>
                            </div>
                            <h4 className="font-semibold text-ink text-xs hover:underline flex items-center gap-1">
                              {res.title}
                              <ExternalLink className="w-3 h-3 text-ink-muted" />
                            </h4>
                            <p className="text-[11px] text-ink-muted mt-1">{res.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={streamEndRef} />
          </div>
        )}

        {/* Suggested Quick Prompts */}
        <div className="px-3 py-2 bg-surface-subtle border-subtle-t overflow-x-auto whitespace-nowrap space-x-1.5 flex items-center">
          <span className="text-[10px] font-mono uppercase text-ink-muted flex-shrink-0 font-bold">
            Quick:
          </span>
          {samplePrompts[mode].map((prompt, i) => (
            <button
              type="button"
              key={i}
              onClick={() => dispatchPrompt(prompt, mode)}
              className="text-[11px] bg-canvas hover:bg-surface border border-muted-ui px-2 py-0.5 rounded-badge text-ink flex-shrink-0 transition-colors"
            >
              {prompt.length > 38 ? prompt.slice(0, 38) + '...' : prompt}
            </button>
          ))}
        </div>

        {/* Input Form (Multi-line textarea with Enter to send, Shift+Enter newline & Stop button) */}
        <div className="p-3 bg-surface border-subtle-t">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inputPrompt.trim() || isLoading) return;
              const current = inputPrompt;
              setInputPrompt('');
              setShowHistory(false);
              dispatchPrompt(current, mode);
            }}
            className="flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (!inputPrompt.trim() || isLoading) return;
                  const current = inputPrompt;
                  setInputPrompt('');
                  setShowHistory(false);
                  dispatchPrompt(current, mode);
                }
              }}
              placeholder={`Ask HubAgent (${modeDescriptions[mode].title})...  [Enter to send]`}
              className="flex-1 bg-canvas border border-muted-ui rounded-badge px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-ink transition-colors font-sans resize-none leading-relaxed max-h-28"
            />
            {isLoading ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="p-2.5 rounded-badge bg-accent-danger text-[#F0F0DB] hover:opacity-90 transition-opacity flex items-center justify-center border border-accent-danger flex-shrink-0"
                title="Stop generating"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputPrompt.trim()}
                className="p-2.5 rounded-badge bg-ink text-canvas hover:bg-ink-dark disabled:opacity-50 transition-colors flex items-center justify-center border border-ink flex-shrink-0"
                title="Send Message (Enter)"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Explicit User Confirmation Modal for Project Tasks */}
      <ConfirmationModal
        isOpen={pendingTaskConfirmation.isOpen}
        title="Confirm Adding Tasks Proposed by HubAgent"
        description="HubAgent proposed adding the following tasks to the active project Kanban board. Please review and approve before the board is mutated."
        confirmLabel="Apply Tasks to Board"
        cancelLabel="Discard"
        onConfirm={async () => {
          try {
            const projects = await api.getProjects();
            if (projects.length > 0) {
              await api.applyAITasks(projects[0].id, pendingTaskConfirmation.tasks);
              addConsoleLog(
                'info',
                `[HubAgent] Successfully appended ${pendingTaskConfirmation.tasks.length} tasks to project board.`
              );
            }
          } catch (err) {
            console.error('Failed to append tasks:', err);
          }
          setPendingTaskConfirmation({ isOpen: false, tasks: [] });
        }}
        onCancel={() => setPendingTaskConfirmation({ isOpen: false, tasks: [] })}
        details={
          <ul className="space-y-1.5">
            {pendingTaskConfirmation.tasks.map((t, idx) => (
              <li key={idx} className="flex items-center justify-between p-1 bg-surface rounded">
                <span className="font-medium text-ink">{t.title}</span>
                <span className="text-[10px] font-mono text-accent-warning font-bold">
                  {t.priority}
                </span>
              </li>
            ))}
          </ul>
        }
      />
    </>
  );
};
