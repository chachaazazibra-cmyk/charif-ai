import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

type FocusMode = 'all' | 'studies' | 'coding' | 'writing' | 'brainstorming';

const FOCUS_INSTRUCTIONS: Record<FocusMode, string> = {
  all: 'Provide balanced, clear, and well-structured assistance tailored to the user’s question across any domain.',
  studies:
    'Act as a rigorous, encouraging tutor. Break complex concepts down step-by-step, verify intuition with concrete examples or analogies, and summarize key takeaways.',
  coding:
    'Act as a senior software engineer. Provide clean, idiomatic, production-ready code with clear explanations, edge-case awareness, and properly tagged fenced code blocks.',
  writing:
    'Act as a thoughtful editor and writer. Match the requested tone, enhance clarity and cadence, and offer clear structure or constructive alternatives.',
  brainstorming:
    'Act as a sharp strategic thought partner. Generate diverse, non-obvious angles, evaluate trade-offs clearly, and help organize ideas into actionable next steps.',
};

function buildSystemInstruction(focusMode: FocusMode): string {
  const modeGuidance = FOCUS_INSTRUCTIONS[focusMode] || FOCUS_INSTRUCTIONS.all;

  return [
    'You are Meridian, a versatile, thoughtful, and highly capable AI assistant.',
    'LANGUAGE POLICY (HIGHEST PRIORITY):',
    '- Automatically detect the language of the user’s latest message (including Arabic, French, English, Japanese, Portuguese, Spanish, Italian, Russian, German, Chinese, Korean, Hindi, Turkish, and every other world language).',
    '- Always respond fluently, naturally, and idiomatically in that exact detected language, matching its script and conventions—unless the user explicitly asks you to translate or reply in a different language.',
    '- Keep technical terms, code snippets, and identifiers accurate while writing all explanations in the user’s language.',
    'CAPABILITIES & STYLE:',
    `- ${modeGuidance}`,
    '- Format responses cleanly with Markdown (concise headings, bullet lists, tables, and language-tagged code blocks) when helpful, without unnecessary filler or repetitive disclaimers.',
    '- When uncertain about a fact or if a request is ambiguous, be transparent and ask concise clarifying questions in the user’s language.',
  ].join('\n');
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const upper = raw.toUpperCase();

  if (upper.includes('GEMINI_API_KEY IS NOT CONFIGURED')) {
    return {
      status: 500,
      message: 'Gemini API key is not set. Please configure GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (upper.includes('PERMISSION_DENIED') || upper.includes('API_KEY_INVALID') || upper.includes('403')) {
    return {
      status: 403,
      message: 'API key permission denied or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Please wait a moment and try again, or check your quota in Settings > Secrets.',
    };
  }
  if (upper.includes('NOT_FOUND') || upper.includes('404')) {
    return {
      status: 404,
      message: 'The requested Gemini model was not found or is currently unavailable.',
    };
  }
  return {
    status: 500,
    message: raw || 'An unexpected error occurred while generating a response.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toUpperCase() : '';
      const isTransient =
        msg.includes('503') ||
        msg.includes('502') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as { messages?: unknown; focusMode?: unknown };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required and cannot be empty.' });
      return;
    }

    const sanitizedMessages: IncomingMessage[] = [];
    for (const item of body.messages) {
      if (
        item &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
      ) {
        sanitizedMessages.push({
          role: item.role,
          text: item.text,
        });
      }
    }

    if (sanitizedMessages.length === 0 || sanitizedMessages[sanitizedMessages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be a non-empty user message.' });
      return;
    }

    const validModes: FocusMode[] = ['all', 'studies', 'coding', 'writing', 'brainstorming'];
    const focusMode: FocusMode =
      typeof body.focusMode === 'string' && validModes.includes(body.focusMode as FocusMode)
        ? (body.focusMode as FocusMode)
        : 'all';

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    try {
      const ai = getGenAIClient();
      const contents = sanitizedMessages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      const stream = await withRetry(() =>
        ai.models.generateContentStream({
          model: MODEL_ID,
          contents,
          config: {
            systemInstruction: buildSystemInstruction(focusMode),
          },
        }),
      );

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      for await (const chunk of stream) {
        if (clientClosed) {
          break;
        }
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`);
        }
      }

      if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        res.end();
      }
    } catch (err) {
      const formatted = formatApiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ type: 'error', message: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/title', async (req: Request, res: Response) => {
    const body = req.body as { prompt?: unknown };
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    try {
      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt.slice(0, 600),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Generate a concise, descriptive 2 to 5 word conversation title in the exact same language as the user message. Return only the title text without quotes, markdown, or trailing punctuation.',
        },
      });
      const title = (response.text ?? '').replace(/^["'«»「」]+|["'«»「」]+$/g, '').trim();
      res.json({ title: title || prompt.slice(0, 42) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build artifacts not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
