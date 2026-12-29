import React, { useState, useRef } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import { useStudio } from '../../context/StudioContext';
import { api } from '../../services/api';
import { StudioLanguageMode } from '../../types';
import { COMPILER_IDS, COMPILER_META } from '../../services/codeRunner';
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  Trash2,
  Terminal,
  FileCode,
  Sparkles,
  Check,
  X,
  Info,
  AlertTriangle,
  AlertOctagon,
  Eye,
  FolderTree,
  Loader2,
  Clock,
  CheckCircle2,
  Code2,
  Bug,
  Keyboard,
  Cloud,
  Cpu,
  Plus,
  Library,
  Download,
  Send,
  Award,
} from 'lucide-react';

interface StudioWorkspaceProps {
  onOpenAgent?: () => void;
  onNavigate?: (view: string) => void;
}

type MobileStudioTab = 'files' | 'editor' | 'input-preview' | 'console';

const LANGUAGE_MODE_OPTIONS: {
  value: StudioLanguageMode;
  label: string;
  shortLabel: string;
  runtimeTag: string;
}[] = [
  {
    value: 'WEB',
    label: 'Web Bundle (HTML + CSS + JS)',
    shortLabel: 'Web (HTML/CSS/JS)',
    runtimeTag: 'sandbox="allow-scripts"',
  },
  {
    value: 'PYTHON',
    label: 'Python 3.14 (main.py)',
    shortLabel: 'Python 3.14',
    runtimeTag: COMPILER_IDS.PYTHON,
  },
  {
    value: 'C',
    label: 'C — gcc 15 (main.c)',
    shortLabel: 'C (gcc 15)',
    runtimeTag: COMPILER_IDS.C,
  },
  {
    value: 'CPP',
    label: 'C++ — g++ 15 (main.cpp)',
    shortLabel: 'C++ (g++ 15)',
    runtimeTag: COMPILER_IDS.CPP,
  },
  {
    value: 'JAVA',
    label: 'Java 25 OpenJDK (Main.java)',
    shortLabel: 'Java 25',
    runtimeTag: COMPILER_IDS.JAVA,
  },
  {
    value: 'CSHARP',
    label: 'C# .NET 10 (Program.cs)',
    shortLabel: 'C# (.NET 10)',
    runtimeTag: COMPILER_IDS.CSHARP,
  },
  {
    value: 'PHP',
    label: 'PHP 8.5 (main.php)',
    shortLabel: 'PHP 8.5',
    runtimeTag: COMPILER_IDS.PHP,
  },
  {
    value: 'NODEJS',
    label: 'JavaScript — Node.js 24 (main.js)',
    shortLabel: 'Node.js 24',
    runtimeTag: COMPILER_IDS.NODEJS,
  },
  {
    value: 'SQL',
    label: 'SQL — SQLite 3 (query.sql)',
    shortLabel: 'SQL (SQLite 3)',
    runtimeTag: COMPILER_IDS.SQL,
  },
  {
    value: 'POWERSHELL',
    label: 'PowerShell 7.6 pwsh (script.ps1)',
    shortLabel: 'PowerShell 7.6',
    runtimeTag: COMPILER_IDS.POWERSHELL,
  },
];

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({ onOpenAgent, onNavigate }) => {
  const {
    languageMode,
    setLanguageMode,
    files,
    activeFileName,
    activeFile,
    openTabs,
    consoleLogs,
    stdin,
    setStdin,
    resetStdin,
    isRunning,
    previewRefreshKey,
    lastExecutionResult,
    activeRuntimeEnvironment,
    activeCompilerSlug,
    runStudioCode,
    pendingDiff,
    requestAgentAssist,
    createFile,
    deleteFile,
    presets,
    activePresetId,
    loadPreset,
    setActiveFileName,
    updateFileContent,
    closeTab,
    openTab,
    clearConsole,
    generateSandboxedSrcDoc,
    resetToTemplate,
    applyDiff,
    rejectDiff,
    activeChallenge,
    challengeCheckState,
    challengeCheckMessage,
    clearActiveChallenge,
    runAndCheckChallenge,
  } = useStudio();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileStudioTab>('editor');
  const [isSubmittingChallenge, setIsSubmittingChallenge] = useState(false);
  const [challengeSubmitResult, setChallengeSubmitResult] = useState<{
    message: string;
    certificateNumber?: string;
  } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleSubmitVerifiedChallenge = async () => {
    if (!activeChallenge || challengeCheckState !== 'passed' || isSubmittingChallenge) return;
    setIsSubmittingChallenge(true);
    setChallengeSubmitResult(null);
    try {
      const res = await api.submitExercise(activeChallenge.id, activeFile.content);
      setChallengeSubmitResult({
        message:
          res.status === 'PASSED'
            ? 'Challenge passed & saved! Your submission is verified.'
            : 'Submitted! Queued for instructor rubric review.',
        certificateNumber: res.issuedCertificate?.certificateNumber,
      });
    } catch (err: any) {
      setChallengeSubmitResult({
        message: err?.message || 'Submission failed. Make sure you are signed in.',
      });
    } finally {
      setIsSubmittingChallenge(false);
    }
  };

  // Inline "+ New File" state
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileError, setNewFileError] = useState('');

  const NEW_FILE_PLACEHOLDER: Record<StudioLanguageMode, string> = {
    WEB: 'utils.js',
    PYTHON: 'helper.py',
    C: 'sort.c',
    CPP: 'graph.cpp',
    JAVA: 'Helper.java',
    CSHARP: 'Helper.cs',
    PHP: 'utils.php',
    NODEJS: 'utils.js',
    SQL: 'queries.sql',
    POWERSHELL: 'helper.ps1',
  };

  const submitNewFile = (e?: React.FormEvent) => {
    e?.preventDefault();
    const result = createFile(newFileName);
    if (!result.ok) {
      setNewFileError(result.error || 'Could not create file.');
      return;
    }
    setIsCreatingFile(false);
    setNewFileName('');
    setNewFileError('');
    setMobileTab('editor');
  };

  const cancelNewFile = () => {
    setIsCreatingFile(false);
    setNewFileName('');
    setNewFileError('');
  };

  const isWebMode = languageMode === 'WEB';
  const currentSupportsStdin = isWebMode ? false : COMPILER_META[languageMode].supportsStdin;
  const currentModeConfig =
    LANGUAGE_MODE_OPTIONS.find((opt) => opt.value === languageMode) || LANGUAGE_MODE_OPTIONS[0];

  const hasCompilerError =
    !isWebMode &&
    lastExecutionResult &&
    (lastExecutionResult.status !== 'Accepted' || Boolean(lastExecutionResult.stderr));

  const hasWebConsoleError =
    isWebMode && consoleLogs.some((l) => l.type === 'error');

  // Configure custom Monaco themes strictly using our 4-color palette
  const handleEditorWillMount = (monaco: Monaco) => {
    monaco.editor.defineTheme('craftsman-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', background: '30364F', foreground: 'F0F0DB' },
        { token: 'comment', foreground: 'ACBAC4', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'B87D3B', fontStyle: 'bold' },
        { token: 'string', foreground: '3B6E52' },
        { token: 'number', foreground: 'E1D9BC' },
        { token: 'type', foreground: 'ACBAC4' },
        { token: 'tag', foreground: 'B87D3B' },
        { token: 'attribute.name', foreground: 'E1D9BC' },
        { token: 'delimiter', foreground: 'ACBAC4' },
      ],
      colors: {
        'editor.background': '#30364F',
        'editor.foreground': '#F0F0DB',
        'editorCursor.foreground': '#F0F0DB',
        'editor.lineHighlightBackground': '#23283B',
        'editorLineNumber.foreground': '#ACBAC4',
        'editorLineNumber.activeForeground': '#F0F0DB',
        'editorIndentGuide.background': '#3C435E',
        'editorIndentGuide.activeBackground': '#ACBAC4',
        'editor.selectionBackground': '#434C6E',
      },
    });

    monaco.editor.defineTheme('craftsman-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: '', background: 'F0F0DB', foreground: '30364F' },
        { token: 'comment', foreground: '93A3AE', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'B87D3B', fontStyle: 'bold' },
        { token: 'string', foreground: '3B6E52' },
        { token: 'number', foreground: '30364F' },
        { token: 'type', foreground: '30364F' },
        { token: 'tag', foreground: 'B87D3B' },
      ],
      colors: {
        'editor.background': '#F0F0DB',
        'editor.foreground': '#30364F',
        'editorCursor.foreground': '#30364F',
        'editor.lineHighlightBackground': '#E1D9BC',
        'editorLineNumber.foreground': '#ACBAC4',
        'editorLineNumber.activeForeground': '#30364F',
        'editor.selectionBackground': '#D8CFB0',
      },
    });
  };

  const handleRunClick = async () => {
    if (!isWebMode && window.innerWidth < 1024) {
      setMobileTab('console');
    } else if (isWebMode && window.innerWidth < 1024) {
      setMobileTab('input-preview');
    }
    await runStudioCode();
  };

  const buildStudioContextSnapshot = () => {
    const currentStdout = !isWebMode
      ? lastExecutionResult?.stdout || ''
      : consoleLogs
          .filter((l) => l.type !== 'error')
          .slice(-5)
          .map((l) => l.text)
          .join('\n');

    const currentStderr = !isWebMode
      ? lastExecutionResult?.stderr || ''
      : consoleLogs
          .filter((l) => l.type === 'error')
          .slice(-5)
          .map((l) => l.text)
          .join('\n');

    return {
      languageLabel: currentModeConfig.shortLabel,
      activeFile: activeFileName,
      languageMode,
      codeContent: activeFile.content,
      stdin: isWebMode ? '' : stdin,
      stdout: currentStdout,
      stderr: currentStderr,
      status: !isWebMode
        ? lastExecutionResult?.status || 'Not run yet'
        : hasWebConsoleError
        ? 'Runtime Error'
        : 'Ready',
    };
  };

  const buildDetailedAgentPrompt = (
    intentHeading: string,
    snap: ReturnType<typeof buildStudioContextSnapshot>
  ): string => {
    const parts: string[] = [
      `${intentHeading} (${snap.languageLabel} — ${snap.activeFile})`,
    ];
    if (snap.stderr.trim()) {
      parts.push(`\nCompiler / Runtime stderr:\n\`\`\`text\n${snap.stderr.trim().slice(0, 400)}\n\`\`\``);
    } else if (snap.stdout.trim()) {
      parts.push(`\nCurrent stdout:\n\`\`\`text\n${snap.stdout.trim().slice(0, 260)}\n\`\`\``);
    }
    if (!isWebMode) {
      parts.push(`\nstdin:\n\`\`\`text\n${snap.stdin.trim() || '(empty stdin)'}\n\`\`\``);
    }
    parts.push(`\nSource Code (${snap.activeFile}):\n\`\`\`${activeFile.language}\n${snap.codeContent.slice(0, 1200)}\n\`\`\``);
    return parts.join('\n');
  };

  const handleExplainError = () => {
    const snap = buildStudioContextSnapshot();
    const prompt = buildDetailedAgentPrompt(
      'Explain this error and show how to fix it',
      snap
    );
    requestAgentAssist(prompt, 'CODING_ASSISTANT', 'Explain Error', snap);
    if (onOpenAgent) onOpenAgent();
  };

  const handleAskHubAgentToFix = () => {
    const snap = buildStudioContextSnapshot();
    const prompt = buildDetailedAgentPrompt(
      'Fix the compilation/runtime issue in my code and generate a corrected diff',
      snap
    );
    requestAgentAssist(prompt, 'CODING_ASSISTANT', 'Ask HubAgent to Fix', snap);
    if (onOpenAgent) onOpenAgent();
  };

  const handleDebugCode = () => {
    const snap = buildStudioContextSnapshot();
    const prompt = buildDetailedAgentPrompt(
      snap.stderr.trim()
        ? 'Debug my failing code, explain the root cause, and propose a working patch'
        : 'Debug and review my code for edge cases, input safety, and potential bugs',
      snap
    );
    requestAgentAssist(prompt, 'CODING_ASSISTANT', 'Debug Code', snap);
    if (onOpenAgent) onOpenAgent();
  };

  const getVerdictBadgeStyle = (verdict: string) => {
    if (verdict === 'Accepted') {
      return 'bg-accent-success-soft text-accent-success border-accent-success/40';
    }
    if (verdict === 'Compilation Error') {
      return 'bg-accent-warning-soft text-accent-warning border-accent-warning/40';
    }
    return 'bg-accent-danger-soft text-accent-danger border-accent-danger/40';
  };

  const getDisplayVerdictLabel = (verdict: string) => {
    if (verdict === 'Accepted') return 'ACCEPTED';
    if (verdict === 'Compilation Error') return 'COMPILATION ERROR';
    if (verdict === 'Runtime Error') return 'RUNTIME ERROR';
    return verdict.toUpperCase();
  };

  const renderCompiledConsoleContent = () => {
    if (isRunning) {
      return (
        <div className="flex flex-col items-center justify-center h-full py-8 text-center px-4">
          <Loader2 className="w-5 h-5 animate-spin text-accent-warning mb-2" />
          <p className="text-xs font-semibold text-ink">
            Compiling & executing {activeFileName}...
          </p>
          <p className="text-[11px] text-ink-muted mt-0.5">
            Runtime: {activeCompilerSlug}
          </p>
        </div>
      );
    }

    if (!lastExecutionResult) {
      return (
        <div className="py-6 px-4 text-center space-y-2">
          <p className="text-xs text-ink font-semibold">
            Ready to compile & run <span className="underline">{activeFileName}</span>
          </p>
          <p className="text-[11px] text-ink-muted max-w-md mx-auto leading-relaxed">
            Provide test input in <strong>Standard Input (stdin)</strong> and click{' '}
            <strong>Run Code</strong> to view execution status, timing, <code>stdout</code>, and{' '}
            <code>stderr</code>.
          </p>
        </div>
      );
    }

    const isLocalFallback = lastExecutionResult.runtimeEnvironment === 'LOCAL_BROWSER';

    return (
      <div className="space-y-3 p-1">
        {/* Execution Telemetry Summary Bar */}
        <div className="p-2.5 rounded-badge bg-surface border border-muted-ui flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[10px] uppercase px-2 py-0.5 rounded border font-bold flex items-center gap-1 ${getVerdictBadgeStyle(
                lastExecutionResult.status
              )}`}
            >
              {lastExecutionResult.status === 'Accepted' ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertOctagon className="w-3 h-3" />
              )}
              {getDisplayVerdictLabel(lastExecutionResult.status)}
            </span>

            <span className="text-[10px] text-ink-muted flex items-center gap-1 bg-canvas px-2 py-0.5 rounded border border-muted-ui">
              <Clock className="w-3 h-3 text-accent-warning" />
              Time: <strong className="text-ink">{lastExecutionResult.executionTimeFormatted}</strong>
            </span>

            {/* Subtle Runtime Source Badge (OnlineCompiler Cloud vs Local Browser Runtime) */}
            <span
              className={`text-[10px] px-2 py-0.5 rounded border flex items-center gap-1 font-semibold ${
                isLocalFallback
                  ? 'bg-accent-warning-soft text-accent-warning border-accent-warning/40'
                  : 'bg-canvas text-ink border-muted-ui'
              }`}
              title={
                isLocalFallback
                  ? 'Executed locally inside your browser (offline/firewall fallback active)'
                  : 'Executed via OnlineCompiler Cloud sandbox'
              }
            >
              {isLocalFallback ? (
                <>
                  <Cpu className="w-3 h-3" />
                  <span>Local Browser Runtime</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3 h-3 text-accent-success" />
                  <span>OnlineCompiler Cloud</span>
                </>
              )}
            </span>

            {lastExecutionResult.memoryKb !== undefined && (
              <span className="text-[10px] text-ink-muted bg-canvas px-2 py-0.5 rounded border border-muted-ui">
                Mem: <strong className="text-ink">{lastExecutionResult.memoryKb} KB</strong>
              </span>
            )}

            <span className="text-[10px] text-ink-muted">
              exit: <strong className="text-ink">{lastExecutionResult.exitCode}</strong>
            </span>
          </div>

          {onOpenAgent && (
            <div className="flex items-center gap-1.5">
              {hasCompilerError && (
                <button
                  onClick={handleExplainError}
                  className="px-2 py-0.5 rounded bg-accent-danger text-[#F0F0DB] text-[10px] font-semibold flex items-center gap-1 hover:opacity-90 transition-opacity"
                  title="Open HubAgent with active source code, stdin, and error output"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Explain Error</span>
                </button>
              )}
              <button
                onClick={handleDebugCode}
                className="px-2 py-0.5 rounded bg-canvas hover:bg-surface-hover border border-muted-ui text-ink text-[10px] font-semibold flex items-center gap-1 transition-colors"
                title="Open HubAgent to debug active code"
              >
                <Bug className="w-3 h-3 text-accent-warning" />
                <span>Debug Code</span>
              </button>
            </div>
          )}
        </div>

        {/* Standard Output (stdout) */}
        <div>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-ink-muted font-bold mb-1 px-0.5">
            <span>Standard Output (stdout)</span>
            <span>{lastExecutionResult.compiler}</span>
          </div>
          <pre className="p-2.5 rounded-badge bg-surface/60 border border-muted-ui text-xs text-ink whitespace-pre-wrap break-words leading-relaxed min-h-[56px]">
            {lastExecutionResult.stdout ? (
              lastExecutionResult.stdout
            ) : (
              <span className="text-ink-muted italic">(No stdout emitted)</span>
            )}
          </pre>
        </div>

        {/* Standard Error / Compiler Diagnostics (stderr) */}
        {lastExecutionResult.stderr && (
          <div>
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-accent-danger font-bold mb-1 px-0.5">
              <span className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Compiler / Runtime Diagnostics (stderr)
              </span>
              {onOpenAgent && (
                <button
                  type="button"
                  onClick={handleAskHubAgentToFix}
                  className="underline hover:opacity-80 normal-case font-semibold cursor-pointer"
                >
                  Ask HubAgent to fix →
                </button>
              )}
            </div>
            <pre className="p-2.5 rounded-badge bg-accent-danger-soft border border-accent-danger/40 text-xs text-accent-danger whitespace-pre-wrap break-words leading-relaxed">
              {lastExecutionResult.stderr}
            </pre>
          </div>
        )}
      </div>
    );
  };

  const renderWebConsoleLogs = () => {
    if (consoleLogs.length === 0) {
      return (
        <div className="text-ink-muted text-center py-6 italic">
          No console logs emitted. Click &apos;Run Preview&apos; or interact with the preview above.
        </div>
      );
    }

    return (
      <div className="space-y-1">
        {hasWebConsoleError && onOpenAgent && (
          <div className="p-2 mb-1.5 rounded bg-accent-danger-soft border border-accent-danger/40 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-accent-danger font-semibold flex items-center gap-1">
              <AlertOctagon className="w-3.5 h-3.5" />
              Runtime error captured in sandbox
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExplainError}
                className="px-2 py-0.5 rounded bg-accent-danger text-[#F0F0DB] text-[10px] font-semibold flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Explain Error
              </button>
              <button
                type="button"
                onClick={handleAskHubAgentToFix}
                className="underline text-accent-danger text-[10px] font-semibold"
              >
                Ask HubAgent to fix →
              </button>
            </div>
          </div>
        )}

        {consoleLogs.map((log) => {
          let badgeColor = 'text-ink-muted bg-surface border-muted-ui';
          let Icon = Info;
          if (log.type === 'error') {
            badgeColor = 'text-accent-danger bg-accent-danger-soft border-accent-danger/40';
            Icon = AlertOctagon;
          } else if (log.type === 'warn') {
            badgeColor = 'text-accent-warning bg-accent-warning-soft border-accent-warning/40';
            Icon = AlertTriangle;
          } else if (log.type === 'info') {
            badgeColor = 'text-accent-success bg-accent-success-soft border-accent-success/40';
            Icon = Info;
          }

          return (
            <div
              key={log.id}
              className="flex items-start gap-2 p-1.5 rounded hover:bg-surface/50 border border-transparent hover:border-muted-ui/50"
            >
              <span className="text-[9px] text-ink-muted/80 pt-0.5 flex-shrink-0">
                {log.timestamp}
              </span>
              <span
                className={`text-[9px] uppercase px-1 rounded border font-bold flex items-center gap-0.5 flex-shrink-0 ${badgeColor}`}
              >
                <Icon className="w-2.5 h-2.5" />
                {log.type}
              </span>
              <span
                className={`flex-1 break-words ${
                  log.type === 'error' ? 'text-accent-danger font-semibold' : 'text-ink'
                }`}
              >
                {log.text}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={`flex flex-col bg-canvas select-none transition-colors ${
        isFullscreen ? 'fixed inset-0 z-50' : 'h-[calc(100vh-3.5rem)]'
      }`}
    >
      {/* Studio Top Control Bar (Responsive down to 375px) */}
      <div className="min-h-[2.75rem] py-1.5 bg-surface border-subtle-b px-2.5 sm:px-4 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        {/* Left: Brand + Language Mode Selector + Run + Reset */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
          <div className="hidden md:flex items-center gap-1.5 font-bold text-ink">
            <Terminal className="w-4 h-4 text-accent-warning" />
            <span>Studio</span>
          </div>

          <div className="hidden md:block h-4 w-[1px] bg-muted-ui"></div>

          {/* Language Mode Selector (4 Modes) */}
          <div className="flex items-center gap-1.5 bg-canvas border border-muted-ui rounded-badge px-2 py-1">
            <Code2 className="w-3.5 h-3.5 text-accent-warning flex-shrink-0" />
            <label htmlFor="studio-lang-select" className="sr-only">
              Language Mode
            </label>
            <select
              id="studio-lang-select"
              value={languageMode}
              onChange={(e) => setLanguageMode(e.target.value as StudioLanguageMode)}
              className="bg-transparent text-ink font-semibold text-[11px] sm:text-xs focus:outline-none cursor-pointer max-w-[138px] sm:max-w-none truncate"
              title="Select Studio Language Mode"
            >
              {LANGUAGE_MODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-surface text-ink">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Code Presets Dropdown (loads code + paired stdin in one click) */}
          <div className="flex items-center gap-1.5 bg-canvas border border-muted-ui rounded-badge px-2 py-1">
            <Library className="w-3.5 h-3.5 text-accent-success flex-shrink-0" />
            <label htmlFor="studio-preset-select" className="sr-only">
              Code Presets
            </label>
            <select
              id="studio-preset-select"
              value=""
              onChange={(e) => {
                if (e.target.value) loadPreset(e.target.value);
              }}
              className="bg-transparent text-ink font-semibold text-[11px] sm:text-xs focus:outline-none cursor-pointer max-w-[120px] sm:max-w-[190px] truncate"
              title="Load a ready-to-run code preset"
            >
              <option value="" className="bg-surface text-ink">
                Code Presets
              </option>
              {presets.map((p) => (
                <option key={p.id} value={p.id} className="bg-surface text-ink">
                  {p.id === activePresetId ? '\u2713 ' : ''}
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {/* Run Button with Loading State */}
          <button
            type="button"
            onClick={handleRunClick}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-ink hover:bg-ink-dark disabled:opacity-60 text-canvas rounded-badge transition-colors font-semibold border border-ink"
            title={isWebMode ? 'Reload sandboxed HTML/CSS/JS preview' : `Compile & execute ${activeFileName}`}
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-warning" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 text-accent-success fill-accent-success" />
                <span>{isWebMode ? 'Run Preview' : 'Run Code'}</span>
              </>
            )}
          </button>

          {/* Download Active File / Export Web Bundle */}
          <button
            type="button"
            onClick={() => {
              const filename = isWebMode ? 'stackoverhub-bundle.html' : activeFile.name;
              const content = isWebMode ? generateSandboxedSrcDoc() : activeFile.content;
              const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = filename;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex items-center gap-1 px-2 py-1 bg-canvas hover:bg-surface-hover border border-muted-ui text-ink rounded-badge transition-colors text-[11px]"
            title={isWebMode ? 'Export self-contained HTML bundle' : `Download ${activeFile.name}`}
          >
            <Download className="w-3 h-3 text-ink-muted" />
            <span className="hidden md:inline">{isWebMode ? 'Export' : 'Download'}</span>
          </button>

          {/* Reset Starter Code Button */}
          <button
            type="button"
            onClick={resetToTemplate}
            disabled={isRunning}
            className="flex items-center gap-1 px-2 py-1 bg-canvas hover:bg-surface-hover border border-muted-ui text-ink rounded-badge transition-colors text-[11px]"
            title="Reset active language mode to starter code"
          >
            <RotateCcw className="w-3 h-3 text-ink-muted" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>

        {/* Right: Explain Error / Debug Code with HubAgent & Fullscreen */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {onOpenAgent && (hasCompilerError || hasWebConsoleError) && (
            <button
              type="button"
              onClick={handleExplainError}
              className="flex items-center gap-1 px-2 py-1 bg-accent-danger text-[#F0F0DB] rounded-badge transition-opacity hover:opacity-90 text-[11px] font-semibold"
              title="Explain active error in HubAgent"
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Explain Error</span>
            </button>
          )}

          {onOpenAgent && (
            <button
              type="button"
              onClick={handleDebugCode}
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 bg-canvas hover:bg-surface-hover border border-muted-ui text-ink rounded-badge transition-colors text-[11px]"
              title="Debug active file with HubAgent"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent-warning" />
              <span className="hidden sm:inline">Debug Code</span>
              <span className="sm:hidden">Debug</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-badge hover:bg-canvas text-ink border border-transparent hover:border-muted-ui transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Active Practical Challenge Verification Banner */}
      {activeChallenge && (
        <div className="bg-canvas border-subtle-b px-3 sm:px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 font-mono">
              <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-accent-warning-soft text-accent-warning border border-accent-warning/40 font-bold">
                Active Challenge
              </span>
              <span className="font-bold text-ink truncate">{activeChallenge.title}</span>
              {challengeCheckState === 'passed' && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-accent-success-soft text-accent-success border border-accent-success/40 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Checks Passed
                </span>
              )}
              {challengeCheckState === 'failed' && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-accent-danger-soft text-accent-danger border border-accent-danger/40 font-bold">
                  Check Failed
                </span>
              )}
            </div>
            <p className="text-[11px] text-ink-muted leading-snug line-clamp-2">
              {activeChallenge.instructions}
            </p>
            {challengeCheckMessage && (
              <p
                className={`text-[11px] font-mono ${
                  challengeCheckState === 'passed'
                    ? 'text-accent-success font-semibold'
                    : challengeCheckState === 'failed'
                    ? 'text-accent-danger font-semibold'
                    : 'text-ink-muted'
                }`}
              >
                {challengeCheckMessage}
              </p>
            )}
            {challengeSubmitResult && (
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px] text-accent-success font-semibold">
                <span>{challengeSubmitResult.message}</span>
                {challengeSubmitResult.certificateNumber && onNavigate && (
                  <button
                    type="button"
                    onClick={() => {
                      clearActiveChallenge();
                      onNavigate('certificates');
                    }}
                    className="px-2 py-0.5 rounded bg-accent-success text-[#F0F0DB] text-[10px] font-bold flex items-center gap-1"
                  >
                    <Award className="w-3 h-3" />
                    View Certificate ({challengeSubmitResult.certificateNumber})
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0 font-mono">
            <button
              type="button"
              disabled={isRunning}
              onClick={runAndCheckChallenge}
              className="px-2.5 py-1.5 bg-surface hover:bg-surface-hover border border-muted-ui text-ink rounded-badge text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50"
            >
              <Play className="w-3 h-3 text-accent-warning" />
              <span>Run &amp; Check</span>
            </button>
            <button
              type="button"
              disabled={challengeCheckState !== 'passed' || isSubmittingChallenge}
              onClick={handleSubmitVerifiedChallenge}
              className="px-3 py-1.5 bg-ink text-canvas hover:bg-ink-dark disabled:opacity-40 rounded-badge text-[11px] font-semibold flex items-center gap-1 border border-ink"
              title={
                challengeCheckState === 'passed'
                  ? 'Submit your verified solution'
                  : 'Run & Check your code first so the result is verified before submitting'
              }
            >
              <Send className="w-3 h-3 text-accent-success" />
              <span>{isSubmittingChallenge ? 'Submitting...' : 'Submit Solution'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setChallengeSubmitResult(null);
                clearActiveChallenge();
              }}
              className="p-1.5 text-ink-muted hover:text-ink rounded"
              title="Exit challenge mode"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile-Only Tab Bar (< 1024px, fits down to 375px cleanly) */}
      <div className="lg:hidden h-10 bg-surface-subtle border-subtle-b grid grid-cols-4 font-mono text-[11px] sm:text-xs text-center">
        <button
          type="button"
          onClick={() => setMobileTab('files')}
          className={`flex items-center justify-center gap-1 px-1 py-2 border-r border-muted-ui transition-colors ${
            mobileTab === 'files'
              ? 'bg-canvas text-ink font-bold border-b-2 border-b-ink'
              : 'text-ink-muted'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">Files</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('editor')}
          className={`flex items-center justify-center gap-1 px-1 py-2 border-r border-muted-ui transition-colors ${
            mobileTab === 'editor'
              ? 'bg-canvas text-ink font-bold border-b-2 border-b-ink'
              : 'text-ink-muted'
          }`}
        >
          <FileCode className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">Editor</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('input-preview')}
          className={`flex items-center justify-center gap-1 px-1 py-2 border-r border-muted-ui transition-colors ${
            mobileTab === 'input-preview'
              ? 'bg-canvas text-ink font-bold border-b-2 border-b-accent-success'
              : 'text-ink-muted'
          }`}
          title="Standard Input / Live Preview"
        >
          {isWebMode ? (
            <>
              <Eye className="w-3.5 h-3.5 text-accent-success flex-shrink-0" />
              <span className="truncate">Preview</span>
            </>
          ) : (
            <>
              <Keyboard className="w-3.5 h-3.5 text-accent-success flex-shrink-0" />
              <span className="truncate">Input</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('console')}
          className={`flex items-center justify-center gap-1 px-1 py-2 transition-colors ${
            mobileTab === 'console'
              ? 'bg-canvas text-ink font-bold border-b-2 border-b-accent-warning'
              : 'text-ink-muted'
          }`}
        >
          <Terminal className="w-3.5 h-3.5 text-accent-warning flex-shrink-0" />
          <span className="truncate">Console</span>
          {hasCompilerError && (
            <span className="w-1.5 h-1.5 rounded-full bg-accent-danger flex-shrink-0"></span>
          )}
        </button>
      </div>

      {/* Main Studio Workspace Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Multi-File Explorer Tree (Desktop OR mobileTab === 'files') */}
        <div
          className={`${
            mobileTab === 'files' ? 'flex flex-1 w-full' : 'hidden'
          } lg:flex lg:w-52 lg:flex-initial bg-surface-subtle border-subtle-r flex-col justify-between`}
        >
          <div>
            <div className="p-2 border-subtle-b flex items-center justify-between text-[11px] font-mono text-ink-muted uppercase tracking-wider font-semibold">
              <span>Workspace Files</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-canvas border border-muted-ui text-ink">
                  {languageMode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingFile(true);
                    setNewFileError('');
                  }}
                  className="p-1 rounded bg-canvas hover:bg-surface-hover border border-muted-ui text-ink transition-colors"
                  title="+ New File"
                  aria-label="New file"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {isCreatingFile && (
              <form onSubmit={submitNewFile} className="p-2 border-subtle-b bg-canvas space-y-1">
                <div className="flex items-center gap-1">
                  <input
                    autoFocus
                    type="text"
                    value={newFileName}
                    onChange={(e) => {
                      setNewFileName(e.target.value);
                      setNewFileError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') cancelNewFile();
                    }}
                    placeholder={NEW_FILE_PLACEHOLDER[languageMode]}
                    spellCheck={false}
                    className="flex-1 min-w-0 bg-surface border border-muted-ui rounded px-2 py-1 text-[11px] text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-ink font-mono"
                  />
                  <button
                    type="submit"
                    className="p-1 rounded bg-ink text-canvas hover:bg-ink-dark border border-ink"
                    title="Create file"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={cancelNewFile}
                    className="p-1 rounded bg-surface hover:bg-surface-hover border border-muted-ui text-ink"
                    title="Cancel"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                {newFileError && (
                  <p className="text-[10px] text-accent-danger leading-tight">{newFileError}</p>
                )}
              </form>
            )}

            <div className="p-2 space-y-1 font-mono text-xs">
              {files.map((file) => {
                const isActive = activeFileName === file.name;
                let fileIconColor = 'text-ink';
                if (file.name.endsWith('.html') || file.name.endsWith('.py') || file.name.endsWith('.java')) {
                  fileIconColor = 'text-accent-warning';
                } else if (file.name.endsWith('.css') || file.name.endsWith('.c') || file.name.endsWith('.sql')) {
                  fileIconColor = 'text-accent-success';
                } else if (file.name.endsWith('.cpp') || file.name.endsWith('.cs') || file.name.endsWith('.php')) {
                  fileIconColor = 'text-accent-danger';
                }

                return (
                  <div
                    role="button"
                    tabIndex={0}
                    key={file.id}
                    onClick={() => {
                      openTab(file.name);
                      setMobileTab('editor');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        openTab(file.name);
                        setMobileTab('editor');
                      }
                    }}
                    className={`group w-full flex items-center justify-between gap-2 px-3 py-2 rounded text-left cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-canvas text-ink font-semibold border border-muted-ui shadow-subtle'
                        : 'text-ink-muted hover:bg-surface hover:text-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FileCode className={`w-4 h-4 flex-shrink-0 ${fileIconColor}`} />
                      <span className="truncate">{file.name}</span>
                    </span>
                    {file.isDefault ? (
                      <span className="text-[9px] uppercase text-ink-muted">{file.language}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteFile(file.name);
                        }}
                        className="opacity-60 lg:opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-accent-danger-soft text-ink-muted hover:text-accent-danger transition-opacity"
                        title={`Delete ${file.name}`}
                        aria-label={`Delete ${file.name}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom-Left Active Sandbox Runtime Indicator */}
          <div className="p-3 border-subtle-t bg-canvas text-[10px] font-mono text-ink-muted leading-tight space-y-1">
            <span className="font-bold text-ink block">Active Sandbox Runtime:</span>
            {activeRuntimeEnvironment === 'ONLINE_CLOUD' ? (
              <>
                <span className="flex items-center gap-1 text-accent-success font-semibold">
                  <Cloud className="w-3 h-3 flex-shrink-0" />
                  <span>OnlineCompiler Cloud</span>
                </span>
                <span className="block text-ink truncate">{activeCompilerSlug}</span>
                <span className="block">Auto-fallback to Local Browser active.</span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1 text-accent-warning font-semibold">
                  <Cpu className="w-3 h-3 flex-shrink-0" />
                  <span>Local Browser Sandbox</span>
                </span>
                <span className="block text-ink truncate">{activeCompilerSlug}</span>
                <span className="block">
                  {isWebMode
                    ? 'Client-side opaque iframe isolation.'
                    : 'In-browser zero-network execution active.'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Code Editor Pane (Desktop OR mobileTab === 'editor') */}
        <div
          className={`${
            mobileTab === 'editor' ? 'flex flex-1 w-full' : 'hidden'
          } lg:flex lg:flex-1 flex-col border-subtle-r bg-[#30364F] min-w-0`}
        >
          {/* Open File Tabs */}
          <div className="h-8 bg-[#23283B] flex items-center justify-between border-b border-[#434C6E] overflow-x-auto">
            <div className="flex items-center h-full">
              {openTabs.map((tabName) => {
                const isActive = activeFileName === tabName;
                return (
                  <div
                    key={tabName}
                    onClick={() => setActiveFileName(tabName)}
                    className={`h-full px-3 flex items-center gap-2 text-xs font-mono border-r border-[#434C6E] cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#30364F] text-[#F0F0DB] font-semibold border-t-2 border-t-accent-warning'
                        : 'text-[#ACBAC4] hover:bg-[#2B3149] hover:text-[#F0F0DB]'
                    }`}
                  >
                    <span>{tabName}</span>
                    {openTabs.length > 1 && (
                      <X
                        className="w-3 h-3 hover:text-accent-danger transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(tabName);
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <span className="hidden sm:inline-block px-3 text-[10px] font-mono text-[#ACBAC4]">
              Monaco • {activeFile.language.toUpperCase()}
            </span>
          </div>

          {/* Pending Diff Banner (if HubAgent proposed code) */}
          {pendingDiff && pendingDiff.file === activeFileName && (
            <div className="p-2.5 bg-surface border-subtle-b flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 text-ink">
                <Sparkles className="w-4 h-4 text-accent-warning" />
                <span>
                  HubAgent proposed diff for <strong>{activeFileName}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={applyDiff}
                  className="px-2 py-0.5 bg-ink text-canvas rounded text-[11px] font-semibold flex items-center gap-1"
                >
                  <Check className="w-3 h-3 text-accent-success" />
                  Apply
                </button>
                <button
                  type="button"
                  onClick={rejectDiff}
                  className="px-2 py-0.5 bg-canvas border border-muted-ui text-ink rounded text-[11px] flex items-center gap-1"
                >
                  <X className="w-3 h-3 text-accent-danger" />
                  Reject
                </button>
              </div>
            </div>
          )}

          {/* Monaco Editor Container */}
          <div className="flex-1 relative min-h-0">
            <Editor
              height="100%"
              path={activeFile.id}
              language={activeFile.language}
              value={activeFile.content}
              theme="craftsman-dark"
              beforeMount={handleEditorWillMount}
              onChange={(value) => updateFileContent(activeFileName, value || '')}
              options={{
                fontSize: 13,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                lineNumbers: 'on',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                padding: { top: 10, bottom: 10 },
                tabSize:
                  activeFile.language === 'python' ||
                  activeFile.language === 'c' ||
                  activeFile.language === 'cpp' ||
                  activeFile.language === 'java' ||
                  activeFile.language === 'csharp' ||
                  activeFile.language === 'php'
                    ? 4
                    : 2,
              }}
            />
          </div>
        </div>

        {/* Right Split Pane (Desktop: Top Input/Preview + Bottom Console | Mobile: Input/Preview Tab) */}
        <div
          className={`${
            mobileTab === 'input-preview' ? 'flex flex-1 w-full h-full' : 'hidden'
          } lg:flex lg:w-[460px] xl:w-[520px] lg:flex-initial flex-col bg-canvas min-w-0`}
        >
          {/* Top-Right Pane: Sandboxed Live Preview (WEB) OR Standard Input stdin (PYTHON / C / CPP) */}
          {isWebMode ? (
            <div
              className={`${
                mobileTab === 'input-preview' ? 'h-full flex-1' : 'h-3/5'
              } flex flex-col border-subtle-b min-h-0`}
            >
              <div className="h-8 bg-surface px-3 flex items-center justify-between text-[11px] font-mono border-subtle-b text-ink">
                <span className="font-semibold flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-accent-success" />
                  Live Sandboxed Preview
                </span>
                <span className="text-[10px] text-ink-muted">sandbox=&quot;allow-scripts&quot;</span>
              </div>

              <div className="flex-1 bg-white relative">
                <iframe
                  key={previewRefreshKey}
                  ref={iframeRef}
                  srcDoc={generateSandboxedSrcDoc()}
                  sandbox="allow-scripts"
                  className="w-full h-full border-none"
                  title="StackOverHub Sandboxed Environment"
                />
              </div>
            </div>
          ) : (
            <div
              className={`${
                mobileTab === 'input-preview' ? 'h-full flex-1' : 'h-[36%]'
              } flex flex-col border-subtle-b min-h-[150px] bg-canvas`}
            >
              <div className="h-8 bg-surface px-3 flex items-center justify-between text-[11px] font-mono border-subtle-b text-ink">
                <span className="font-semibold flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5 text-accent-success" />
                  Standard Input (stdin)
                </span>
                {currentSupportsStdin ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={resetStdin}
                      className="px-1.5 py-0.5 rounded bg-canvas hover:bg-surface-hover border border-muted-ui text-[10px] text-ink transition-colors"
                      title="Restore sample stdin for starter code"
                    >
                      Sample Input
                    </button>
                    <button
                      type="button"
                      onClick={() => setStdin('')}
                      className="px-1.5 py-0.5 rounded bg-canvas hover:bg-surface-hover border border-muted-ui text-[10px] text-ink-muted hover:text-ink transition-colors"
                      title="Clear stdin"
                    >
                      Clear
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-ink-muted font-mono">No stdin</span>
                )}
              </div>

              <textarea
                value={currentSupportsStdin ? stdin : ''}
                onChange={(e) => setStdin(e.target.value)}
                disabled={!currentSupportsStdin}
                placeholder={
                  currentSupportsStdin
                    ? 'Enter standard input (stdin) lines read by the program...'
                    : `Standard input (stdin) is not used for ${currentModeConfig.shortLabel} (${COMPILER_META[languageMode as Exclude<StudioLanguageMode, 'WEB'>].type}).`
                }
                spellCheck={false}
                className="flex-1 w-full bg-canvas text-ink font-mono text-xs p-3 resize-none focus:outline-none placeholder:text-ink-muted/60 leading-relaxed disabled:opacity-60 disabled:cursor-not-allowed"
              />

              <div className="px-3 py-1 bg-surface-subtle border-subtle-t flex items-center justify-between text-[10px] font-mono text-ink-muted">
                <span>
                  {currentSupportsStdin ? (
                    <>
                      Fed into <code>{activeFileName}</code> via <code>stdin</code>
                    </>
                  ) : (
                    <>
                      <code>{COMPILER_META[languageMode as Exclude<StudioLanguageMode, 'WEB'>].id}</code> • Ephemeral DB (no stdin)
                    </>
                  )}
                </span>
                <span>
                  {currentSupportsStdin
                    ? stdin
                      ? `${stdin.split('\n').length} line(s)`
                      : 'Empty stdin'
                    : 'Disabled'}
                </span>
              </div>
            </div>
          )}

          {/* Bottom-Right Pane on Desktop: Output & Compiler Console */}
          <div
            className={`hidden lg:flex ${
              isWebMode ? 'h-2/5' : 'h-[64%]'
            } flex-col bg-surface-subtle min-h-0`}
          >
            <div className="h-8 bg-surface px-3 flex items-center justify-between text-[11px] font-mono border-subtle-b text-ink">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-ink-muted" />
                <span className="font-semibold">
                  {isWebMode ? 'Interactive Console' : 'Compiler Output Console'}
                </span>
                {isWebMode && (
                  <span className="text-[10px] font-bold px-1 rounded bg-canvas border border-muted-ui text-ink-muted">
                    {consoleLogs.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={clearConsole}
                className="p-1 hover:bg-canvas rounded text-ink-muted hover:text-ink transition-colors"
                title="Clear console output"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>

            <div className="flex-1 p-2.5 font-mono text-[11px] overflow-y-auto bg-canvas">
              {isWebMode ? renderWebConsoleLogs() : renderCompiledConsoleContent()}
            </div>
          </div>
        </div>

        {/* Mobile Console Full-View (Visible on mobile when mobileTab === 'console') */}
        {mobileTab === 'console' && (
          <div className="lg:hidden flex-1 flex flex-col bg-canvas min-w-0">
            <div className="h-9 bg-surface px-3 flex items-center justify-between text-xs font-mono border-subtle-b text-ink">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-accent-warning" />
                <span className="font-semibold">
                  {isWebMode ? 'Interactive Console' : 'Compiler Output'}
                </span>
              </div>
              <button
                type="button"
                onClick={clearConsole}
                className="p-1 hover:bg-canvas rounded text-ink-muted hover:text-ink transition-colors flex items-center gap-1 text-[11px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>

            <div className="flex-1 p-3 font-mono text-xs overflow-y-auto bg-canvas">
              {isWebMode ? renderWebConsoleLogs() : renderCompiledConsoleContent()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
