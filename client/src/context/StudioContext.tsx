import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  StudioFile,
  ConsoleMessage,
  StudioLanguageMode,
  CompilerExecutionResult,
  HubAgentMode,
  RuntimeEnvironment,
} from '../types';
import {
  executeStudioCode,
  COMPILER_LABELS,
  COMPILER_META,
  getActiveCompilerSlug,
  CompiledLanguageMode,
} from '../services/codeRunner';
import { STUDIO_PRESETS, StudioPreset } from '../data/studioPresets';

interface DiffPending {
  file: string;
  originalSnippet: string;
  suggestedSnippet: string;
  explanation: string;
}

export interface PendingAgentRequest {
  id: string;
  actionLabel: string;
  prompt: string;
  mode: HubAgentMode;
  contextSnapshot?: {
    languageLabel: string;
    activeFile: string;
    languageMode: StudioLanguageMode;
    codeContent: string;
    stdin: string;
    stdout: string;
    stderr: string;
    status: string;
  };
}

type CompiledMode = CompiledLanguageMode;

export interface ActiveStudioChallenge {
  id: string;
  title: string;
  instructions: string;
  difficulty: string;
  type: string;
  validationCriteria: string;
  initialCode?: string;
  courseTitle?: string;
  courseDomain?: string;
}

interface StudioContextType {
  languageMode: StudioLanguageMode;
  setLanguageMode: (mode: StudioLanguageMode) => void;
  files: StudioFile[];
  activeFileName: string;
  activeFile: StudioFile;
  openTabs: string[];
  consoleLogs: ConsoleMessage[];
  stdin: string;
  setStdin: (val: string) => void;
  resetStdin: () => void;
  isRunning: boolean;
  previewRefreshKey: number;
  lastExecutionResult: CompilerExecutionResult | null;
  activeRuntimeEnvironment: RuntimeEnvironment;
  activeCompilerSlug: string;
  runStudioCode: () => Promise<void>;
  pendingDiff: DiffPending | null;
  pendingAgentRequest: PendingAgentRequest | null;
  requestAgentAssist: (
    prompt: string,
    mode?: HubAgentMode,
    actionLabel?: string,
    contextSnapshot?: PendingAgentRequest['contextSnapshot']
  ) => void;
  clearPendingAgentRequest: () => void;
  setActiveFileName: (name: string) => void;
  updateFileContent: (name: string, content: string) => void;
  closeTab: (name: string) => void;
  openTab: (name: string) => void;
  clearConsole: () => void;
  addConsoleLog: (type: 'log' | 'info' | 'warn' | 'error', text: string) => void;
  setPendingDiff: (diff: DiffPending | null) => void;
  applyDiff: () => void;
  rejectDiff: () => void;
  generateSandboxedSrcDoc: () => string;
  resetToTemplate: () => void;
  /* New file management + presets */
  createFile: (rawName: string) => { ok: boolean; error?: string; name?: string };
  deleteFile: (name: string) => void;
  presets: StudioPreset[];
  activePresetId: string | null;
  loadPreset: (presetId: string) => void;
  /** Writes code into the currently open file; returns the file name that was updated */
  applyCodeToActiveFile: (code: string) => string;
  /* Active practical challenge mode */
  activeChallenge: ActiveStudioChallenge | null;
  challengeCheckState: 'idle' | 'passed' | 'failed';
  challengeCheckMessage: string;
  startChallenge: (challenge: ActiveStudioChallenge) => void;
  clearActiveChallenge: () => void;
  runAndCheckChallenge: () => Promise<boolean>;
}

const MODES: StudioLanguageMode[] = [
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
];

const ALLOWED_EXT: Record<StudioLanguageMode, string[]> = {
  WEB: ['html', 'css', 'js'],
  PYTHON: ['py'],
  C: ['c', 'h'],
  CPP: ['cpp', 'cc', 'hpp', 'h'],
  JAVA: ['java'],
  CSHARP: ['cs'],
  PHP: ['php'],
  NODEJS: ['js', 'mjs', 'cjs'],
  SQL: ['sql'],
  POWERSHELL: ['ps1'],
};

const RUNNABLE_EXT: Record<CompiledMode, string[]> = {
  PYTHON: ['py'],
  C: ['c'],
  CPP: ['cpp', 'cc'],
  JAVA: ['java'],
  CSHARP: ['cs'],
  PHP: ['php'],
  NODEJS: ['js', 'mjs', 'cjs'],
  SQL: ['sql'],
  POWERSHELL: ['ps1'],
};

const LANG_BY_EXT: Record<string, StudioFile['language']> = {
  html: 'html',
  css: 'css',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  py: 'python',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  java: 'java',
  cs: 'csharp',
  php: 'php',
  sql: 'sql',
  ps1: 'powershell',
};

const makeId = (mode: StudioLanguageMode, name: string) => `${mode}/${name}`;
const extOf = (name: string) => (name.includes('.') ? name.split('.').pop()!.toLowerCase() : '');

function materializePreset(preset: StudioPreset): StudioFile[] {
  return preset.files.map((f) => ({
    ...f,
    id: makeId(preset.mode, f.name),
    isDefault: true,
  }));
}

function starterContentFor(name: string): string {
  switch (extOf(name)) {
    case 'py':
      return `# ${name}\n\n`;
    case 'c':
      return `/* ${name} */\n#include <stdio.h>\n\n`;
    case 'h':
      return `/* ${name} */\n#pragma once\n\n`;
    case 'cpp':
    case 'cc':
      return `// ${name}\n#include <iostream>\n\n`;
    case 'hpp':
      return `// ${name}\n#pragma once\n\n`;
    case 'js':
      return `// ${name}\n\n`;
    case 'css':
      return `/* ${name} */\n\n`;
    case 'html':
      return `<!-- ${name} -->\n`;
    case 'java':
      return `// ${name}\npublic class ${name.replace(/\.java$/i, '')} {\n    public static void main(String[] args) {\n        \n    }\n}\n`;
    case 'cs':
      return `// ${name}\nusing System;\n\nclass Program {\n    static void Main() {\n        \n    }\n}\n`;
    case 'php':
      return `<?php\n// ${name}\n\n`;
    case 'sql':
      return `-- ${name}\nSELECT 1;\n`;
    case 'ps1':
      return `# ${name}\n\n`;
    default:
      return '';
  }
}

const STORAGE_KEY = 'stackoverhub_studio_v2';

interface PersistedStudioState {
  languageMode: StudioLanguageMode;
  workspaces: Record<StudioLanguageMode, StudioFile[]>;
  activeFileByMode: Record<StudioLanguageMode, string>;
  openTabsByMode: Record<StudioLanguageMode, string[]>;
  stdinByMode: Record<CompiledMode, string>;
  presetIdByMode: Record<StudioLanguageMode, string | null>;
}

function buildDefaultState(): PersistedStudioState {
  const workspaces = {} as Record<StudioLanguageMode, StudioFile[]>;
  const activeFileByMode = {} as Record<StudioLanguageMode, string>;
  const openTabsByMode = {} as Record<StudioLanguageMode, string[]>;
  const presetIdByMode = {} as Record<StudioLanguageMode, string | null>;
  const stdinByMode = {} as Record<CompiledMode, string>;

  MODES.forEach((m) => {
    const first = STUDIO_PRESETS[m][0];
    workspaces[m] = materializePreset(first);
    activeFileByMode[m] = first.activeFileName;
    openTabsByMode[m] = first.files.map((f) => f.name);
    presetIdByMode[m] = first.id;
    if (m !== 'WEB') stdinByMode[m as CompiledMode] = first.stdin || '';
  });

  return {
    languageMode: 'WEB',
    workspaces,
    activeFileByMode,
    openTabsByMode,
    stdinByMode,
    presetIdByMode,
  };
}

function loadInitialState(): PersistedStudioState {
  const fallback = buildDefaultState();
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    const merged = buildDefaultState();

    if (parsed.languageMode && MODES.includes(parsed.languageMode)) {
      merged.languageMode = parsed.languageMode;
    }

    MODES.forEach((m) => {
      const ws = parsed.workspaces?.[m];
      if (Array.isArray(ws) && ws.length > 0 && ws.every((f) => f && typeof f.name === 'string' && typeof f.content === 'string')) {
        merged.workspaces[m] = ws.map((f) => ({
          ...f,
          id: makeId(m, f.name),
          language: f.language || LANG_BY_EXT[extOf(f.name)] || 'javascript',
        }));
        const names = merged.workspaces[m].map((f) => f.name);
        const savedActive = parsed.activeFileByMode?.[m];
        merged.activeFileByMode[m] = savedActive && names.includes(savedActive) ? savedActive : names[0];
        const savedTabs = parsed.openTabsByMode?.[m]?.filter((t) => names.includes(t));
        merged.openTabsByMode[m] = savedTabs && savedTabs.length > 0 ? savedTabs : [merged.activeFileByMode[m]];
        if (!merged.openTabsByMode[m].includes(merged.activeFileByMode[m])) {
          merged.openTabsByMode[m].push(merged.activeFileByMode[m]);
        }
      }
      if (parsed.presetIdByMode && m in parsed.presetIdByMode) {
        merged.presetIdByMode[m] = parsed.presetIdByMode[m] ?? null;
      }
      if (m !== 'WEB') {
        const savedStdin = parsed.stdinByMode?.[m as CompiledMode];
        if (typeof savedStdin === 'string') merged.stdinByMode[m as CompiledMode] = savedStdin;
      }
    });

    return merged;
  } catch {
    return fallback;
  }
}

const StudioContext = createContext<StudioContextType | undefined>(undefined);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedStudioState>(loadInitialState);

  const [languageMode, setLanguageModeState] = useState<StudioLanguageMode>(initial.languageMode);
  const [workspaces, setWorkspaces] = useState(initial.workspaces);
  const [activeFileByMode, setActiveFileByMode] = useState(initial.activeFileByMode);
  const [openTabsByMode, setOpenTabsByMode] = useState(initial.openTabsByMode);
  const [stdinByMode, setStdinByMode] = useState(initial.stdinByMode);
  const [presetIdByMode, setPresetIdByMode] = useState(initial.presetIdByMode);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [previewRefreshKey, setPreviewRefreshKey] = useState<number>(1);
  const [resultsByMode, setResultsByMode] = useState<Partial<Record<CompiledMode, CompilerExecutionResult>>>({});

  const [consoleLogs, setConsoleLogs] = useState<ConsoleMessage[]>([
    {
      id: 'init-1',
      type: 'info',
      text: 'Studio sandboxed worker active. PostMessage relay & remote compiler ready.',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [pendingDiff, setPendingDiff] = useState<DiffPending | null>(null);
  const [pendingAgentRequest, setPendingAgentRequest] = useState<PendingAgentRequest | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<ActiveStudioChallenge | null>(null);
  const [challengeCheckState, setChallengeCheckState] = useState<'idle' | 'passed' | 'failed'>('idle');
  const [challengeCheckMessage, setChallengeCheckMessage] = useState<string>('');

  // Persist workspace state (files, tabs, stdin, language) to localStorage on every change
  useEffect(() => {
    try {
      const snapshot: PersistedStudioState = {
        languageMode,
        workspaces,
        activeFileByMode,
        openTabsByMode,
        stdinByMode,
        presetIdByMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage quota or privacy mode — ignore silently
    }
  }, [languageMode, workspaces, activeFileByMode, openTabsByMode, stdinByMode, presetIdByMode]);

  const files = workspaces[languageMode];
  const activeFileName = activeFileByMode[languageMode];
  const activeFile = files.find((f) => f.name === activeFileName) || files[0];
  const openTabs = openTabsByMode[languageMode];
  const stdin = languageMode === 'WEB' ? '' : stdinByMode[languageMode as CompiledMode];
  const lastExecutionResult = languageMode === 'WEB' ? null : resultsByMode[languageMode as CompiledMode] || null;
  const presets = STUDIO_PRESETS[languageMode];
  const activePresetId = presetIdByMode[languageMode];

  const activeRuntimeEnvironment: RuntimeEnvironment =
    languageMode === 'WEB'
      ? 'LOCAL_BROWSER'
      : lastExecutionResult
      ? lastExecutionResult.runtimeEnvironment
      : typeof navigator !== 'undefined' && navigator.onLine === false
      ? 'LOCAL_BROWSER'
      : 'ONLINE_CLOUD';

  const activeCompilerSlug =
    languageMode === 'WEB'
      ? 'sandbox="allow-scripts"'
      : lastExecutionResult?.compiler || getActiveCompilerSlug(languageMode as CompiledMode);

  const setLanguageMode = (nextMode: StudioLanguageMode) => {
    setLanguageModeState(nextMode);
    setPendingDiff(null);
  };

  const setActiveFileName = (name: string) => {
    setActiveFileByMode((prev) => ({ ...prev, [languageMode]: name }));
  };

  const updateFileContent = (name: string, content: string) => {
    setWorkspaces((prev) => {
      const current = prev[languageMode];
      if (current.some((f) => f.name === name)) {
        return {
          ...prev,
          [languageMode]: current.map((f) => (f.name === name ? { ...f, content } : f)),
        };
      }
      const updated = { ...prev };
      MODES.forEach((m) => {
        if (updated[m].some((f) => f.name === name)) {
          updated[m] = updated[m].map((f) => (f.name === name ? { ...f, content } : f));
        }
      });
      return updated;
    });
  };

  const closeTab = (name: string) => {
    if (openTabs.length <= 1) return;
    const nextTabs = openTabs.filter((t) => t !== name);
    setOpenTabsByMode((prev) => ({ ...prev, [languageMode]: nextTabs }));
    if (activeFileName === name) {
      setActiveFileName(nextTabs[0]);
    }
  };

  const openTab = (name: string) => {
    if (!openTabs.includes(name)) {
      setOpenTabsByMode((prev) => ({
        ...prev,
        [languageMode]: [...prev[languageMode], name],
      }));
    }
    setActiveFileName(name);
  };

  const setStdin = (val: string) => {
    if (languageMode === 'WEB') return;
    setStdinByMode((prev) => ({ ...prev, [languageMode]: val }));
  };

  const resetStdin = () => {
    if (languageMode === 'WEB') return;
    const preset = STUDIO_PRESETS[languageMode].find((p) => p.id === presetIdByMode[languageMode]) || STUDIO_PRESETS[languageMode][0];
    setStdinByMode((prev) => ({ ...prev, [languageMode]: preset.stdin || '' }));
  };

  const clearConsole = () => {
    setConsoleLogs([]);
    if (languageMode !== 'WEB') {
      setResultsByMode((prev) => {
        const copy = { ...prev };
        delete copy[languageMode as CompiledMode];
        return copy;
      });
    }
  };

  const addConsoleLog = (type: 'log' | 'info' | 'warn' | 'error', text: string) => {
    setConsoleLogs((prev) => [
      ...prev.slice(-99),
      {
        id: Math.random().toString(36).substring(2, 9),
        type,
        text,
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  };

  // Listen for postMessage from the sandboxed iframe (Web Bundle mode)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.source === 'stackoverhub-sandbox') {
        const { type, payload } = event.data;
        const formattedText = Array.isArray(payload) ? payload.join(' ') : String(payload);
        addConsoleLog(type || 'log', formattedText);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  /** Pick the file that is actually sent to the compiler (active file if runnable, otherwise first runnable file) */
  const resolveRunnableFile = (mode: CompiledMode): StudioFile => {
    const exts = RUNNABLE_EXT[mode];
    if (exts.includes(extOf(activeFile.name))) return activeFile;
    return workspaces[mode].find((f) => exts.includes(extOf(f.name))) || activeFile;
  };

  const startChallenge = (challenge: ActiveStudioChallenge) => {
    const hint = `${challenge.title} ${challenge.courseDomain || ''} ${challenge.initialCode || ''}`.toLowerCase();
    let targetMode: StudioLanguageMode = 'PYTHON';
    if (/\bsql\b|\bdatabase|\bquery|\bcte\b|\brank\(/.test(hint)) targetMode = 'SQL';
    else if (/\bhtml\b|\bdom\b|\bcss\b|\bweb dev\b|\bcounter\b/.test(hint)) targetMode = 'WEB';
    else if (/\bc\+\+|\bcpp\b/.test(hint)) targetMode = 'CPP';
    else if (/\bjava\b(?!script)/.test(hint)) targetMode = 'JAVA';
    else if (/\bnode|\bjavascript\b/.test(hint)) targetMode = 'NODEJS';

    setLanguageModeState(targetMode);
    setActiveChallenge(challenge);
    setChallengeCheckState('idle');
    setChallengeCheckMessage('');
    setPendingDiff(null);

    if (challenge.initialCode && challenge.initialCode.trim().length > 0 && targetMode !== 'WEB') {
      const targetFileName = activeFileByMode[targetMode] || workspaces[targetMode][0]?.name;
      if (targetFileName) {
        setWorkspaces((prev) => ({
          ...prev,
          [targetMode]: prev[targetMode].map((f) =>
            f.name === targetFileName ? { ...f, content: challenge.initialCode! } : f
          ),
        }));
      }
    }
    addConsoleLog('info', `[Challenge] Loaded "${challenge.title}" in ${targetMode} mode. Write code and click "Run & Check".`);
  };

  const clearActiveChallenge = () => {
    setActiveChallenge(null);
    setChallengeCheckState('idle');
    setChallengeCheckMessage('');
  };

  const runAndCheckChallenge = async (): Promise<boolean> => {
    if (isRunning) return false;
    setChallengeCheckState('idle');
    setChallengeCheckMessage('Running & checking your solution...');

    const codeText = (activeFile?.content || '').trim();
    const meaningfulCode = codeText
      .split(/\r?\n/)
      .filter((l) => {
        const t = l.trim();
        return t.length > 0 && !t.startsWith('#') && !t.startsWith('//') && !t.startsWith('--');
      })
      .join('\n');

    if (meaningfulCode.length < 15) {
      setChallengeCheckState('failed');
      setChallengeCheckMessage('Write your solution code first (not just comments), then click Run & Check.');
      return false;
    }

    if (languageMode === 'WEB') {
      setPreviewRefreshKey((prev) => prev + 1);
      const hasErr = consoleLogs.some((l) => l.type === 'error');
      if (hasErr) {
        setChallengeCheckState('failed');
        setChallengeCheckMessage('Fix the JavaScript runtime error in the console before submitting.');
        return false;
      }
      setChallengeCheckState('passed');
      setChallengeCheckMessage('Web preview ran cleanly with zero console errors! Ready to submit.');
      return true;
    }

    const mode = languageMode as CompiledMode;
    const target = resolveRunnableFile(mode);
    setIsRunning(true);
    try {
      const effectiveStdin = COMPILER_META[mode].supportsStdin ? stdin : '';
      const result = await executeStudioCode(mode, target.content, effectiveStdin);
      setResultsByMode((prev) => ({ ...prev, [mode]: result }));

      if (result.status !== 'Accepted' || result.exitCode !== 0 || (result.stderr && result.stderr.trim().length > 0)) {
        setChallengeCheckState('failed');
        setChallengeCheckMessage(
          `Execution failed (${result.status}, exit ${result.exitCode}). Fix the error in Console and re-run.`
        );
        return false;
      }

      if (!result.stdout || !result.stdout.trim()) {
        setChallengeCheckState('failed');
        setChallengeCheckMessage('Program exited cleanly but produced no output (stdout). Print your result to verify.');
        return false;
      }

      setChallengeCheckState('passed');
      setChallengeCheckMessage(`All checks passed in ${result.executionTimeFormatted}! Ready to submit.`);
      return true;
    } catch (err: any) {
      setChallengeCheckState('failed');
      setChallengeCheckMessage(err?.message || 'Execution check failed.');
      return false;
    } finally {
      setIsRunning(false);
    }
  };

  const runStudioCode = async () => {
    if (isRunning) return;

    if (languageMode === 'WEB') {
      setPreviewRefreshKey((prev) => prev + 1);
      addConsoleLog('info', '[Web Sandbox] Reloading isolated HTML/CSS/JS preview...');
      return;
    }

    const mode = languageMode as CompiledMode;
    const target = resolveRunnableFile(mode);

    setIsRunning(true);
    const label = COMPILER_LABELS[mode];
    addConsoleLog('info', `[Compiler] Compiling & running ${target.name} with ${label}...`);

    try {
      const effectiveStdin = COMPILER_META[mode].supportsStdin ? stdin : '';
      const result = await executeStudioCode(mode, target.content, effectiveStdin);
      setResultsByMode((prev) => ({ ...prev, [mode]: result }));

      if (result.status === 'Accepted') {
        addConsoleLog(
          'info',
          `[${result.status} • ${result.runtimeLabel}] Finished in ${result.executionTimeFormatted} (exit code ${result.exitCode})`
        );
      } else {
        addConsoleLog(
          'error',
          `[${result.status} • ${result.runtimeLabel}] ${result.stderr ? result.stderr.split('\n')[0] : 'Execution failed'}`
        );
      }
    } catch (err: any) {
      addConsoleLog('error', `[Runner Error] ${err?.message || 'Unexpected execution failure'}`);
    } finally {
      setIsRunning(false);
    }
  };

  const requestAgentAssist = (
    prompt: string,
    mode: HubAgentMode = 'CODING_ASSISTANT',
    actionLabel = 'Studio Code Assist',
    contextSnapshot?: PendingAgentRequest['contextSnapshot']
  ) => {
    setPendingAgentRequest({
      id: 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      actionLabel,
      prompt,
      mode,
      contextSnapshot,
    });
  };

  const clearPendingAgentRequest = () => {
    setPendingAgentRequest(null);
  };

  const applyCodeToActiveFile = (code: string): string => {
    const target = activeFile;
    updateFileContent(target.name, code);
    addConsoleLog('info', `[HubAgent] Applied generated code to ${target.name}`);
    return target.name;
  };

  const applyDiff = () => {
    if (!pendingDiff) return;
    const { file, suggestedSnippet } = pendingDiff;
    updateFileContent(file, suggestedSnippet);
    addConsoleLog('info', `[HubAgent] Successfully applied diff to ${file}`);
    setPendingDiff(null);
  };

  const rejectDiff = () => {
    if (pendingDiff) {
      addConsoleLog('warn', `[HubAgent] Rejected proposed diff for ${pendingDiff.file}`);
    }
    setPendingDiff(null);
  };

  /** Replace the active language's whole workspace (files, tabs, stdin) with the given preset */
  const applyPresetToWorkspace = (mode: StudioLanguageMode, preset: StudioPreset) => {
    setWorkspaces((prev) => ({ ...prev, [mode]: materializePreset(preset) }));
    setActiveFileByMode((prev) => ({ ...prev, [mode]: preset.activeFileName }));
    setOpenTabsByMode((prev) => ({ ...prev, [mode]: preset.files.map((f) => f.name) }));
    setPresetIdByMode((prev) => ({ ...prev, [mode]: preset.id }));
    if (mode !== 'WEB') {
      setStdinByMode((prev) => ({ ...prev, [mode]: preset.stdin || '' }));
      setResultsByMode((prev) => {
        const copy = { ...prev };
        delete copy[mode as CompiledMode];
        return copy;
      });
    } else {
      setPreviewRefreshKey((k) => k + 1);
    }
    setPendingDiff(null);
  };

  const loadPreset = (presetId: string) => {
    const preset = STUDIO_PRESETS[languageMode].find((p) => p.id === presetId);
    if (!preset) return;
    applyPresetToWorkspace(languageMode, preset);
    addConsoleLog('info', `[Preset] Loaded "${preset.title}"${preset.stdin ? ' with matching stdin' : ''}.`);
  };

  const resetToTemplate = () => {
    const starter = STUDIO_PRESETS[languageMode][0];
    applyPresetToWorkspace(languageMode, starter);
    if (languageMode === 'WEB') setConsoleLogs([]);
    addConsoleLog('info', `Reset ${languageMode === 'WEB' ? 'Web Bundle' : starter.activeFileName} and stdin to starter template.`);
  };

  const createFile = (rawName: string): { ok: boolean; error?: string; name?: string } => {
    let name = rawName.trim();
    if (!name) return { ok: false, error: 'Enter a file name.' };
    if (!/^[A-Za-z0-9_\-.]+$/.test(name) || name.startsWith('.')) {
      return { ok: false, error: 'Use letters, numbers, "_", "-" and "." only.' };
    }

    const allowed = ALLOWED_EXT[languageMode];
    if (!name.includes('.')) {
      name = `${name}.${allowed[0]}`;
    }
    const ext = extOf(name);
    if (!allowed.includes(ext)) {
      return { ok: false, error: `Allowed here: ${allowed.map((e) => '.' + e).join(', ')}` };
    }
    if (files.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, error: `"${name}" already exists.` };
    }

    const newFile: StudioFile = {
      id: makeId(languageMode, name),
      name,
      language: LANG_BY_EXT[ext],
      content: starterContentFor(name),
      isDefault: false,
    };

    setWorkspaces((prev) => ({ ...prev, [languageMode]: [...prev[languageMode], newFile] }));
    setOpenTabsByMode((prev) => ({ ...prev, [languageMode]: [...prev[languageMode], name] }));
    setActiveFileByMode((prev) => ({ ...prev, [languageMode]: name }));
    addConsoleLog('info', `[Workspace] Created ${name}`);
    return { ok: true, name };
  };

  const deleteFile = (name: string) => {
    const target = files.find((f) => f.name === name);
    if (!target || target.isDefault) return;

    const remaining = files.filter((f) => f.name !== name);
    const nextTabs = openTabs.filter((t) => t !== name);
    const safeTabs = nextTabs.length > 0 ? nextTabs : [remaining[0].name];

    setWorkspaces((prev) => ({ ...prev, [languageMode]: remaining }));
    setOpenTabsByMode((prev) => ({ ...prev, [languageMode]: safeTabs }));
    if (activeFileName === name) {
      setActiveFileByMode((prev) => ({ ...prev, [languageMode]: safeTabs[0] }));
    }
    addConsoleLog('warn', `[Workspace] Deleted ${name}`);
  };

  // Compile HTML + CSS + JS (including any extra user files) into an isolated srcDoc bundle with console hook
  const generateSandboxedSrcDoc = (): string => {
    const webFiles = workspaces.WEB;
    const htmlFile = webFiles.find((f) => f.name === 'index.html')?.content || '';
    const mainCss = webFiles.find((f) => f.name === 'styles.css')?.content || '';
    const mainJs = webFiles.find((f) => f.name === 'app.js')?.content || '';

    const extraCss = webFiles
      .filter((f) => extOf(f.name) === 'css' && f.name !== 'styles.css')
      .map((f) => f.content)
      .join('\n');
    const extraJs = webFiles
      .filter((f) => extOf(f.name) === 'js' && f.name !== 'app.js')
      .map((f) => f.content)
      .join('\n');

    const cssFile = [mainCss, extraCss].filter(Boolean).join('\n');
    const jsFile = [extraJs, mainJs].filter(Boolean).join('\n');

    const consoleInterceptorScript = `
<script>
  (function() {
    function relay(type, args) {
      try {
        var strArgs = Array.prototype.slice.call(args).map(function(item) {
          if (typeof item === 'object') {
            try { return JSON.stringify(item); } catch(e) { return String(item); }
          }
          return String(item);
        });
        window.parent.postMessage({
          source: 'stackoverhub-sandbox',
          type: type,
          payload: strArgs
        }, '*');
      } catch(e) {}
    }

    var _log = console.log;
    var _info = console.info;
    var _warn = console.warn;
    var _error = console.error;

    console.log = function() { relay('log', arguments); _log.apply(console, arguments); };
    console.info = function() { relay('info', arguments); _info.apply(console, arguments); };
    console.warn = function() { relay('warn', arguments); _warn.apply(console, arguments); };
    console.error = function() { relay('error', arguments); _error.apply(console, arguments); };

    window.onerror = function(msg, url, line) {
      relay('error', ['[Uncaught Error]', msg, 'at line ' + line]);
    };
  })();
</script>
`;

    let bundled = htmlFile.replace(
      /<link\s+rel=["']stylesheet["']\s+href=["']styles\.css["']\s*\/?>/i,
      `<style>\n${cssFile}\n</style>`
    );

    bundled = bundled.replace(
      /<script\s+src=["']app\.js["']\s*><\/script>/i,
      `${consoleInterceptorScript}\n<script>\n${jsFile}\n</script>`
    );

    if (cssFile && !bundled.includes(cssFile)) {
      bundled = bundled.replace('</head>', `<style>\n${cssFile}\n</style>\n</head>`);
    }
    if (jsFile && !bundled.includes(jsFile)) {
      bundled = bundled.replace('</body>', `${consoleInterceptorScript}\n<script>\n${jsFile}\n</script>\n</body>`);
    }

    return bundled;
  };

  return (
    <StudioContext.Provider
      value={{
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
        pendingAgentRequest,
        requestAgentAssist,
        clearPendingAgentRequest,
        setActiveFileName,
        updateFileContent,
        closeTab,
        openTab,
        clearConsole,
        addConsoleLog,
        setPendingDiff,
        applyDiff,
        rejectDiff,
        generateSandboxedSrcDoc,
        resetToTemplate,
        createFile,
        deleteFile,
        presets,
        activePresetId,
        loadPreset,
        applyCodeToActiveFile,
        activeChallenge,
        challengeCheckState,
        challengeCheckMessage,
        startChallenge,
        clearActiveChallenge,
        runAndCheckChallenge,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export const useStudio = () => {
  const context = useContext(StudioContext);
  if (!context) throw new Error('useStudio must be used within a StudioProvider');
  return context;
};
