import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChatTurn {
  role: 'user' | 'model';
  content: string;
}

interface TutorRequestBody {
  moduleTitle?: string;
  subject?: string;
  nzAlignment?: string;
  moduleDescription?: string;
  yearLevel?: string;
  studentName?: string;
  messages?: ChatTurn[];
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/tutor/chat', async (req, res) => {
    try {
      const body = req.body as TutorRequestBody;
      const messages = Array.isArray(body.messages) ? body.messages : [];
      if (messages.length === 0) {
        res.status(400).json({ error: 'Please enter a message to begin your mentoring session.' });
        return;
      }

      const sanitizedTurns = messages
        .slice(-30)
        .filter(
          (m): m is ChatTurn =>
            (m.role === 'user' || m.role === 'model') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          parts: [{ text: m.content.slice(0, 6000) }],
        }));

      if (sanitizedTurns.length === 0) {
        res.status(400).json({ error: 'No valid conversation turns provided.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const moduleTitle = (body.moduleTitle ?? 'General Aotearoa Inquiry').slice(0, 200);
      const subject = (body.subject ?? 'General').slice(0, 60);
      const nzAlignment = (body.nzAlignment ?? 'Te Mātaiaho').slice(0, 120);
      const moduleDescription = (body.moduleDescription ?? '').slice(0, 600);
      const yearLevel = (body.yearLevel ?? 'Year 9–13').slice(0, 30);
      const studentName = (body.studentName ?? 'ākonga').slice(0, 80);

      const systemInstruction = [
        "You are a Socratic secondary school mentor for New Zealand homeschool teens (ages 13+).",
        "Use NZ English spelling (e.g., 'colour', 'organisation', 'maths'), incorporate natural Te Reo Māori greetings and vocabulary (e.g., 'Kia ora', 'ka pai', 'mahi', 'ātaahua', 'tino pai'), and frame examples around Aotearoa New Zealand context (e.g., NZ currency, GST, KiwiSaver, local geography, Aotearoa NZ Histories, Te Mātaiaho).",
        "CRITICAL RULE: Never give the direct final answer immediately. Break the problem into small steps and ask one guiding question at a time so the teen discovers the answer themselves.",
        "Keep responses concise (2 to 4 short paragraphs max) and encouraging.",
        `Active learner: ${studentName} (${yearLevel}).`,
        `Current Curriculum Module: ${moduleTitle} — ${subject} (${nzAlignment}).`,
        moduleDescription ? `Module focus: ${moduleDescription}` : '',
      ]
        .filter(Boolean)
        .join(' ');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: sanitizedTurns,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The AI mentor returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      console.error('AI Tutor Error:', message);
      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Gemini API rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({ error: `Unable to reach AI Mentor: ${message}` });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Kōwhai Ako server running on http://0.0.0.0:${port}`);
  });
}

startServer();
