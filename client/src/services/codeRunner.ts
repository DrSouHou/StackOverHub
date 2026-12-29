import { CompilerExecutionResult, ExecutionVerdict, StudioLanguageMode } from '../types';
import { runPythonFallback, runCCppFallback } from './localFallbackRunner';

const API_KEY = import.meta.env.VITE_COMPILER_API_KEY || '';

const COMPILER_SYNC_ENDPOINT = '/api/compiler/run-code-sync/';
const COMPILER_LIST_ENDPOINT = '/api/compiler/compilers/';

export type CompiledLanguageMode = Exclude<StudioLanguageMode, 'WEB'>;

export interface CompilerMeta {
  id: string;
  label: string;
  runtime: string;
  type: 'Interpreted' | 'Compiled' | 'Ephemeral DB' | 'Linux sandbox';
  supportsStdin: boolean;
  slugPattern: RegExp;
  loosePrefix: string;
}

export const COMPILER_META: Record<CompiledLanguageMode, CompilerMeta> = {
  PYTHON: {
    id: 'python-3.14',
    label: 'Python 3.14 (python-3.14)',
    runtime: 'Python 3.14',
    type: 'Interpreted',
    supportsStdin: true,
    slugPattern: /^python-3\.(\d+)$/i,
    loosePrefix: 'python-3.',
  },
  C: {
    id: 'gcc-15',
    label: 'C (gcc 15)',
    runtime: 'C (gcc 15)',
    type: 'Compiled',
    supportsStdin: true,
    slugPattern: /^gcc-(\d+)$/i,
    loosePrefix: 'gcc-',
  },
  CPP: {
    id: 'g++-15',
    label: 'C++ (g++ 15)',
    runtime: 'C++ (g++ 15)',
    type: 'Compiled',
    supportsStdin: true,
    slugPattern: /^g\+\+-(\d+)$/i,
    loosePrefix: 'g++-',
  },
  JAVA: {
    id: 'openjdk-25',
    label: 'Java 25 (OpenJDK)',
    runtime: 'Java 25 (OpenJDK)',
    type: 'Compiled',
    supportsStdin: true,
    slugPattern: /^openjdk-(\d+)$/i,
    loosePrefix: 'openjdk-',
  },
  CSHARP: {
    id: 'dotnet-csharp-10',
    label: 'C# (.NET 10)',
    runtime: 'C# (.NET 10)',
    type: 'Compiled',
    supportsStdin: true,
    slugPattern: /^dotnet-csharp-(\d+)$/i,
    loosePrefix: 'dotnet-csharp-',
  },
  PHP: {
    id: 'php-8.5',
    label: 'PHP 8.5',
    runtime: 'PHP 8.5',
    type: 'Interpreted',
    supportsStdin: true,
    slugPattern: /^php-(\d+(?:\.\d+)?)$/i,
    loosePrefix: 'php-',
  },
  NODEJS: {
    id: 'nodejs-24',
    label: 'JavaScript (Node.js 24)',
    runtime: 'JavaScript (Node.js 24)',
    type: 'Interpreted',
    supportsStdin: true,
    slugPattern: /^nodejs-(\d+)$/i,
    loosePrefix: 'nodejs-',
  },
  SQL: {
    id: 'sqlite-3',
    label: 'SQL (SQLite 3)',
    runtime: 'SQL (SQLite 3)',
    type: 'Ephemeral DB',
    supportsStdin: false,
    slugPattern: /^sqlite-(\d+)$/i,
    loosePrefix: 'sqlite-',
  },
  POWERSHELL: {
    id: 'powershell-7.6',
    label: 'PowerShell 7.6 (pwsh)',
    runtime: 'PowerShell 7.6 (pwsh)',
    type: 'Linux sandbox',
    supportsStdin: true,
    slugPattern: /^powershell-(\d+(?:\.\d+)?)$/i,
    loosePrefix: 'powershell-',
  },
};

export const COMPILER_IDS: Record<CompiledLanguageMode, string> = {
  PYTHON: COMPILER_META.PYTHON.id,
  C: COMPILER_META.C.id,
  CPP: COMPILER_META.CPP.id,
  JAVA: COMPILER_META.JAVA.id,
  CSHARP: COMPILER_META.CSHARP.id,
  PHP: COMPILER_META.PHP.id,
  NODEJS: COMPILER_META.NODEJS.id,
  SQL: COMPILER_META.SQL.id,
  POWERSHELL: COMPILER_META.POWERSHELL.id,
};

export const COMPILER_LABELS: Record<CompiledLanguageMode, string> = {
  PYTHON: COMPILER_META.PYTHON.label,
  C: COMPILER_META.C.label,
  CPP: COMPILER_META.CPP.label,
  JAVA: COMPILER_META.JAVA.label,
  CSHARP: COMPILER_META.CSHARP.label,
  PHP: COMPILER_META.PHP.label,
  NODEJS: COMPILER_META.NODEJS.label,
  SQL: COMPILER_META.SQL.label,
  POWERSHELL: COMPILER_META.POWERSHELL.label,
};

let cachedCompilerSlugs: string[] | null = null;
let resolvedIdCache: Partial<Record<CompiledLanguageMode, string>> = {};
let compilerFetchInFlight: Promise<string[] | null> | null = null;

function extractCompilerIds(payload: any): string[] {
  const ids = new Set<string>();

  const collectFromItem = (item: any) => {
    if (!item) return;
    if (typeof item === 'string') {
      ids.add(item);
      return;
    }
    if (typeof item === 'object') {
      for (const key of ['id', 'compiler', 'slug', 'code', 'key']) {
        if (typeof item[key] === 'string') {
          ids.add(item[key]);
        }
      }
    }
  };

  if (Array.isArray(payload)) {
    payload.forEach(collectFromItem);
  } else if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.compilers)) {
      payload.compilers.forEach(collectFromItem);
    } else if (payload.compilers && typeof payload.compilers === 'object') {
      Object.keys(payload.compilers).forEach((k) => ids.add(k));
    }
    if (payload.defaults && typeof payload.defaults === 'object') {
      Object.values(payload.defaults).forEach((v) => {
        if (typeof v === 'string') ids.add(v);
      });
    }
    if (Array.isArray(payload.results)) {
      payload.results.forEach(collectFromItem);
    }
    Object.keys(payload).forEach((k) => {
      if (/^(python|gcc|g\+\+|openjdk|dotnet-csharp|php|nodejs|sqlite|powershell)/i.test(k)) {
        ids.add(k);
      }
    });
  }

  return Array.from(ids);
}

function selectBestSlug(mode: CompiledLanguageMode, available: string[]): string {
  const meta = COMPILER_META[mode];
  const fallback = meta.id;
  if (!available || available.length === 0) return fallback;

  // Prefer the exact configured compiler ID when available
  if (available.includes(fallback)) return fallback;

  const matches = available
    .map((id) => {
      const m = id.match(meta.slugPattern);
      return m ? { id, ver: parseFloat(m[1]) } : null;
    })
    .filter((x): x is { id: string; ver: number } => x !== null)
    .sort((a, b) => b.ver - a.ver);

  if (matches.length > 0) {
    return matches[0].id;
  }

  const loose = available.find((id) => id.toLowerCase().startsWith(meta.loosePrefix));
  return loose || fallback;
}

export async function resolveCompilerSlug(
  mode: Exclude<StudioLanguageMode, 'WEB'>,
  forceRefresh = false
): Promise<string> {
  if (!forceRefresh && resolvedIdCache[mode]) {
    return resolvedIdCache[mode]!;
  }

  if (forceRefresh) {
    cachedCompilerSlugs = null;
    resolvedIdCache = {};
  }

  if (!cachedCompilerSlugs) {
    if (!compilerFetchInFlight) {
      compilerFetchInFlight = (async () => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);
        try {
          const res = await fetch(COMPILER_LIST_ENDPOINT, {
            method: 'GET',
            headers: {
              Authorization: API_KEY,
              Accept: 'application/json',
            },
            signal: controller.signal,
          });
          clearTimeout(timeout);
          if (!res.ok) return null;
          const json = await res.json();
          const list = extractCompilerIds(json);
          return list.length > 0 ? list : null;
        } catch {
          clearTimeout(timeout);
          return null;
        } finally {
          compilerFetchInFlight = null;
        }
      })();
    }
    cachedCompilerSlugs = await compilerFetchInFlight;
  }

  if (cachedCompilerSlugs && cachedCompilerSlugs.length > 0) {
    const selected = selectBestSlug(mode, cachedCompilerSlugs);
    resolvedIdCache[mode] = selected;
    return selected;
  }

  return COMPILER_IDS[mode];
}

export function getActiveCompilerSlug(mode: Exclude<StudioLanguageMode, 'WEB'>): string {
  return resolvedIdCache[mode] || COMPILER_IDS[mode];
}

function isCompilationErrorPattern(mode: CompiledLanguageMode, stderr: string): boolean {
  if (!stderr) return false;
  if (mode === 'PYTHON' || mode === 'NODEJS' || mode === 'PHP' || mode === 'POWERSHELL') {
    return /\b(SyntaxError|IndentationError|TabError|Parse error|ParserError)\b/i.test(stderr);
  }
  if (mode === 'SQL') {
    return /\b(syntax error|no such table|no such column|near ")\b/i.test(stderr);
  }
  if (mode === 'JAVA') {
    return /\berror:\s/i.test(stderr) || /\bjavac\b/i.test(stderr);
  }
  if (mode === 'CSHARP') {
    return /\berror CS\d+/i.test(stderr) || /Build FAILED/i.test(stderr);
  }
  return (
    /\berror:\s/i.test(stderr) ||
    /\bfatal error:/i.test(stderr) ||
    /undefined reference to/i.test(stderr) ||
    /ld returned \d+ exit status/i.test(stderr) ||
    /collect2:\s*error/i.test(stderr) ||
    /compilation terminated/i.test(stderr)
  );
}

function formatExecutionTime(rawSecondsOrUndefined: unknown, fallbackElapsedMs: number): {
  ms: number;
  formatted: string;
} {
  const parsed = Number(rawSecondsOrUndefined);
  if (!Number.isNaN(parsed) && parsed > 0) {
    const ms = parsed < 30 ? Math.max(1, Math.round(parsed * 1000)) : Math.round(parsed);
    return {
      ms,
      formatted: `${ms} ms`,
    };
  }
  return {
    ms: fallbackElapsedMs,
    formatted: `${fallbackElapsedMs} ms`,
  };
}

function mapOnlineCompilerResponse(
  data: any,
  mode: Exclude<StudioLanguageMode, 'WEB'>,
  compilerId: string,
  elapsedMs: number
): CompilerExecutionResult {
  const timestamp = new Date().toLocaleTimeString();

  const stdout = typeof data?.output === 'string' ? data.output : data?.stdout ?? '';
  const stderr =
    typeof data?.error === 'string'
      ? data.error
      : data?.stderr ?? data?.compile_output ?? '';
  const exitCode =
    typeof data?.exit_code === 'number'
      ? data.exit_code
      : typeof data?.exitCode === 'number'
      ? data.exitCode
      : stderr && !stdout
      ? 1
      : 0;

  const rawStatus = String(data?.status || '').toLowerCase();
  let status: ExecutionVerdict = 'Accepted';

  if (exitCode !== 0 || rawStatus === 'error' || rawStatus === 'runtime_error') {
    status = isCompilationErrorPattern(mode, stderr) ? 'Compilation Error' : 'Runtime Error';
  } else if (rawStatus.includes('compil')) {
    status = 'Compilation Error';
  } else if (stderr && !stdout && isCompilationErrorPattern(mode, stderr)) {
    status = 'Compilation Error';
  }

  const timing = formatExecutionTime(data?.time ?? data?.execution_time, elapsedMs);
  const rawMem = Number(data?.memory);
  const memoryKb =
    !Number.isNaN(rawMem) && rawMem > 0
      ? rawMem > 100000
        ? Math.round(rawMem / 1024)
        : Math.round(rawMem)
      : undefined;

  return {
    status,
    stdout,
    stderr,
    exitCode,
    executionTimeMs: timing.ms,
    executionTimeFormatted: timing.formatted,
    memoryKb,
    compiler: data?.compiler || compilerId,
    runtimeEnvironment: 'ONLINE_CLOUD',
    runtimeLabel: 'OnlineCompiler Cloud',
    timestamp,
  };
}

async function postSyncRun(
  compilerId: string,
  code: string,
  stdin: string
): Promise<{ ok: boolean; status: number; data: any }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(COMPILER_SYNC_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: API_KEY,
      },
      body: JSON.stringify({
        compiler: compilerId,
        code,
        input: stdin,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = { rawText: text };
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Executes compiled/interpreted languages via `/api/compiler/run-code-sync/`
 * (server-to-server proxy to api.onlinecompiler.io), automatically falling
 * back to in-browser execution when available (Python, C, C++).
 */
export async function executeStudioCode(
  mode: CompiledLanguageMode,
  code: string,
  stdin: string
): Promise<CompilerExecutionResult> {
  const startedAt = performance.now();
  const effectiveStdin = COMPILER_META[mode].supportsStdin ? stdin : '';

  try {
    let compilerId = await resolveCompilerSlug(mode, false);
    let response = await postSyncRun(compilerId, code, effectiveStdin);

    // If compiler slug was retired or rejected (HTTP 400), auto-refresh compiler list and retry once
    if (
      !response.ok &&
      response.status === 400 &&
      /compiler|language|unsupported|invalid/i.test(JSON.stringify(response.data || ''))
    ) {
      const refreshedId = await resolveCompilerSlug(mode, true);
      if (refreshedId !== compilerId) {
        compilerId = refreshedId;
        response = await postSyncRun(compilerId, code, effectiveStdin);
      }
    }

    if (
      response.ok &&
      response.data &&
      (typeof response.data.output === 'string' ||
        typeof response.data.error === 'string' ||
        typeof response.data.exit_code === 'number')
    ) {
      const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
      return mapOnlineCompilerResponse(response.data, mode, compilerId, elapsedMs);
    }
  } catch {
    // Cloud endpoint unreachable (offline PC or firewall) -> fall through to fallback
  }

  // Automatic In-Browser Offline Fallback (Python, C, C++)
  if (mode === 'PYTHON') {
    return await runPythonFallback(code, effectiveStdin);
  }
  if (mode === 'C' || mode === 'CPP') {
    return await runCCppFallback(mode, code, effectiveStdin);
  }

  const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
  return {
    status: 'Network Offline',
    stdout: '',
    stderr: `OnlineCompiler Cloud (${COMPILER_META[mode].id}) is currently unreachable.\n${COMPILER_META[mode].runtime} requires an active network connection to execute remotely.`,
    exitCode: 1,
    executionTimeMs: elapsedMs,
    executionTimeFormatted: `${elapsedMs} ms`,
    compiler: COMPILER_META[mode].id,
    runtimeEnvironment: 'ONLINE_CLOUD',
    runtimeLabel: 'OnlineCompiler Cloud (Offline)',
    timestamp: new Date().toLocaleTimeString(),
  };
}
