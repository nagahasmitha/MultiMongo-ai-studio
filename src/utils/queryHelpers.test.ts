import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEvalSummary,
  filterDocuments,
  filterEvalCases,
  filterQueries,
  inferSchemaFields,
  resolveSampleQuery,
} from './queryHelpers';
import { EVALUATION_CASES, RECENT_QUERY_LOGS, SAMPLE_DATABASES, SAMPLE_QUERY_PRESETS } from '../data/sampleData';

test('filterQueries filters by database and search term', () => {
  const supportOnly = filterQueries(RECENT_QUERY_LOGS, '', 'support_archive');
  assert.equal(supportOnly.length, 2);
  assert.ok(supportOnly.every((q) => q.database === 'support_archive'));

  const keywordMatch = filterQueries(RECENT_QUERY_LOGS, 'revenue', 'all');
  assert.equal(keywordMatch.length, 1);
  assert.equal(keywordMatch[0].collection, 'orders');
});

test('resolveSampleQuery matches relevant preset and falls back cleanly for custom prompts', () => {
  const matched = resolveSampleQuery(
    'Show high priority open support tickets',
    'all',
    SAMPLE_QUERY_PRESETS,
  );
  assert.equal(matched.database, 'support_archive');
  assert.equal(matched.collection, 'tickets');
  assert.ok(matched.matchedPreset !== null);
  assert.ok(matched.results.length >= 1);

  const fallback = resolveSampleQuery(
    'zzqv unrelated arbitrary prompt',
    'analytics_warehouse',
    SAMPLE_QUERY_PRESETS,
  );
  assert.equal(fallback.matchedPreset, null);
  assert.equal(fallback.database, 'analytics_warehouse');
  assert.equal(fallback.collection, 'events');
  assert.ok(fallback.pipeline.includes('analytics_warehouse'));
});

test('inferSchemaFields summarizes field types and presence percentages', () => {
  const orders = SAMPLE_DATABASES[0].collections[0].sampleDocuments;
  const schema = inferSchemaFields(orders);
  const totalField = schema.find((f) => f.field === 'total_usd');
  const createdField = schema.find((f) => f.field === 'created_at');

  assert.ok(totalField);
  assert.equal(totalField.presencePercent, 100);
  assert.ok(totalField.types.includes('Double'));

  assert.ok(createdField);
  assert.ok(createdField.types.includes('Date / ISO'));
});

test('filterDocuments filters across JSON fields case-insensitively', () => {
  const tickets = SAMPLE_DATABASES[2].collections[0].sampleDocuments;
  const filtered = filterDocuments(tickets, 'priya');
  assert.equal(filtered.length, 2);
});

test('filterEvalCases and computeEvalSummary return accurate aggregates', () => {
  const schemaAware = filterEvalCases(EVALUATION_CASES, 'All', 'Schema-Aware', '');
  assert.equal(schemaAware.length, 4);
  const summary = computeEvalSummary(schemaAware);
  assert.equal(summary.passed, 4);
  assert.equal(summary.accuracyPercent, 100);
  assert.equal(summary.syntaxValidPercent, 100);

  const emptySummary = computeEvalSummary([]);
  assert.equal(emptySummary.total, 0);
  assert.equal(emptySummary.accuracyPercent, 0);
});
