import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../middleware/validate';

const router = Router();

const runCodeSchema = z.object({
  body: z.object({
    compiler: z.string().min(1),
    code: z.string().min(1).max(100000),
    input: z.string().optional().default(''),
  }),
});

const getApiKey = (authHeader?: string): string => {
  if (authHeader && authHeader.trim() && !authHeader.startsWith('Bearer ')) {
    return authHeader.trim();
  }
  return (
    process.env.COMPILER_API_KEY ||
    process.env.VITE_COMPILER_API_KEY ||
    ''
  );
};

// GET /api/compiler/compilers/ (and /api/studio/compilers)
router.get('/compilers/', async (req, res) => {
  const apiKey = getApiKey(req.headers.authorization);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const upstream = await fetch('https://api.onlinecompiler.io/api/compilers/', {
      method: 'GET',
      headers: {
        Authorization: apiKey,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '');
      return res.status(upstream.status).json({ error: 'Failed to fetch compilers list', details: text });
    }

    const data = await upstream.json();
    return res.json(data);
  } catch (err: any) {
    clearTimeout(timeout);
    return res.status(503).json({
      offline: true,
      error: 'Unable to reach OnlineCompiler compilers list.',
      details: err?.message || 'Network offline',
    });
  }
});

async function proxySyncRun(compiler: string, code: string, input: string, apiKey: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('https://api.onlinecompiler.io/api/run-code-sync/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: apiKey,
      },
      body: JSON.stringify({
        compiler,
        code,
        input,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return response;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

// POST /api/compiler/run-code-sync/ and POST /api/studio/run
const handleRunRequest = async (req: any, res: any) => {
  const { compiler, code, input = '' } = req.body;
  const apiKey = getApiKey(req.headers.authorization);

  try {
    const response = await proxySyncRun(compiler, code, input, apiKey);
    const text = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { error: text };
    }

    if (!response.ok) {
      return res.status(response.status).json(parsed);
    }

    return res.json({
      ...parsed,
      compiler,
    });
  } catch (err: any) {
    console.warn('[Studio Proxy] OnlineCompiler unreachable:', err?.message || err);
    return res.status(503).json({
      offline: true,
      error: 'OnlineCompiler service unreachable.',
      details: err?.message || 'Network offline',
    });
  }
};

router.post('/run-code-sync/', validateRequest(runCodeSchema), handleRunRequest);
router.post('/run-code-sync', validateRequest(runCodeSchema), handleRunRequest);
router.post('/run', validateRequest(runCodeSchema), handleRunRequest);

export default router;
