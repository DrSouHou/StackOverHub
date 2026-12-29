import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, optionalAuthenticate } from '../middleware/auth';
import { AgentService } from '../services/agentService';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

async function persistSession(
  userId: string | undefined,
  sessionId: string | undefined,
  validMode: string,
  prompt: string,
  context: any,
  response: any
): Promise<string | undefined> {
  if (!userId) return undefined;
  try {
    if (sessionId) {
      const session = await prisma.agentSession.findUnique({ where: { id: sessionId } });
      if (session && session.userId === userId) {
        const messages = JSON.parse(session.messagesJson || '[]');
        messages.push({
          id: 'usr-' + Date.now(),
          role: 'user',
          mode: validMode,
          content: prompt,
          timestamp: new Date().toLocaleTimeString(),
        });
        messages.push(response);

        await prisma.agentSession.update({
          where: { id: sessionId },
          data: {
            mode: validMode,
            messagesJson: JSON.stringify(messages),
            contextData: context ? JSON.stringify(context) : session.contextData,
          },
        });
        return session.id;
      }
    }

    const created = await prisma.agentSession.create({
      data: {
        userId,
        title: prompt.replace(/\s+/g, ' ').trim().slice(0, 48),
        mode: validMode,
        contextData: context ? JSON.stringify(context) : null,
        messagesJson: JSON.stringify([
          {
            id: 'usr-' + Date.now(),
            role: 'user',
            mode: validMode,
            content: prompt,
            timestamp: new Date().toLocaleTimeString(),
          },
          response,
        ]),
      },
    });
    return created.id;
  } catch (dbErr) {
    console.warn('Agent session recording note:', dbErr);
    return undefined;
  }
}

// Get NVIDIA NIM status & available models
router.get('/models', (_req, res) => {
  const cfg = AgentService.getNvidiaConfig();
  return res.json({
    provider: cfg.configured ? 'nvidia-nim' : 'local-fallback',
    configured: cfg.configured,
    defaultModel: cfg.defaultModel,
    enableThinkingDefault: cfg.defaultThinking,
    models: cfg.models,
  });
});

// Send prompt to HubAgent (non-streaming JSON response)
router.post('/chat', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { mode, prompt, context, sessionId, history, model, enableThinking } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const validMode = mode || 'TUTOR';
    const response = await AgentService.handlePrompt(
      validMode,
      prompt,
      context,
      Array.isArray(history) ? history : [],
      { model, enableThinking }
    );

    const savedSessionId = await persistSession(
      req.user?.id,
      sessionId,
      validMode,
      prompt,
      context,
      response
    );

    return res.json({ ...response, sessionId: savedSessionId });
  } catch (error) {
    console.error('Agent chat error:', error);
    return res.status(500).json({ error: 'HubAgent failed to generate response.' });
  }
});

// Send prompt to HubAgent with live Server-Sent Events (SSE) streaming
router.post('/chat/stream', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  const { mode, prompt, context, sessionId, history, model, enableThinking } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const sendEvent = (event: string, data: any) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  try {
    const validMode = mode || 'TUTOR';
    const finalMessage = await AgentService.handlePrompt(
      validMode,
      prompt,
      context,
      Array.isArray(history) ? history : [],
      {
        model,
        enableThinking,
        signal: abortController.signal,
        callbacks: {
          onReasoning: (chunk) => sendEvent('reasoning', { chunk }),
          onContent: (chunk) => sendEvent('token', { chunk }),
        },
      }
    );

    const savedSessionId = await persistSession(
      req.user?.id,
      sessionId,
      validMode,
      prompt,
      context,
      finalMessage
    );

    sendEvent('done', { message: finalMessage, sessionId: savedSessionId });
  } catch (error: any) {
    sendEvent('error', { error: error?.message || 'HubAgent streaming failed.' });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

// List past sessions for user
router.get('/sessions', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const sessions = await prisma.agentSession.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });

    const parsed = sessions.map((s) => ({
      ...s,
      messages: JSON.parse(s.messagesJson || '[]'),
      context: s.contextData ? JSON.parse(s.contextData) : null,
    }));

    return res.json(parsed);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve agent sessions.' });
  }
});

// Delete a saved session
router.delete('/sessions/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const existing = await prisma.agentSession.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user!.id) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    await prisma.agentSession.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete agent session.' });
  }
});

export default router;
