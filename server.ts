import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  fetchOpenFdaMonograph,
  getEgyptCatalogDrugById,
  getEgyptCatalogStats,
  loadEgyptDrugCatalog,
  searchEgyptDrugCatalog,
} from './server/egyptDrugCatalog';

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

interface AiAssistPayload {
  lang?: 'en' | 'ar';
  patientSummary?: string;
  diagnoses?: string[];
  activeMedications?: string[];
  labs?: string[];
  diagnosticFiles?: Array<{
    title: string;
    modality: string;
    findingsSummary: string;
    previewDataUrl?: string;
  }>;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

function parseDataUrlImage(dataUrl?: string): { mimeType: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  return { mimeType, data: match[2] };
}

async function createServer() {
  // Prewarm compressed 27,617-drug Egyptian registry in memory
  try {
    loadEgyptDrugCatalog();
  } catch (err) {
    console.warn('Egyptian drug registry prewarm skipped:', err instanceof Error ? err.message : err);
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'seneb-clinical-portal',
      model: MODEL_NAME,
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY?.trim() &&
          process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
      ),
    });
  });

  app.get('/api/drugs/stats', (_req, res) => {
    try {
      res.json(getEgyptCatalogStats());
    } catch {
      res.status(503).json({ error: 'Egyptian drug registry is currently unavailable.' });
    }
  });

  app.get('/api/drugs/search', (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const limit = Number(req.query.limit ?? 30);
      const offset = Number(req.query.offset ?? 0);
      res.json(searchEgyptDrugCatalog(q, limit, offset));
    } catch {
      res.status(503).json({ error: 'Unable to query Egyptian drug registry.' });
    }
  });

  app.get('/api/drugs/fda-info', async (req, res) => {
    const ingredient = typeof req.query.ingredient === 'string' ? req.query.ingredient : '';
    const result = await fetchOpenFdaMonograph(ingredient);
    res.json(result);
  });

  app.get('/api/drugs/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid drug ID.' });
      return;
    }
    try {
      const drug = getEgyptCatalogDrugById(id);
      if (!drug) {
        res.status(404).json({ error: 'Drug not found in Egyptian registry.' });
        return;
      }
      res.json(drug);
    } catch {
      res.status(503).json({ error: 'Unable to query Egyptian drug registry.' });
    }
  });

  app.post('/api/clinical/ai-assist', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live Gemini 4 diagnostic assist.',
      });
      return;
    }

    const body = (req.body || {}) as AiAssistPayload;
    const lang = body.lang === 'ar' ? 'ar' : 'en';
    const diagnoses = Array.isArray(body.diagnoses) ? body.diagnoses.slice(0, 20) : [];
    const labs = Array.isArray(body.labs) ? body.labs.slice(0, 25) : [];
    const activeMedications = Array.isArray(body.activeMedications)
      ? body.activeMedications.slice(0, 30)
      : [];
    const diagnosticFiles = Array.isArray(body.diagnosticFiles)
      ? body.diagnosticFiles.slice(0, 8)
      : [];

    const contextText = [
      `Requested Response Language: ${lang === 'ar' ? 'Arabic (العربية)' : 'English'}`,
      `Clinical Profile Summary: ${String(body.patientSummary || 'Hospital patient under active care').slice(0, 500)}`,
      `Diagnoses:\n${diagnoses.length ? diagnoses.map((d) => `- ${d}`).join('\n') : '- None recorded'}`,
      `Latest Lab Results:\n${labs.length ? labs.map((l) => `- ${l}`).join('\n') : '- None recorded'}`,
      `Active Medications:\n${activeMedications.length ? activeMedications.map((m) => `- ${m}`).join('\n') : '- None recorded'}`,
      `Radiology & Diagnostic Studies:\n${
        diagnosticFiles.length
          ? diagnosticFiles
              .map((f) => `- [${f.modality}] ${f.title}: ${f.findingsSummary}`)
              .join('\n')
          : '- None uploaded'
      }`,
    ].join('\n\n');

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    for (const file of diagnosticFiles) {
      const parsedImage = parseDataUrlImage(file.previewDataUrl);
      if (parsedImage) {
        parts.push({ inlineData: parsedImage });
      }
    }

    parts.push({
      text: `Analyze this patient's labs, radiology findings/images, active diagnoses, and current medication regimen as a physician clinical decision-support copilot.\n\n${contextText}`,
    });

    const systemInstruction =
      lang === 'ar'
        ? 'أنت مساعد إكلينيكي متقدم للأطباء داخل مستشفى مصري. قدّم ملخصاً سريرياً موجزاً مبنياً فقط على التحاليل والأشعة والأدوية المرفقة باللغة العربية، مع التنبيهات الدوائية أو الفحوصات التكميلية المقترحة وتأكيد أن القرار النهائي للطبيب المعالج.'
        : 'You are an advanced hospital clinical decision-support assistant for physicians. Synthesize only the provided labs, radiology findings/images, diagnoses, and medications into concise structured clinical insights, suggested follow-up tests, and medication-organ correlations. State clearly that final clinical judgment belongs to the attending physician.';

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              clinicalSummary: {
                type: Type.STRING,
                description: 'Concise integrated synthesis of labs, scans, and active therapy.',
              },
              differentialConsiderations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-4 focused clinical considerations supported by the data.',
              },
              suggestedWorkup: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-4 prioritized follow-up labs, imaging, or monitoring actions.',
              },
              medicationCorrelations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Relevant renal/lab-drug correlations or safety pearls.',
              },
              disclaimer: {
                type: Type.STRING,
                description: 'Clinical decision-support sign-off notice.',
              },
            },
            required: [
              'clinicalSummary',
              'differentialConsiderations',
              'suggestedWorkup',
              'medicationCorrelations',
              'disclaimer',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        model: MODEL_NAME,
        generatedAt: new Date().toISOString(),
        analysis: parsed,
      });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 502;
      let message =
        err instanceof Error
          ? err.message
          : 'Failed to generate clinical AI diagnostic synthesis.';
      if (message.startsWith('{')) {
        try {
          const parsedErr = JSON.parse(message) as {
            error?: { message?: string };
            message?: string;
          };
          message = parsedErr?.error?.message || parsedErr?.message || message;
        } catch {
          // Keep original error text if not JSON
        }
      }
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Seneb server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Seneb server:', err);
  process.exit(1);
});
