import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { RECENT_QUERY_LOGS, SAMPLE_DATABASES } from './src/data/sampleData.ts';
import { executeQueryPlan } from './src/utils/mongoExecutor.ts';
import type { ExecutionPlan } from './src/utils/mongoExecutor.ts';
import type { DatabaseId, RecentQueryLog } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HISTORY_FILE = path.resolve(__dirname, '.multimongo-history.json');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio transcription and TTS require v1beta.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function buildSchemaPromptContext(): string {
  return SAMPLE_DATABASES.map((db) => {
    const colSummary = db.collections
      .map((col) => {
        const sampleKeys = col.sampleDocuments[0]
          ? Object.entries(col.sampleDocuments[0])
              .map(([k, v]) => `${k}: ${typeof v} (e.g. ${JSON.stringify(v)})`)
              .join(', ')
          : '';
        return `  - Collection "${col.name}": ${col.description} Fields: { ${sampleKeys} }`;
      })
      .join('\n');
    return `Database "${db.id}": ${db.description}\n${colSummary}`;
  }).join('\n\n');
}

const SCHEMA_CONTEXT = buildSchemaPromptContext();

function readHistory(): RecentQueryLog[] {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const raw = fs.readFileSync(HISTORY_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed as RecentQueryLog[];
      }
    }
  } catch {
    // Fall back to default seed list if unreadable
  }
  return RECENT_QUERY_LOGS;
}

function writeHistory(entries: RecentQueryLog[]): void {
  try {
    const trimmed = entries.slice(0, 100);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist query history:', err);
  }
}

function extractServiceError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('GEMINI_API_KEY')) {
    return {
      status: 401,
      message: 'Language service key is invalid. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Access denied by the language service. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Service rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unexpected error processing your request.',
  };
}

function ensureApiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Translation service is not configured yet. Please check Settings > Secrets.',
    });
    return false;
  }
  return true;
}

const VALID_DB_IDS = new Set<DatabaseId>(SAMPLE_DATABASES.map((d) => d.id));

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/history', (_req, res) => {
  res.json({ history: readHistory() });
});

app.post('/api/history', (req, res) => {
  const entry = req.body as RecentQueryLog;
  if (!entry || typeof entry.prompt !== 'string' || !entry.database) {
    res.status(400).json({ error: 'Invalid history entry.' });
    return;
  }
  const current = readHistory();
  const nextEntry: RecentQueryLog = {
    ...entry,
    id: entry.id || `log_${Date.now()}`,
    timestamp: entry.timestamp || new Date().toLocaleString(),
  };
  const updated = [nextEntry, ...current.filter((item) => item.id !== nextEntry.id)];
  writeHistory(updated);
  res.json({ entry: nextEntry, history: updated });
});

app.delete('/api/history/:id', (req, res) => {
  const targetId = req.params.id;
  const current = readHistory();
  const updated = current.filter((item) => item.id !== targetId);
  writeHistory(updated);
  res.json({ history: updated });
});

app.post('/api/transcribe', async (req, res) => {
  if (!ensureApiKey(res)) return;

  const { audioBase64, mimeType, languageLabel } = req.body ?? {};
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    res.status(400).json({ error: 'Audio recording data is required.' });
    return;
  }

  const safeMime =
    typeof mimeType === 'string' && mimeType.startsWith('audio/')
      ? mimeType.split(';')[0]
      : 'audio/webm';

  const hint =
    typeof languageLabel === 'string' && languageLabel && languageLabel !== 'Auto Detect'
      ? `The speaker is speaking in ${languageLabel} (or mixed with English). Transcribe accurately in the original native script.`
      : 'Detect the spoken language (especially Tamil, Hindi, Telugu, Malayalam, or English) and transcribe accurately in the original script.';

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.5-transcribe',
      input: [
        {
          type: 'audio',
          data: audioBase64,
          mime_type: safeMime,
        },
        {
          type: 'text',
          text: `${hint} Output ONLY the transcribed words with no extra commentary.`,
        },
      ],
      store: false,
    });

    const transcript = (interaction.output_text ?? '').trim();
    if (!transcript) {
      res.status(422).json({ error: 'Could not detect clear speech. Please try speaking again.' });
      return;
    }

    res.json({ transcript });
  } catch (err) {
    const mapped = extractServiceError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/query', async (req, res) => {
  if (!ensureApiKey(res)) return;

  const { text, languageLabel, targetDatabase, modelLabel } = req.body ?? {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Please type or speak a question first.' });
    return;
  }

  const startedAt = Date.now();
  const dbHint =
    typeof targetDatabase === 'string' && targetDatabase !== 'all' && VALID_DB_IDS.has(targetDatabase as DatabaseId)
      ? `User selected target database: "${targetDatabase}". Prefer this database unless the question clearly targets another.`
      : 'Auto-route to the single best matching database from the schema list below.';

  const langHint =
    typeof languageLabel === 'string' && languageLabel && languageLabel !== 'Auto Detect'
      ? `Expected user language: ${languageLabel}.`
      : 'Auto-detect the language (Tamil, Hindi, Telugu, Malayalam, English, etc.).';

  const systemInstruction = `You are MultiMongo AI, a helpful assistant that lets anyone—even people who cannot write code or speak English—talk or type in Tamil, Hindi, Telugu, Malayalam, English, or any language to query MongoDB databases.

Available MongoDB databases and exact schemas:
${SCHEMA_CONTEXT}

Rules:
1. Detect the user's input language ("detectedLanguage", e.g., "Tamil", "Hindi", "Telugu", "Malayalam", "English").
2. Translate the user's question accurately into clear, simple English ("englishTranslation"). If it is already in English, clean it up slightly.
3. Choose the best database and collection from the exact schemas above. Use exact field names and value casing from the example values!
4. Write clean, readable, safe read-only MongoDB shell code ("mongoCode") starting with db.getSiblingDB("<database>").<collection>.find(...) or .aggregate([...]).
5. Produce a safe structured execution plan in "executionPlanJson" (a JSON-stringified object) matching this exact shape so our server executes it accurately against the sample dataset:
   {
     "database": "<exact db id>",
     "collection": "<exact collection name>",
     "operation": "find" | "aggregate",
     "filter": { ...optional MongoDB filter using exact field names; supports $eq, $ne, $gt, $gte, $lt, $lte, $in, $nin, $regex... },
     "sort": { "<field>": 1 | -1 },
     "projection": ["field1", "field2"],
     "limit": 10,
     "groupBy": "<field name for aggregate>",
     "sumField": "<numeric field to sum for aggregate>",
     "avgField": "<numeric field to average for aggregate>"
   }
   Note: When sorting aggregated sum results, use "sum_<sumField>". When sorting aggregated averages, use "avg_<avgField>".
6. Provide a warm, very simple "plainSummary" in English explaining what was found in everyday language (no coding jargon).
7. Provide "nativeSummary" translated back into the user's OWN language (Tamil, Hindi, Telugu, Malayalam, or English) so someone who doesn't read English can immediately understand the answer!`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `${langHint}\n${dbHint}\n\nUser request:\n${text.trim()}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            detectedLanguage: { type: 'string' },
            englishTranslation: { type: 'string' },
            database: { type: 'string' },
            collection: { type: 'string' },
            mongoCode: { type: 'string' },
            executionPlanJson: { type: 'string' },
            plainSummary: { type: 'string' },
            nativeSummary: { type: 'string' },
          },
          required: [
            'detectedLanguage',
            'englishTranslation',
            'database',
            'collection',
            'mongoCode',
            'executionPlanJson',
            'plainSummary',
            'nativeSummary',
          ],
        },
      },
    });

    const rawJson = (interaction.output_text ?? '').trim();
    if (!rawJson) {
      res.status(502).json({ error: 'The translation engine returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawJson) as {
      detectedLanguage: string;
      englishTranslation: string;
      database: string;
      collection: string;
      mongoCode: string;
      executionPlanJson: string;
      plainSummary: string;
      nativeSummary: string;
    };

    const resolvedDbId: DatabaseId = VALID_DB_IDS.has(parsed.database as DatabaseId)
      ? (parsed.database as DatabaseId)
      : targetDatabase && VALID_DB_IDS.has(targetDatabase as DatabaseId)
        ? (targetDatabase as DatabaseId)
        : 'ecommerce_prod';

    let plan: ExecutionPlan = {
      database: resolvedDbId,
      collection: parsed.collection,
      operation: 'find',
      limit: 10,
    };

    try {
      const candidate = JSON.parse(parsed.executionPlanJson) as Partial<ExecutionPlan>;
      plan = {
        database:
          candidate.database && VALID_DB_IDS.has(candidate.database)
            ? candidate.database
            : resolvedDbId,
        collection: typeof candidate.collection === 'string' ? candidate.collection : parsed.collection,
        operation: candidate.operation === 'aggregate' ? 'aggregate' : 'find',
        filter: candidate.filter,
        sort: candidate.sort,
        projection: Array.isArray(candidate.projection) ? candidate.projection : undefined,
        limit: typeof candidate.limit === 'number' ? candidate.limit : 10,
        groupBy: typeof candidate.groupBy === 'string' ? candidate.groupBy : undefined,
        sumField: typeof candidate.sumField === 'string' ? candidate.sumField : undefined,
        avgField: typeof candidate.avgField === 'string' ? candidate.avgField : undefined,
      };
    } catch {
      // Fallback safely to default find plan on the resolved collection
    }

    const executed = executeQueryPlan(SAMPLE_DATABASES, plan);
    const latencyMs = Date.now() - startedAt;

    const historyEntry: RecentQueryLog = {
      id: `log_${Date.now()}`,
      prompt: text.trim(),
      detectedLanguage: parsed.detectedLanguage,
      englishTranslation: parsed.englishTranslation,
      plainSummary: parsed.plainSummary,
      nativeSummary: parsed.nativeSummary,
      mongoCode: parsed.mongoCode,
      results: executed.rows,
      database: executed.database,
      collection: executed.collection,
      model: typeof modelLabel === 'string' ? modelLabel : 'MultiMongo Pro',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      latencyMs,
      matchedRows: executed.rows.length,
      status: 'Succeeded',
    };

    const currentHistory = readHistory();
    const updatedHistory = [historyEntry, ...currentHistory].slice(0, 100);
    writeHistory(updatedHistory);

    res.json({
      entry: historyEntry,
      history: updatedHistory,
    });
  } catch (err) {
    const mapped = extractServiceError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/speak', async (req, res) => {
  if (!ensureApiKey(res)) return;

  const { text, ttsLanguage } = req.body ?? {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Text to speak is required.' });
    return;
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.trim(),
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, clear, friendly, easy to understand',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: typeof ttsLanguage === 'string' ? ttsLanguage : 'en-IN',
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Could not synthesize audio for this response.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err) {
    const mapped = extractServiceError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MultiMongo AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MultiMongo AI server:', err);
  process.exit(1);
});
