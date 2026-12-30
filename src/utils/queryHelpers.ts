import type {
  DatabaseId,
  EvalStatus,
  EvalStrategy,
  EvaluationCase,
  RecentQueryLog,
  SampleDocument,
  SampleQueryPreset,
  SchemaFieldSummary,
} from '../types';

export function filterQueries(
  queries: RecentQueryLog[],
  searchTerm: string,
  databaseFilter: DatabaseId | 'all',
): RecentQueryLog[] {
  const normalized = searchTerm.trim().toLowerCase();
  return queries.filter((entry) => {
    const matchesDb = databaseFilter === 'all' || entry.database === databaseFilter;
    if (!matchesDb) return false;
    if (!normalized) return true;
    return (
      entry.prompt.toLowerCase().includes(normalized) ||
      entry.database.toLowerCase().includes(normalized) ||
      entry.collection.toLowerCase().includes(normalized)
    );
  });
}

export function resolveSampleQuery(
  prompt: string,
  targetDatabase: DatabaseId | 'all',
  presets: SampleQueryPreset[],
): { matchedPreset: SampleQueryPreset | null; pipeline: string; explanation: string; collection: string; results: Record<string, unknown>[]; database: DatabaseId } {
  const tokens = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2);

  let bestPreset: SampleQueryPreset | null = null;
  let bestScore = 0;

  for (const preset of presets) {
    if (targetDatabase !== 'all' && preset.database !== targetDatabase && preset.database !== 'all') {
      continue;
    }
    const exactMatch = preset.prompt.toLowerCase() === prompt.trim().toLowerCase();
    let score = exactMatch ? 100 : 0;
    for (const token of tokens) {
      if (preset.keywords.includes(token)) {
        score += 3;
      } else if (preset.prompt.toLowerCase().includes(token)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPreset = preset;
    }
  }

  if (bestPreset && bestScore >= 3) {
    const resolvedDb: DatabaseId =
      bestPreset.database === 'all'
        ? targetDatabase === 'all'
          ? 'ecommerce_prod'
          : targetDatabase
        : bestPreset.database;
    return {
      matchedPreset: bestPreset,
      pipeline: bestPreset.pipeline,
      explanation: bestPreset.explanation,
      collection: bestPreset.collection,
      results: bestPreset.results,
      database: resolvedDb,
    };
  }

  const fallbackDb: DatabaseId = targetDatabase === 'all' ? 'ecommerce_prod' : targetDatabase;
  const fallbackCollectionMap: Record<DatabaseId, string> = {
    ecommerce_prod: 'orders',
    analytics_warehouse: 'events',
    support_archive: 'tickets',
    healthcare_records: 'patients',
    fintech_ledger: 'transactions',
    hr_directory: 'employees',
  };
  const fallbackCollection = fallbackCollectionMap[fallbackDb];

  const safePrompt = prompt.trim().replace(/"/g, '\\"');
  return {
    matchedPreset: null,
    database: fallbackDb,
    collection: fallbackCollection,
    pipeline: `// Preview query\ndb.getSiblingDB("${fallbackDb}").${fallbackCollection}.find(\n  { /* criteria inferred from: "${safePrompt}" */ }\n).limit(5)`,
    explanation:
      'Preview generated using local template matching. Try one of the sample prompts for structured output.',
    results: [
      {
        note: 'Sample placeholder row',
        database: fallbackDb,
        collection: fallbackCollection,
        prompt_received: prompt.trim(),
      },
    ],
  };
}

function getValueTypeName(value: unknown): string {
  if (value === null) return 'Null';
  if (Array.isArray(value)) return 'Array';
  if (typeof value === 'boolean') return 'Boolean';
  if (typeof value === 'number') return Number.isInteger(value) ? 'Int32' : 'Double';
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}(T.*Z)?$/.test(value)) return 'Date / ISO';
    return 'String';
  }
  if (typeof value === 'object') return 'Object';
  return 'Unknown';
}

export function inferSchemaFields(documents: SampleDocument[]): SchemaFieldSummary[] {
  if (documents.length === 0) return [];

  const fieldStats = new Map<string, { count: number; types: Set<string>; sample: string }>();

  for (const doc of documents) {
    for (const [key, value] of Object.entries(doc)) {
      const existing = fieldStats.get(key) ?? {
        count: 0,
        types: new Set<string>(),
        sample: value === undefined ? 'undefined' : typeof value === 'object' ? JSON.stringify(value) : String(value),
      };
      existing.count += 1;
      existing.types.add(getValueTypeName(value));
      fieldStats.set(key, existing);
    }
  }

  return Array.from(fieldStats.entries()).map(([field, stats]) => ({
    field,
    types: Array.from(stats.types),
    presencePercent: Math.round((stats.count / documents.length) * 100),
    sampleValue: stats.sample,
  }));
}

export function filterDocuments(documents: SampleDocument[], searchTerm: string): SampleDocument[] {
  const normalized = searchTerm.trim().toLowerCase();
  if (!normalized) return documents;
  return documents.filter((doc) => JSON.stringify(doc).toLowerCase().includes(normalized));
}

export function filterEvalCases(
  cases: EvaluationCase[],
  statusFilter: EvalStatus | 'All',
  strategyFilter: EvalStrategy | 'All',
  searchTerm: string,
): EvaluationCase[] {
  const normalized = searchTerm.trim().toLowerCase();
  return cases.filter((item) => {
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (strategyFilter !== 'All' && item.strategy !== strategyFilter) return false;
    if (!normalized) return true;
    return (
      item.id.toLowerCase().includes(normalized) ||
      item.prompt.toLowerCase().includes(normalized) ||
      item.targetDatabase.toLowerCase().includes(normalized) ||
      item.complexity.toLowerCase().includes(normalized)
    );
  });
}

export function computeEvalSummary(cases: EvaluationCase[]): {
  total: number;
  passed: number;
  accuracyPercent: number;
  syntaxValidPercent: number;
  avgLatencyMs: number;
} {
  const total = cases.length;
  if (total === 0) {
    return {
      total: 0,
      passed: 0,
      accuracyPercent: 0,
      syntaxValidPercent: 0,
      avgLatencyMs: 0,
    };
  }
  const passed = cases.filter((c) => c.status === 'Passed').length;
  const valid = cases.filter((c) => c.syntaxValid).length;
  const latencySum = cases.reduce((sum, c) => sum + c.latencyMs, 0);

  return {
    total,
    passed,
    accuracyPercent: Number(((passed / total) * 100).toFixed(1)),
    syntaxValidPercent: Number(((valid / total) * 100).toFixed(1)),
    avgLatencyMs: Math.round(latencySum / total),
  };
}
