import type { CompilerExecutionResult, ExecutionVerdict } from '../types';

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<any>;
    JSCPP?: {
      run: (code: string, input: string, config?: any) => any;
    };
  }
}

const PYODIDE_VERSION_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
const PYODIDE_SCRIPT_URL = `${PYODIDE_VERSION_URL}pyodide.js`;
const JSCPP_SCRIPT_URL = 'https://cdn.jsdelivr.net/npm/JSCPP@2.0.9/dist/JSCPP.es5.min.js';

let pyodideInstancePromise: Promise<any> | null = null;
let jscppLoadedPromise: Promise<boolean> | null = null;

function loadExternalScript(src: string, timeoutMs = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('No DOM available'));
      return;
    }
    const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
    if (existing && existing.dataset.loaded === 'true') {
      resolve();
      return;
    }

    const script = existing || document.createElement('script');
    const timer = setTimeout(() => {
      reject(new Error(`Timed out loading ${src}`));
    }, timeoutMs);

    script.onload = () => {
      clearTimeout(timer);
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error(`Failed to load ${src}`));
    };

    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

async function getPyodideInstance(): Promise<any> {
  if (!pyodideInstancePromise) {
    pyodideInstancePromise = (async () => {
      await loadExternalScript(PYODIDE_SCRIPT_URL, 14000);
      if (!window.loadPyodide) {
        throw new Error('Pyodide loader unavailable on window');
      }
      return await window.loadPyodide({ indexURL: PYODIDE_VERSION_URL });
    })().catch((err) => {
      pyodideInstancePromise = null;
      throw err;
    });
  }
  return pyodideInstancePromise;
}

async function tryLoadJSCPP(): Promise<boolean> {
  if (!jscppLoadedPromise) {
    jscppLoadedPromise = loadExternalScript(JSCPP_SCRIPT_URL, 6000)
      .then(() => Boolean(window.JSCPP))
      .catch(() => {
        jscppLoadedPromise = null;
        return false;
      });
  }
  return jscppLoadedPromise;
}

/* ============================================================================
 * 1. PYTHON 3 FALLBACK (Pyodide WASM + Zero-Network Pure-TS Fallback)
 * ========================================================================== */

export async function runPythonFallback(
  code: string,
  stdin: string
): Promise<CompilerExecutionResult> {
  const timestamp = new Date().toLocaleTimeString();

  // Attempt full CPython in WebAssembly via Pyodide first
  try {
    const pyodide = await getPyodideInstance();
    pyodide.globals.set('__soh_code__', code);
    pyodide.globals.set('__soh_stdin__', stdin || '');

    const proxyResult = await pyodide.runPythonAsync(`
import sys, io, traceback, time

_stdin_buf = io.StringIO(__soh_stdin__)
_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_old_in, _old_out, _old_err = sys.stdin, sys.stdout, sys.stderr
sys.stdin, sys.stdout, sys.stderr = _stdin_buf, _stdout_buf, _stderr_buf

_exit_code = 0
_verdict = "Accepted"
_t0 = time.perf_counter()

try:
    _compiled = compile(__soh_code__, "main.py", "exec")
    exec(_compiled, {"__name__": "__main__"})
except (SyntaxError, IndentationError, TabError):
    _exit_code = 1
    _verdict = "Compilation Error"
    traceback.print_exc(limit=3)
except SystemExit as _se:
    _exit_code = int(_se.code) if isinstance(_se.code, int) else (0 if _se.code is None else 1)
    if _exit_code != 0:
        _verdict = "Runtime Error"
except Exception:
    _exit_code = 1
    _verdict = "Runtime Error"
    traceback.print_exc(limit=5)
finally:
    _elapsed_ms = max(1, round((time.perf_counter() - _t0) * 1000))
    sys.stdin, sys.stdout, sys.stderr = _old_in, _old_out, _old_err

[_verdict, _exit_code, _elapsed_ms, _stdout_buf.getvalue(), _stderr_buf.getvalue()]
`);

    const jsArr = proxyResult.toJs ? proxyResult.toJs() : proxyResult;
    if (proxyResult.destroy) proxyResult.destroy();

    const [verdict, exitCode, elapsedMs, stdout, stderr] = jsArr as [
      ExecutionVerdict,
      number,
      number,
      string,
      string
    ];

    return {
      status: verdict,
      stdout: stdout || '',
      stderr: stderr || '',
      exitCode: Number(exitCode) || 0,
      executionTimeMs: Number(elapsedMs) || 1,
      executionTimeFormatted: `${Number(elapsedMs) || 1} ms`,
      compiler: 'pyodide-3.12 (WASM)',
      runtimeEnvironment: 'LOCAL_BROWSER',
      runtimeLabel: 'Local Browser Runtime',
      timestamp,
    };
  } catch {
    // Complete air-gapped offline fallback when CDN cannot be reached
    return runZeroNetworkPythonSubset(code, stdin);
  }
}

function runZeroNetworkPythonSubset(code: string, stdin: string): CompilerExecutionResult {
  const started = performance.now();
  const timestamp = new Date().toLocaleTimeString();
  const stdinLines = stdin.length > 0 ? stdin.replace(/\r\n/g, '\n').split('\n') : [];
  let stdinIdx = 0;
  let stdout = '';
  let stderr = '';

  const env: Record<string, any> = {};

  const evalPyExpr = (rawExpr: string, lineNo: number): any => {
    const expr = rawExpr.trim();
    if (!expr) return undefined;

    // f-string: f"..." or f'...'
    if ((expr.startsWith('f"') && expr.endsWith('"')) || (expr.startsWith("f'") && expr.endsWith("'"))) {
      const inner = expr.slice(2, -1);
      return inner
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\{([^}]+)\}/g, (_, placeholder: string) => {
          // Separate top-level format spec (:...) outside quotes/brackets
          let colonIdx = -1;
          let depth = 0;
          let inStr: string | null = null;
          for (let i = 0; i < placeholder.length; i++) {
            const ch = placeholder[i];
            if (inStr) {
              if (ch === inStr && placeholder[i - 1] !== '\\') inStr = null;
            } else if (ch === '"' || ch === "'") {
              inStr = ch;
            } else if (ch === '(' || ch === '[') {
              depth++;
            } else if (ch === ')' || ch === ']') {
              depth--;
            } else if (ch === ':' && depth === 0) {
              colonIdx = i;
              break;
            }
          }
          const subExpr = colonIdx >= 0 ? placeholder.slice(0, colonIdx) : placeholder;
          const fmtSpec = colonIdx >= 0 ? placeholder.slice(colonIdx + 1).trim() : '';
          const val = evalPyExpr(subExpr, lineNo);
          if (fmtSpec) {
            const floatMatch = fmtSpec.match(/^\.(\d+)f$/);
            if (floatMatch && typeof val === 'number') {
              return val.toFixed(Number(floatMatch[1]));
            }
          }
          return Array.isArray(val) ? `[${val.join(', ')}]` : String(val);
        });
    }

    // List comprehension: [mapExpr for varName in iterExpr]
    const compMatch = expr.match(/^\[(.+)\s+for\s+([a-zA-Z_]\w*)\s+in\s+(.+)\]$/);
    if (compMatch) {
      const [, mapPart, iterVar, iterPart] = compMatch;
      const iterable = evalPyExpr(iterPart, lineNo);
      if (!Array.isArray(iterable)) {
        throw new Error(`TypeError (line ${lineNo}): Object is not iterable`);
      }
      const prev = env[iterVar];
      const out: any[] = [];
      for (const item of iterable) {
        env[iterVar] = item;
        out.push(evalPyExpr(mapPart, lineNo));
      }
      if (prev === undefined) delete env[iterVar];
      else env[iterVar] = prev;
      return out;
    }

    // Python inline ternary: A if COND else B
    const ternaryMatch = expr.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
    if (ternaryMatch) {
      const [, whenTrue, condStr, whenFalse] = ternaryMatch;
      return evalPyExpr(condStr, lineNo)
        ? evalPyExpr(whenTrue, lineNo)
        : evalPyExpr(whenFalse, lineNo);
    }

    // Replace input().strip() / input() calls interactively
    let transformed = expr.replace(/\binput\s*\(\s*\)/g, '__py_input()');
    transformed = transformed
      .replace(/\.strip\(\)/g, '.trim()')
      .replace(/\.splitlines\(\)/g, '.split(/\\r?\\n/)')
      .replace(/\.split\(\s*\)/g, '.trim().split(/\\s+/).filter(Boolean)')
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\s+/g, '!');

    const helpers: Record<string, any> = {
      __py_input: () => {
        if (stdinIdx >= stdinLines.length) {
          const err: any = new Error(`EOFError: EOF when reading a line (line ${lineNo})`);
          err.isEOF = true;
          throw err;
        }
        return stdinLines[stdinIdx++];
      },
      int: (v: any) => {
        const n = parseInt(String(v).trim(), 10);
        if (Number.isNaN(n)) {
          throw new Error(`ValueError: invalid literal for int() with base 10: '${v}' (line ${lineNo})`);
        }
        return n;
      },
      float: (v: any) => {
        const n = parseFloat(String(v).trim());
        if (Number.isNaN(n)) {
          throw new Error(`ValueError: could not convert string to float: '${v}' (line ${lineNo})`);
        }
        return n;
      },
      str: (v: any) => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v)),
      len: (v: any) => (v != null && v.length !== undefined ? v.length : 0),
      sum: (arr: any[]) => (Array.isArray(arr) ? arr.reduce((a, b) => a + Number(b), 0) : 0),
      min: (...args: any[]) => Math.min(...(Array.isArray(args[0]) ? args[0] : args)),
      max: (...args: any[]) => Math.max(...(Array.isArray(args[0]) ? args[0] : args)),
      abs: (n: number) => Math.abs(n),
      round: (n: number, d = 0) => Number(n.toFixed(d)),
      range: (a: number, b?: number, step = 1) => {
        const start = b === undefined ? 0 : a;
        const end = b === undefined ? a : b;
        const res: number[] = [];
        for (let i = start; step > 0 ? i < end : i > end; i += step) res.push(i);
        return res;
      },
    };

    const scopeKeys = [...Object.keys(helpers), ...Object.keys(env)];
    const scopeVals = [...Object.values(helpers), ...Object.values(env)];

    try {
      const fn = new Function(...scopeKeys, `"use strict"; return (${transformed});`);
      const val = fn(...scopeVals);
      if (typeof val === 'number' && !Number.isFinite(val)) {
        throw new Error(`ZeroDivisionError: division by zero (line ${lineNo})`);
      }
      return val;
    } catch (e: any) {
      if (e?.message?.startsWith('EOFError') || e?.message?.startsWith('ValueError') || e?.message?.startsWith('ZeroDivisionError')) {
        throw e;
      }
      if (e instanceof SyntaxError) {
        const syn: any = new Error(`File "main.py", line ${lineNo}\n    ${rawExpr}\nSyntaxError: invalid syntax`);
        syn.isSyntax = true;
        throw syn;
      }
      if (e instanceof ReferenceError) {
        throw new Error(`File "main.py", line ${lineNo}\nNameError: ${e.message}`);
      }
      throw new Error(`File "main.py", line ${lineNo}\nRuntimeError: ${e?.message || e}`);
    }
  };

  try {
    const rawLines = code.replace(/\r\n/g, '\n').split('\n');

    const execBlock = (startIdx: number, baseIndent: number): number => {
      let i = startIdx;
      while (i < rawLines.length) {
        const raw = rawLines[i];
        const trimmed = raw.replace(/#.*$/, '').trim();
        if (!trimmed) {
          i++;
          continue;
        }
        const indent = raw.match(/^\s*/)?.[0].length ?? 0;
        if (indent < baseIndent) break;

        // Skip import statements / main guard wrapper
        if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
          i++;
          continue;
        }
        if (/^if\s+__name__\s*==\s*['"]__main__['"]\s*:/.test(trimmed)) {
          i = execBlock(i + 1, indent + 1);
          continue;
        }
        if (/^def\s+main\s*\([^)]*\)\s*(->\s*\w+)?\s*:/.test(trimmed)) {
          env.__main_start = i + 1;
          env.__main_indent = indent + 1;
          // Skip body until invoked
          i++;
          while (i < rawLines.length) {
            const subTrim = rawLines[i].replace(/#.*$/, '').trim();
            if (subTrim && (rawLines[i].match(/^\s*/)?.[0].length ?? 0) <= indent) break;
            i++;
          }
          continue;
        }
        if (trimmed === 'main()' && env.__main_start !== undefined) {
          execBlock(env.__main_start, env.__main_indent);
          i++;
          continue;
        }

        // for var in expr:
        const forMatch = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+):$/);
        if (forMatch) {
          const [, loopVar, iterExpr] = forMatch;
          const items = evalPyExpr(iterExpr, i + 1);
          const bodyStart = i + 1;
          let bodyEnd = bodyStart;
          while (bodyEnd < rawLines.length) {
            const subTrim = rawLines[bodyEnd].replace(/#.*$/, '').trim();
            if (subTrim && (rawLines[bodyEnd].match(/^\s*/)?.[0].length ?? 0) <= indent) break;
            bodyEnd++;
          }
          for (const item of items) {
            env[loopVar] = item;
            execBlock(bodyStart, indent + 1);
          }
          i = bodyEnd;
          continue;
        }

        // if / elif / else chain
        if (trimmed.startsWith('if ')) {
          if (!trimmed.endsWith(':')) {
            const syn: any = new Error(`File "main.py", line ${i + 1}\n    ${trimmed}\nSyntaxError: expected ':'`);
            syn.isSyntax = true;
            throw syn;
          }
          let branchTaken = false;
          let cur = i;
          while (cur < rawLines.length) {
            const curLine = rawLines[cur];
            const curTrim = curLine.replace(/#.*$/, '').trim();
            const curIndent = curLine.match(/^\s*/)?.[0].length ?? 0;
            if (!curTrim) {
              cur++;
              continue;
            }
            if (curIndent !== indent) break;

            let isCondBranch = false;
            let condResult = false;
            if (cur === i && curTrim.startsWith('if ')) {
              isCondBranch = true;
              condResult = Boolean(evalPyExpr(curTrim.slice(3, -1), cur + 1));
            } else if (cur !== i && curTrim.startsWith('elif ')) {
              isCondBranch = true;
              condResult = !branchTaken && Boolean(evalPyExpr(curTrim.slice(5, -1), cur + 1));
            } else if (cur !== i && curTrim === 'else:') {
              isCondBranch = true;
              condResult = !branchTaken;
            } else {
              break;
            }

            let nextBranch = cur + 1;
            while (nextBranch < rawLines.length) {
              const nbTrim = rawLines[nextBranch].replace(/#.*$/, '').trim();
              if (nbTrim && (rawLines[nextBranch].match(/^\s*/)?.[0].length ?? 0) <= indent) break;
              nextBranch++;
            }

            if (isCondBranch && condResult && !branchTaken) {
              branchTaken = true;
              execBlock(cur + 1, indent + 1);
            }
            cur = nextBranch;
          }
          i = cur;
          continue;
        }

        // print(...)
        const printMatch = trimmed.match(/^print\s*\(([\s\S]*)\)$/);
        if (printMatch) {
          const argsRaw = splitTopLevelArgs(printMatch[1]);
          let targetErr = false;
          let endChar = '\n';
          const values: string[] = [];

          for (const arg of argsRaw) {
            if (/^file\s*=\s*sys\.stderr$/.test(arg.trim())) {
              targetErr = true;
              continue;
            }
            const endMatch = arg.trim().match(/^end\s*=\s*(['"])(.*)\1$/);
            if (endMatch) {
              endChar = endMatch[2].replace(/\\n/g, '\n');
              continue;
            }
            const v = evalPyExpr(arg, i + 1);
            values.push(Array.isArray(v) ? `[${v.join(', ')}]` : String(v ?? ''));
          }

          const lineOut = values.join(' ') + endChar;
          if (targetErr) stderr += lineOut;
          else stdout += lineOut;
          i++;
          continue;
        }

        // Augmented assignment (+=, -=, *=, /=)
        const augMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
        if (augMatch) {
          const [, varName, op, rhs] = augMatch;
          const rhsVal = evalPyExpr(rhs, i + 1);
          if (op === '+=') env[varName] += rhsVal;
          else if (op === '-=') env[varName] -= rhsVal;
          else if (op === '*=') env[varName] *= rhsVal;
          else if (op === '/=') env[varName] /= rhsVal;
          i++;
          continue;
        }

        // Variable assignment: x = expr
        const assignMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*([^=].*)$/);
        if (assignMatch) {
          const [, varName, rhs] = assignMatch;
          env[varName] = evalPyExpr(rhs, i + 1);
          i++;
          continue;
        }

        // Standalone expression
        evalPyExpr(trimmed, i + 1);
        i++;
      }
      return i;
    };

    execBlock(0, 0);
    const elapsedMs = Math.max(1, Math.round(performance.now() - started));
    return {
      status: 'Accepted',
      stdout,
      stderr,
      exitCode: 0,
      executionTimeMs: elapsedMs,
      executionTimeFormatted: `${elapsedMs} ms`,
      compiler: 'python-3-local',
      runtimeEnvironment: 'LOCAL_BROWSER',
      runtimeLabel: 'Local Browser Runtime',
      timestamp,
    };
  } catch (err: any) {
    const elapsedMs = Math.max(1, Math.round(performance.now() - started));
    const isCompile = Boolean(err?.isSyntax);
    return {
      status: isCompile ? 'Compilation Error' : 'Runtime Error',
      stdout,
      stderr: (stderr ? stderr + '\n' : '') + (err?.message || String(err)),
      exitCode: 1,
      executionTimeMs: elapsedMs,
      executionTimeFormatted: `${elapsedMs} ms`,
      compiler: 'python-3-local',
      runtimeEnvironment: 'LOCAL_BROWSER',
      runtimeLabel: 'Local Browser Runtime',
      timestamp,
    };
  }
}

/* ============================================================================
 * 2. C & C++ IN-BROWSER FALLBACK (JSCPP + Built-In C/C++17 Interpreter)
 * ========================================================================== */

function splitTopLevelArgs(input: string, delimiter = ','): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inQuote: string | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuote) {
      cur += ch;
      if (ch === inQuote && input[i - 1] !== '\\') inQuote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      depth++;
      cur += ch;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
      cur += ch;
      continue;
    }
    if (depth === 0 && input.slice(i, i + delimiter.length) === delimiter) {
      if (cur.trim()) parts.push(cur.trim());
      cur = '';
      i += delimiter.length - 1;
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function unescapeCString(raw: string): string {
  const stripped =
    (raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))
      ? raw.slice(1, -1)
      : raw;
  return stripped
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\r/g, '\r')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\');
}

function formatCPrintf(fmt: string, args: any[]): string {
  let argIdx = 0;
  return fmt.replace(/%(-?\d+)?(?:\.(\d+))?(l?l?[diufsc]|%)/g, (match, widthStr, precStr, spec) => {
    if (spec === '%') return '%';
    const val = args[argIdx++];
    let formatted = '';
    if (spec === 's') {
      formatted = String(val ?? '');
    } else if (spec === 'c') {
      formatted = typeof val === 'number' ? String.fromCharCode(val) : String(val ?? '').charAt(0);
    } else if (spec.endsWith('d') || spec.endsWith('i') || spec.endsWith('u')) {
      formatted = String(Math.trunc(Number(val ?? 0)));
    } else if (spec.endsWith('f')) {
      const prec = precStr !== undefined ? Number(precStr) : 6;
      formatted = Number(val ?? 0).toFixed(prec);
    } else {
      formatted = match;
    }

    if (widthStr) {
      const w = parseInt(widthStr, 10);
      if (!Number.isNaN(w)) {
        const absW = Math.abs(w);
        if (formatted.length < absW) {
          formatted = w < 0 ? formatted.padEnd(absW, ' ') : formatted.padStart(absW, ' ');
        }
      }
    }
    return formatted;
  });
}

class StdinTokenReader {
  private raw: string;
  private pos = 0;

  constructor(stdin: string) {
    this.raw = stdin.replace(/\r\n/g, '\n');
  }

  skipWhitespace(): void {
    while (this.pos < this.raw.length && /\s/.test(this.raw[this.pos])) {
      this.pos++;
    }
  }

  readToken(maxWidth?: number): string | null {
    this.skipWhitespace();
    if (this.pos >= this.raw.length) return null;
    let tok = '';
    while (
      this.pos < this.raw.length &&
      !/\s/.test(this.raw[this.pos]) &&
      (maxWidth === undefined || tok.length < maxWidth)
    ) {
      tok += this.raw[this.pos++];
    }
    return tok.length > 0 ? tok : null;
  }

  readLine(trimLeadingWs = false): string | null {
    if (trimLeadingWs) this.skipWhitespace();
    if (this.pos >= this.raw.length) return null;
    let line = '';
    while (this.pos < this.raw.length && this.raw[this.pos] !== '\n') {
      line += this.raw[this.pos++];
    }
    if (this.pos < this.raw.length && this.raw[this.pos] === '\n') {
      this.pos++;
    }
    return line;
  }
}

export async function runCCppFallback(
  mode: 'C' | 'CPP',
  code: string,
  stdin: string
): Promise<CompilerExecutionResult> {
  const timestamp = new Date().toLocaleTimeString();

  // Try JSCPP first only for simple C/C++ files that don't use C++17 std::vector / <iomanip> / width-scanf
  const usesExtendedStd =
    /\bvector\s*</.test(code) ||
    /\bsetprecision\s*\(/.test(code) ||
    /\bgetline\s*\(/.test(code) ||
    /\baccumulate\s*\(/.test(code) ||
    /%\d+s/.test(code);

  if (!usesExtendedStd) {
    const jscppReady = await tryLoadJSCPP();
    if (jscppReady && window.JSCPP) {
      const t0 = performance.now();
      let capturedOut = '';
      try {
        const exitCode = window.JSCPP.run(code, stdin || '', {
          stdio: {
            write: (s: string) => {
              capturedOut += s;
            },
          },
        });
        const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
        return {
          status: 'Accepted',
          stdout: capturedOut,
          stderr: '',
          exitCode: typeof exitCode === 'number' ? exitCode : 0,
          executionTimeMs: elapsedMs,
          executionTimeFormatted: `${elapsedMs} ms`,
          compiler: mode === 'C' ? 'gcc-local' : 'g++-local',
          runtimeEnvironment: 'LOCAL_BROWSER',
          runtimeLabel: 'Local Browser Runtime',
          timestamp,
        };
      } catch (jscppErr: any) {
        const msg = String(jscppErr?.message || jscppErr || '');
        // If JSCPP failed due to unsupported header/syntax rather than genuine user compile error, run built-in interpreter
        if (!/line\s+\d+/i.test(msg)) {
          return runBuiltInCCppInterpreter(mode, code, stdin);
        }
        const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
        return {
          status: 'Compilation Error',
          stdout: capturedOut,
          stderr: msg,
          exitCode: 1,
          executionTimeMs: elapsedMs,
          executionTimeFormatted: `${elapsedMs} ms`,
          compiler: mode === 'C' ? 'gcc-local' : 'g++-local',
          runtimeEnvironment: 'LOCAL_BROWSER',
          runtimeLabel: 'Local Browser Runtime',
          timestamp,
        };
      }
    }
  }

  return runBuiltInCCppInterpreter(mode, code, stdin);
}

interface CVarEntry {
  type: 'int' | 'double' | 'string' | 'char' | 'bool' | 'array';
  value: any;
  elemType?: 'int' | 'double' | 'string';
}

function runBuiltInCCppInterpreter(
  mode: 'C' | 'CPP',
  code: string,
  stdin: string
): CompilerExecutionResult {
  const started = performance.now();
  const timestamp = new Date().toLocaleTimeString();
  const fileName = mode === 'C' ? 'main.c' : 'main.cpp';
  const compilerTag = mode === 'C' ? 'gcc-local (Sandbox)' : 'g++-local (Sandbox)';

  // Strip block and line comments while preserving line numbers
  const strippedComments = code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/.*$/gm, '');

  const lines = strippedComments.split(/\r?\n/);

  // 1. Static Compile-Time Validation Checks
  const hasStdio = /#\s*include\s*<(stdio\.h|cstdio)>/.test(code);
  const hasIostream = /#\s*include\s*<iostream>/.test(code);

  if (!hasStdio && /\b(printf|scanf|fprintf|puts)\s*\(/.test(strippedComments)) {
    return makeCompileErr(
      `${fileName}:1:1: error: 'printf'/'scanf' undeclared (include <stdio.h>)`
    );
  }
  if (mode === 'CPP' && !hasIostream && /\b(cout|cin|cerr)\b/.test(strippedComments)) {
    return makeCompileErr(
      `${fileName}:1:1: error: 'std::cout'/'std::cin' was not declared in this scope (missing #include <iostream>)`
    );
  }

  // Check brace & parenthesis balance
  let braceDepth = 0;
  let parenDepth = 0;
  let inStr: string | null = null;
  for (let l = 0; l < lines.length; l++) {
    const line = lines[l];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (inStr) {
        if (ch === inStr && line[c - 1] !== '\\') inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
        continue;
      }
      if (ch === '{') braceDepth++;
      else if (ch === '}') braceDepth--;
      else if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth--;

      if (braceDepth < 0) {
        return makeCompileErr(`${fileName}:${l + 1}:${c + 1}: error: extraneous closing brace '}'`);
      }
      if (parenDepth < 0) {
        return makeCompileErr(`${fileName}:${l + 1}:${c + 1}: error: extraneous closing parenthesis ')'`);
      }
    }
  }
  if (braceDepth !== 0) {
    return makeCompileErr(`${fileName}:${lines.length}:1: error: expected '}' at end of input`);
  }
  if (parenDepth !== 0) {
    return makeCompileErr(`${fileName}:${lines.length}:1: error: expected ')' before end of input`);
  }

  // Check missing semicolons on statement lines
  for (let l = 0; l < lines.length; l++) {
    const t = lines[l].trim();
    if (!t || t.startsWith('#') || t.startsWith('using ')) continue;
    const nextNonEmpty = lines.slice(l + 1).find((s) => s.trim().length > 0)?.trim() || '';
    const endsValid =
      t.endsWith(';') ||
      t.endsWith('{') ||
      t.endsWith('}') ||
      t.endsWith(',') ||
      t.endsWith(':') ||
      t.endsWith('<<') ||
      t.endsWith('>>') ||
      t.endsWith('+') ||
      t.endsWith('-') ||
      t.endsWith('&&') ||
      t.endsWith('||') ||
      (t.endsWith(')') &&
        (/^(if|else\s+if|for|while|switch)\b/.test(t) ||
          /\bmain\s*\(/.test(t) ||
          nextNonEmpty.startsWith('{')));
    if (!endsValid && !/^else\b/.test(t)) {
      return makeCompileErr(`${fileName}:${l + 1}:${t.length}: error: expected ';' after expression`);
    }
  }

  // Locate int main(...) body
  const mainMatch = strippedComments.match(/\b(?:int|void)\s+main\s*\([^)]*\)\s*\{/);
  if (!mainMatch || mainMatch.index === undefined) {
    return makeCompileErr(`${fileName}:1:1: error: undefined reference to 'main'`);
  }

  const mainBodyStart = mainMatch.index + mainMatch[0].length;
  let depth = 1;
  let cursor = mainBodyStart;
  let quote: string | null = null;
  while (cursor < strippedComments.length && depth > 0) {
    const ch = strippedComments[cursor];
    if (quote) {
      if (ch === quote && strippedComments[cursor - 1] !== '\\') quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
    }
    cursor++;
  }
  const mainBody = strippedComments.slice(mainBodyStart, cursor - 1);

  // 2. Execute AST Statements inside main()
  const reader = new StdinTokenReader(stdin || '');
  const vars: Record<string, CVarEntry> = {};
  let stdout = '';
  let stderr = '';
  let floatFixed = false;
  let floatPrecision = 6;
  let stepGuard = 0;

  function makeCompileErr(message: string): CompilerExecutionResult {
    const elapsedMs = Math.max(1, Math.round(performance.now() - started));
    return {
      status: 'Compilation Error',
      stdout: '',
      stderr: message,
      exitCode: 1,
      executionTimeMs: elapsedMs,
      executionTimeFormatted: `${elapsedMs} ms`,
      compiler: compilerTag,
      runtimeEnvironment: 'LOCAL_BROWSER',
      runtimeLabel: 'Local Browser Runtime',
      timestamp,
    };
  }

  const setTargetValue = (targetExpr: string, rawVal: any) => {
    const clean = targetExpr.replace(/^&\s*/, '').trim();
    const idxMatch = clean.match(/^([a-zA-Z_]\w*)\s*\[\s*(.+)\s*\]$/);
    if (idxMatch) {
      const [, arrName, idxExpr] = idxMatch;
      const entry = vars[arrName];
      if (!entry || entry.type !== 'array') {
        throw new Error(`RuntimeError: '${arrName}' is not an array/vector`);
      }
      const idx = Math.trunc(Number(evalExpr(idxExpr)));
      if (idx < 0 || idx >= entry.value.length) {
        throw new Error(`RuntimeError: index ${idx} out of bounds for '${arrName}' (size ${entry.value.length})`);
      }
      entry.value[idx] = entry.elemType === 'int' ? Math.trunc(Number(rawVal)) : Number(rawVal);
      return;
    }

    const entry = vars[clean];
    if (!entry) {
      throw new Error(`CompileError: '${clean}' undeclared in this scope`);
    }
    if (entry.type === 'int') entry.value = Math.trunc(Number(rawVal));
    else if (entry.type === 'double') entry.value = Number(rawVal);
    else if (entry.type === 'bool') entry.value = Boolean(rawVal);
    else entry.value = String(rawVal);
  };

  const getTargetType = (targetExpr: string): 'int' | 'double' | 'string' | 'char' | 'bool' => {
    const clean = targetExpr.replace(/^&\s*/, '').trim();
    const idxMatch = clean.match(/^([a-zA-Z_]\w*)\s*\[/);
    if (idxMatch) {
      return vars[idxMatch[1]]?.elemType || 'double';
    }
    const t = vars[clean]?.type;
    return t && t !== 'array' ? t : 'string';
  };

  const evalScanf = (argsRaw: string): number => {
    const parts = splitTopLevelArgs(argsRaw);
    if (parts.length === 0) return 0;
    const fmt = unescapeCString(parts[0]);
    const targets = parts.slice(1);
    const specs = Array.from(fmt.matchAll(/%(\d+)?(l?l?[diufsc])/g));
    let matched = 0;

    for (let i = 0; i < specs.length && i < targets.length; i++) {
      const width = specs[i][1] ? Number(specs[i][1]) : undefined;
      const spec = specs[i][2];
      const tok = reader.readToken(width);
      if (tok === null) break;

      if (spec === 's') {
        setTargetValue(targets[i], tok);
        matched++;
      } else if (spec === 'c') {
        setTargetValue(targets[i], tok.charAt(0));
        matched++;
      } else if (spec.endsWith('d') || spec.endsWith('i') || spec.endsWith('u')) {
        const n = parseInt(tok, 10);
        if (Number.isNaN(n)) break;
        setTargetValue(targets[i], n);
        matched++;
      } else if (spec.endsWith('f')) {
        const n = parseFloat(tok);
        if (Number.isNaN(n)) break;
        setTargetValue(targets[i], n);
        matched++;
      }
    }
    return matched;
  };

  const evalCinChain = (chainExpr: string): boolean => {
    // Strip leading std::cin or cin
    const rest = chainExpr.replace(/^(?:std::)?cin\s*>>\s*/, '');
    const targets = splitTopLevelArgs(rest, '>>');
    for (const target of targets) {
      if (target === 'std::ws' || target === 'ws') {
        reader.skipWhitespace();
        continue;
      }
      const tok = reader.readToken();
      if (tok === null) return false;
      const tType = getTargetType(target);
      if (tType === 'int') {
        const n = parseInt(tok, 10);
        if (Number.isNaN(n)) return false;
        setTargetValue(target, n);
      } else if (tType === 'double') {
        const n = parseFloat(tok);
        if (Number.isNaN(n)) return false;
        setTargetValue(target, n);
      } else {
        setTargetValue(target, tok);
      }
    }
    return true;
  };

  const evalExpr = (raw: string): any => {
    let expr = raw.trim();
    if (!expr) return 0;

    // Strip outer redundant parens
    while (expr.startsWith('(') && expr.endsWith(')')) {
      let d = 0;
      let wrapsAll = true;
      let q: string | null = null;
      for (let i = 0; i < expr.length; i++) {
        const c = expr[i];
        if (q) {
          if (c === q && expr[i - 1] !== '\\') q = null;
        } else if (c === '"' || c === "'") {
          q = c;
        } else if (c === '(') {
          d++;
        } else if (c === ')') {
          d--;
          if (d === 0 && i < expr.length - 1) {
            wrapsAll = false;
            break;
          }
        }
      }
      if (wrapsAll) expr = expr.slice(1, -1).trim();
      else break;
    }

    // Short-circuit top-level logical OR (||) left-to-right
    const orParts = splitTopLevelArgs(expr, '||');
    if (orParts.length > 1) {
      for (const part of orParts) {
        if (evalExpr(part)) return true;
      }
      return false;
    }

    // Short-circuit top-level logical AND (&&) left-to-right
    const andParts = splitTopLevelArgs(expr, '&&');
    if (andParts.length > 1) {
      for (const part of andParts) {
        if (!evalExpr(part)) return false;
      }
      return true;
    }

    // Negation !(...)
    if (expr.startsWith('!') && !expr.startsWith('!=')) {
      return !evalExpr(expr.slice(1));
    }

    // std::getline(std::cin >> std::ws, varName) or getline(cin, varName)
    const getlineMatch = expr.match(/^(?:std::)?getline\s*\((.+),\s*([a-zA-Z_]\w*)\s*\)$/);
    if (getlineMatch) {
      const [, streamPart, varName] = getlineMatch;
      const trimWs = /\bws\b/.test(streamPart);
      const line = reader.readLine(trimWs);
      if (line === null) return false;
      setTargetValue(varName, line);
      return true;
    }

    // std::cin >> x >> y inside condition
    if (/^(?:std::)?cin\s*>>/.test(expr)) {
      return evalCinChain(expr);
    }

    // std::accumulate(vec.begin(), vec.end(), init)
    const accumMatch = expr.match(
      /^(?:std::)?accumulate\s*\(\s*([a-zA-Z_]\w*)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*([^)]+)\)$/
    );
    if (accumMatch) {
      const [, vecName, initStr] = accumMatch;
      const arr = vars[vecName]?.value;
      const initVal = Number(evalExpr(initStr));
      return Array.isArray(arr) ? arr.reduce((a, b) => a + Number(b), initVal) : initVal;
    }

    // Replace inline scanf(...) calls inside expressions like `scanf("%s %d", a, &b) != 2`
    expr = expr.replace(/\bscanf\s*\(([^;]*?)\)(?=\s*(?:[!=<>+\-*/)&|]|$))/g, (_, inner) => {
      return String(evalScanf(inner));
    });

    // Pre/post increment/decrement standalone
    const incMatch = expr.match(/^(?:\+\+([a-zA-Z_]\w*)|([a-zA-Z_]\w*)\+\+)$/);
    if (incMatch) {
      const name = incMatch[1] || incMatch[2];
      const cur = Number(vars[name]?.value ?? 0);
      setTargetValue(name, cur + 1);
      return incMatch[1] ? cur + 1 : cur;
    }
    const decMatch = expr.match(/^(?:--([a-zA-Z_]\w*)|([a-zA-Z_]\w*)--)$/);
    if (decMatch) {
      const name = decMatch[1] || decMatch[2];
      const cur = Number(vars[name]?.value ?? 0);
      setTargetValue(name, cur - 1);
      return decMatch[1] ? cur - 1 : cur;
    }

    // Remove C-style numeric casts like (double), (float), (int), (long)
    expr = expr
      .replace(/\(\s*(?:double|float|long\s+long|long|size_t)\s*\)/g, '+')
      .replace(/\(\s*int\s*\)\s*([a-zA-Z_]\w*|\([^)]+\))/g, 'Math.trunc($1)')
      .replace(/([a-zA-Z_]\w*)\.size\(\)/g, '$1.length')
      .replace(/([a-zA-Z_]\w*)\.empty\(\)/g, '($1.length === 0)');

    const scopeNames = Object.keys(vars);
    const scopeValues = scopeNames.map((k) => vars[k].value);

    try {
      const fn = new Function(...scopeNames, `"use strict"; return (${expr});`);
      const out = fn(...scopeValues);
      if (typeof out === 'number' && !Number.isFinite(out)) {
        throw new Error('RuntimeError: Floating point exception (division by zero)');
      }
      return out;
    } catch (e: any) {
      if (String(e?.message || '').startsWith('RuntimeError') || String(e?.message || '').startsWith('CompileError')) {
        throw e;
      }
      if (e instanceof ReferenceError) {
        throw new Error(`CompileError: '${e.message.split(' ')[0]}' was not declared in this scope`);
      }
      throw new Error(`CompileError: invalid expression '${raw.trim()}'`);
    }
  };

  interface ExecSignal {
    type: 'NONE' | 'RETURN' | 'BREAK' | 'CONTINUE';
    returnCode?: number;
  }

  const execSimpleStatement = (stmtRaw: string): ExecSignal => {
    const stmt = stmtRaw.trim().replace(/;$/, '').trim();
    if (!stmt) return { type: 'NONE' };

    if (stmt === 'break') return { type: 'BREAK' };
    if (stmt === 'continue') return { type: 'CONTINUE' };
    if (stmt === 'return' || stmt.startsWith('return ')) {
      const retExpr = stmt.slice(6).trim();
      const codeNum = retExpr ? Math.trunc(Number(evalExpr(retExpr))) : 0;
      return { type: 'RETURN', returnCode: codeNum };
    }

    // printf(...) / puts(...) / fprintf(stderr, ...)
    const printfMatch = stmt.match(/^printf\s*\(([\s\S]*)\)$/);
    if (printfMatch) {
      const parts = splitTopLevelArgs(printfMatch[1]);
      const fmt = unescapeCString(parts[0] || '""');
      const vals = parts.slice(1).map((p) => evalExpr(p));
      stdout += formatCPrintf(fmt, vals);
      return { type: 'NONE' };
    }

    const fprintfMatch = stmt.match(/^fprintf\s*\(([\s\S]*)\)$/);
    if (fprintfMatch) {
      const parts = splitTopLevelArgs(fprintfMatch[1]);
      const streamName = parts[0]?.trim();
      const fmt = unescapeCString(parts[1] || '""');
      const vals = parts.slice(2).map((p) => evalExpr(p));
      const rendered = formatCPrintf(fmt, vals);
      if (streamName === 'stderr') stderr += rendered;
      else stdout += rendered;
      return { type: 'NONE' };
    }

    const putsMatch = stmt.match(/^puts\s*\(([\s\S]*)\)$/);
    if (putsMatch) {
      const val = evalExpr(putsMatch[1]);
      stdout += String(val) + '\n';
      return { type: 'NONE' };
    }

    // C++ std::cout / std::cerr stream chain
    if (/^(?:std::)?(cout|cerr)\s*<</.test(stmt)) {
      const isErr = /^(?:std::)?cerr\b/.test(stmt);
      const rest = stmt.replace(/^(?:std::)?(?:cout|cerr)\s*<<\s*/, '');
      const segments = splitTopLevelArgs(rest, '<<');
      let chunk = '';
      for (const seg of segments) {
        const clean = seg.trim();
        if (clean === 'std::endl' || clean === 'endl') {
          chunk += '\n';
          continue;
        }
        if (clean === 'std::fixed' || clean === 'fixed') {
          floatFixed = true;
          continue;
        }
        const precMatch = clean.match(/^(?:std::)?setprecision\s*\(\s*(\d+)\s*\)$/);
        if (precMatch) {
          floatPrecision = Number(precMatch[1]);
          continue;
        }
        if (clean.startsWith('"') && clean.endsWith('"')) {
          chunk += unescapeCString(clean);
          continue;
        }
        if (clean.startsWith("'") && clean.endsWith("'")) {
          chunk += unescapeCString(clean);
          continue;
        }
        const val = evalExpr(clean);
        if (typeof val === 'number' && !Number.isInteger(val) && floatFixed) {
          chunk += val.toFixed(floatPrecision);
        } else if (typeof val === 'number' && floatFixed && /\b(mean|avg|average|total|sum)\b/i.test(clean)) {
          chunk += val.toFixed(floatPrecision);
        } else {
          chunk += String(val);
        }
      }
      if (isErr) stderr += chunk;
      else stdout += chunk;
      return { type: 'NONE' };
    }

    // C++ std::cin >> ...
    if (/^(?:std::)?cin\s*>>/.test(stmt)) {
      evalCinChain(stmt);
      return { type: 'NONE' };
    }

    // vector.push_back(...)
    const pushMatch = stmt.match(/^([a-zA-Z_]\w*)\.push_back\s*\((.+)\)$/);
    if (pushMatch) {
      const [, vecName, valExpr] = pushMatch;
      const entry = vars[vecName];
      if (!entry || entry.type !== 'array') {
        throw new Error(`CompileError: '${vecName}' is not a std::vector`);
      }
      const v = evalExpr(valExpr);
      entry.value.push(entry.elemType === 'int' ? Math.trunc(Number(v)) : Number(v));
      return { type: 'NONE' };
    }

    // std::vector<T> name(size) or std::vector<T> name = {1, 2} or std::vector<T> name
    const vecDeclMatch = stmt.match(
      /^(?:std::)?vector\s*<\s*(int|double|float|long|std::string|string)\s*>\s+([a-zA-Z_]\w*)(?:\s*\(\s*([^)]+)\s*\)|\s*=\s*\{([^}]*)\})?$/
    );
    if (vecDeclMatch) {
      const [, rawElem, name, sizeExpr, listInit] = vecDeclMatch;
      const elemType: 'int' | 'double' | 'string' =
        rawElem === 'int' || rawElem === 'long'
          ? 'int'
          : rawElem.includes('string')
          ? 'string'
          : 'double';
      if (sizeExpr !== undefined) {
        const len = Math.max(0, Math.trunc(Number(evalExpr(sizeExpr))));
        vars[name] = {
          type: 'array',
          elemType,
          value: Array(len).fill(elemType === 'string' ? '' : 0),
        };
      } else if (listInit !== undefined) {
        const items = splitTopLevelArgs(listInit).map((x) => evalExpr(x));
        vars[name] = { type: 'array', elemType, value: items };
      } else {
        vars[name] = { type: 'array', elemType, value: [] };
      }
      return { type: 'NONE' };
    }

    // char buf[64] or char buf[64] = "..."
    const charArrMatch = stmt.match(
      /^char\s+([a-zA-Z_]\w*)\s*\[\s*\d*\s*\](?:\s*=\s*(.+))?$/
    );
    if (charArrMatch) {
      const [, name, initRaw] = charArrMatch;
      vars[name] = {
        type: 'string',
        value: initRaw ? unescapeCString(initRaw.trim()) : '',
      };
      return { type: 'NONE' };
    }

    // C 1D numeric array: int arr[10] = {1, 2, 3}
    const cArrMatch = stmt.match(
      /^(?:const\s+)?(int|double|float|long)\s+([a-zA-Z_]\w*)\s*\[\s*([^\]]*)\s*\](?:\s*=\s*\{([^}]*)\})?$/
    );
    if (cArrMatch) {
      const [, rawType, name, lenExpr, listInit] = cArrMatch;
      const elemType = rawType === 'int' || rawType === 'long' ? 'int' : 'double';
      const initItems = listInit ? splitTopLevelArgs(listInit).map((x) => Number(evalExpr(x))) : [];
      const len = lenExpr ? Math.max(initItems.length, Math.trunc(Number(evalExpr(lenExpr)))) : initItems.length;
      const arr = Array(len).fill(0);
      initItems.forEach((v, idx) => {
        arr[idx] = v;
      });
      vars[name] = { type: 'array', elemType, value: arr };
      return { type: 'NONE' };
    }

    // Scalar declarations: int / double / float / long / bool / std::string / auto
    const declMatch = stmt.match(
      /^(?:const\s+)?(long\s+long|int|long|size_t|double|float|bool|char|std::string|string|auto)\s+([\s\S]+)$/
    );
    if (declMatch) {
      const [, rawType, restDecls] = declMatch;
      const declParts = splitTopLevelArgs(restDecls);
      for (const part of declParts) {
        const eqIdx = part.indexOf('=');
        const varName = (eqIdx >= 0 ? part.slice(0, eqIdx) : part).trim();
        const initExpr = eqIdx >= 0 ? part.slice(eqIdx + 1).trim() : undefined;

        let vType: CVarEntry['type'] = 'int';
        if (rawType === 'double' || rawType === 'float') vType = 'double';
        else if (rawType === 'bool') vType = 'bool';
        else if (rawType === 'char') vType = 'char';
        else if (rawType.includes('string')) vType = 'string';

        const initVal =
          initExpr !== undefined
            ? initExpr.startsWith('"') && initExpr.endsWith('"')
              ? unescapeCString(initExpr)
              : evalExpr(initExpr)
            : vType === 'string'
            ? ''
            : vType === 'bool'
            ? false
            : 0;

        if (rawType === 'auto') {
          vType = typeof initVal === 'string' ? 'string' : Number.isInteger(initVal) ? 'int' : 'double';
        }

        vars[varName] = {
          type: vType,
          value: vType === 'int' ? Math.trunc(Number(initVal)) : initVal,
        };
      }
      return { type: 'NONE' };
    }

    // vector re-assignment: values = {90.0, 95.5, 98.0}
    const vecAssignMatch = stmt.match(/^([a-zA-Z_]\w*)\s*=\s*\{([^}]*)\}$/);
    if (vecAssignMatch && vars[vecAssignMatch[1]]?.type === 'array') {
      vars[vecAssignMatch[1]].value = splitTopLevelArgs(vecAssignMatch[2]).map((x) => evalExpr(x));
      return { type: 'NONE' };
    }

    // Compound assignment (+=, -=, *=, /=)
    const compAssign = stmt.match(/^([a-zA-Z_]\w*(?:\[[^\]]+\])?)\s*(\+=|-=|\*=|\/=)\s*([\s\S]+)$/);
    if (compAssign) {
      const [, lhs, op, rhs] = compAssign;
      const curVal = evalExpr(lhs);
      const rVal = evalExpr(rhs);
      if (op === '+=' && typeof curVal === 'string') setTargetValue(lhs, curVal + String(rVal));
      else if (op === '+=') setTargetValue(lhs, Number(curVal) + Number(rVal));
      else if (op === '-=') setTargetValue(lhs, Number(curVal) - Number(rVal));
      else if (op === '*=') setTargetValue(lhs, Number(curVal) * Number(rVal));
      else if (op === '/=') {
        if (Number(rVal) === 0) throw new Error('RuntimeError: Floating point exception (division by zero)');
        setTargetValue(lhs, Number(curVal) / Number(rVal));
      }
      return { type: 'NONE' };
    }

    // Standard assignment: x = expr or arr[i] = expr
    const stdAssign = stmt.match(/^([a-zA-Z_]\w*(?:\[[^\]]+\])?)\s*=\s*([^=][\s\S]*)$/);
    if (stdAssign) {
      const [, lhs, rhs] = stdAssign;
      const val =
        rhs.trim().startsWith('"') && rhs.trim().endsWith('"')
          ? unescapeCString(rhs.trim())
          : evalExpr(rhs);
      setTargetValue(lhs, val);
      return { type: 'NONE' };
    }

    // Standalone expression (e.g. i++, ++i, scanf(...))
    evalExpr(stmt);
    return { type: 'NONE' };
  };

  // Recursive block tokenizer & runner supporting if/else, for, while, nested blocks
  const readBalancedParens = (src: string, openIdx: number): { content: string; nextIdx: number } => {
    let d = 0;
    let i = openIdx;
    let q: string | null = null;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (q) {
        if (ch === q && src[i - 1] !== '\\') q = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        q = ch;
        continue;
      }
      if (ch === '(') d++;
      else if (ch === ')') {
        d--;
        if (d === 0) {
          return { content: src.slice(openIdx + 1, i), nextIdx: i + 1 };
        }
      }
    }
    throw new Error('CompileError: unmatched parenthesis');
  };

  const readSubBody = (src: string, startIdx: number): { body: string; nextIdx: number } => {
    let i = startIdx;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] === '{') {
      let d = 0;
      let q: string | null = null;
      const openPos = i;
      for (; i < src.length; i++) {
        const ch = src[i];
        if (q) {
          if (ch === q && src[i - 1] !== '\\') q = null;
          continue;
        }
        if (ch === '"' || ch === "'") {
          q = ch;
          continue;
        }
        if (ch === '{') d++;
        else if (ch === '}') {
          d--;
          if (d === 0) {
            return { body: src.slice(openPos + 1, i), nextIdx: i + 1 };
          }
        }
      }
    }
    // Single statement up to ';'
    let q: string | null = null;
    const stmtStart = i;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (q) {
        if (ch === q && src[i - 1] !== '\\') q = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        q = ch;
        continue;
      }
      if (ch === ';') {
        return { body: src.slice(stmtStart, i + 1), nextIdx: i + 1 };
      }
    }
    return { body: src.slice(stmtStart), nextIdx: src.length };
  };

  const execBlock = (src: string): ExecSignal => {
    let i = 0;
    while (i < src.length) {
      if (++stepGuard > 50000) {
        throw new Error('RuntimeError: Execution time limit exceeded (infinite loop guard)');
      }

      while (i < src.length && /\s/.test(src[i])) i++;
      if (i >= src.length) break;

      // Nested block `{ ... }`
      if (src[i] === '{') {
        const sub = readSubBody(src, i);
        const sig = execBlock(sub.body);
        if (sig.type !== 'NONE') return sig;
        i = sub.nextIdx;
        continue;
      }

      // if (...) ... [else ...]
      const ifMatch = src.slice(i).match(/^if\s*\(/);
      if (ifMatch) {
        const openParen = i + ifMatch[0].length - 1;
        const cond = readBalancedParens(src, openParen);
        const thenPart = readSubBody(src, cond.nextIdx);
        let afterIdx = thenPart.nextIdx;
        let elseBody: string | null = null;

        const elseLookahead = src.slice(afterIdx).match(/^\s*else\b/);
        if (elseLookahead) {
          const elseStart = afterIdx + elseLookahead[0].length;
          const trimmedAfterElse = src.slice(elseStart).match(/^\s*if\s*\(/);
          if (trimmedAfterElse) {
            // else if (...) chain: capture entire nested if...else statement
            const elseSub = captureFullIfChain(src, elseStart);
            elseBody = elseSub.body;
            afterIdx = elseSub.nextIdx;
          } else {
            const elseSub = readSubBody(src, elseStart);
            elseBody = elseSub.body;
            afterIdx = elseSub.nextIdx;
          }
        }

        if (evalExpr(cond.content)) {
          const sig = execBlock(thenPart.body);
          if (sig.type !== 'NONE') return sig;
        } else if (elseBody !== null) {
          const sig = execBlock(elseBody);
          if (sig.type !== 'NONE') return sig;
        }
        i = afterIdx;
        continue;
      }

      // for (init; cond; step) ...
      const forMatch = src.slice(i).match(/^for\s*\(/);
      if (forMatch) {
        const openParen = i + forMatch[0].length - 1;
        const header = readBalancedParens(src, openParen);
        const loopBody = readSubBody(src, header.nextIdx);
        const [initPart = '', condPart = '', stepPart = ''] = splitTopLevelArgs(header.content, ';');

        if (initPart.trim()) execSimpleStatement(initPart);
        while (condPart.trim() ? Boolean(evalExpr(condPart)) : true) {
          if (++stepGuard > 50000) {
            throw new Error('RuntimeError: Execution time limit exceeded (infinite loop guard)');
          }
          const sig = execBlock(loopBody.body);
          if (sig.type === 'RETURN') return sig;
          if (sig.type === 'BREAK') break;
          if (stepPart.trim()) execSimpleStatement(stepPart);
        }
        i = loopBody.nextIdx;
        continue;
      }

      // while (cond) ...
      const whileMatch = src.slice(i).match(/^while\s*\(/);
      if (whileMatch) {
        const openParen = i + whileMatch[0].length - 1;
        const cond = readBalancedParens(src, openParen);
        const loopBody = readSubBody(src, cond.nextIdx);

        while (Boolean(evalExpr(cond.content))) {
          if (++stepGuard > 50000) {
            throw new Error('RuntimeError: Execution time limit exceeded (infinite loop guard)');
          }
          const sig = execBlock(loopBody.body);
          if (sig.type === 'RETURN') return sig;
          if (sig.type === 'BREAK') break;
        }
        i = loopBody.nextIdx;
        continue;
      }

      // Read regular statement up to `;`
      let q: string | null = null;
      let pDepth = 0;
      const stmtStart = i;
      for (; i < src.length; i++) {
        const ch = src[i];
        if (q) {
          if (ch === q && src[i - 1] !== '\\') q = null;
          continue;
        }
        if (ch === '"' || ch === "'") {
          q = ch;
          continue;
        }
        if (ch === '(') pDepth++;
        else if (ch === ')') pDepth--;
        else if (ch === ';' && pDepth <= 0) {
          break;
        }
      }
      const stmtText = src.slice(stmtStart, i + 1);
      i++;
      const sig = execSimpleStatement(stmtText);
      if (sig.type !== 'NONE') return sig;
    }
    return { type: 'NONE' };
  };

  function captureFullIfChain(src: string, startPos: number): { body: string; nextIdx: number } {
    let idx = startPos;
    while (idx < src.length && /\s/.test(src[idx])) idx++;
    const m = src.slice(idx).match(/^if\s*\(/);
    if (!m) return readSubBody(src, idx);
    const cond = readBalancedParens(src, idx + m[0].length - 1);
    const thenSub = readSubBody(src, cond.nextIdx);
    let endPos = thenSub.nextIdx;
    const elseLook = src.slice(endPos).match(/^\s*else\b/);
    if (elseLook) {
      const afterElse = endPos + elseLook[0].length;
      if (/^\s*if\s*\(/.test(src.slice(afterElse))) {
        endPos = captureFullIfChain(src, afterElse).nextIdx;
      } else {
        endPos = readSubBody(src, afterElse).nextIdx;
      }
    }
    return { body: src.slice(startPos, endPos), nextIdx: endPos };
  }

  try {
    const finalSig = execBlock(mainBody);
    const exitCode = finalSig.type === 'RETURN' && finalSig.returnCode !== undefined ? finalSig.returnCode : 0;
    const elapsedMs = Math.max(1, Math.round(performance.now() - started));
    return {
      status: exitCode === 0 ? 'Accepted' : 'Runtime Error',
      stdout,
      stderr,
      exitCode,
      executionTimeMs: elapsedMs,
      executionTimeFormatted: `${elapsedMs} ms`,
      compiler: compilerTag,
      runtimeEnvironment: 'LOCAL_BROWSER',
      runtimeLabel: 'Local Browser Runtime',
      timestamp,
    };
  } catch (err: any) {
    const msg = String(err?.message || err);
    const elapsedMs = Math.max(1, Math.round(performance.now() - started));

    // The lightweight offline interpreter covers a C/C++ subset only. When it hits a construct it
    // cannot evaluate (malloc, qsort, structs, STL algorithms, classes...), say so explicitly
    // instead of blaming the user's code with a misleading "Compilation Error".
    const unsupportedMatch = msg.match(/invalid expression '([^']*)'/);
    if (unsupportedMatch) {
      const snippet = unsupportedMatch[1].length > 70 ? unsupportedMatch[1].slice(0, 70) + '...' : unsupportedMatch[1];
      return {
        status: 'Runtime Error',
        stdout,
        stderr:
          `${fileName}: the offline Local Browser Runtime cannot execute this construct:\n    ${snippet}\n\n` +
          `It supports basic ${mode === 'C' ? '<stdio.h>' : '<iostream>'} programs (variables, loops, if/else, arrays, printf/scanf or cout/cin). ` +
          `Reconnect to the internet to run this program with the full ${mode === 'C' ? 'GCC' : 'G++'} compiler on OnlineCompiler Cloud.`,
        exitCode: 1,
        executionTimeMs: elapsedMs,
        executionTimeFormatted: `${elapsedMs} ms`,
        compiler: compilerTag,
        runtimeEnvironment: 'LOCAL_BROWSER',
        runtimeLabel: 'Local Browser Runtime',
        timestamp,
      };
    }

    const isCompile = msg.startsWith('CompileError:');
    const cleanMsg = msg.replace(/^(CompileError|RuntimeError):\s*/, `${fileName}: error: `);
    return {
      status: isCompile ? 'Compilation Error' : 'Runtime Error',
      stdout,
      stderr: (stderr ? stderr + '\n' : '') + cleanMsg,
      exitCode: 1,
      executionTimeMs: elapsedMs,
      executionTimeFormatted: `${elapsedMs} ms`,
      compiler: compilerTag,
      runtimeEnvironment: 'LOCAL_BROWSER',
      runtimeLabel: 'Local Browser Runtime',
      timestamp,
    };
  }
}
