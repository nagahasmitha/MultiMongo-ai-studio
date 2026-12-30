import test from 'node:test';
import assert from 'node:assert/strict';
import { executeQueryPlan, matchesFilter } from './mongoExecutor';
import { SAMPLE_DATABASES } from '../data/sampleData';

test('matchesFilter handles case-insensitive strings, numeric ranges, $in, and $regex', () => {
  const sampleDoc = {
    _id: 'txn_1',
    status: 'Flagged',
    risk_score: 0.91,
    merchant: 'Unknown Wire Relay',
  };

  assert.equal(matchesFilter(sampleDoc, { status: 'flagged' }), true);
  assert.equal(matchesFilter(sampleDoc, { risk_score: { $gt: 0.7 } }), true);
  assert.equal(matchesFilter(sampleDoc, { risk_score: { $lt: 0.5 } }), false);
  assert.equal(matchesFilter(sampleDoc, { status: { $in: ['Open', 'Flagged'] } }), true);
  assert.equal(matchesFilter(sampleDoc, { merchant: { $regex: 'wire' } }), true);
});

test('executeQueryPlan runs find with filter, sort, and projection on sample databases', () => {
  const result = executeQueryPlan(SAMPLE_DATABASES, {
    database: 'healthcare_records',
    collection: 'patients',
    operation: 'find',
    filter: { department: { $in: ['Cardiology', 'Neurology'] } },
    sort: { last_visit: -1 },
    projection: ['_id', 'full_name', 'department'],
  });

  assert.equal(result.database, 'healthcare_records');
  assert.equal(result.collection, 'patients');
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[0].full_name, 'Noah Alvarez');
  assert.equal(Object.keys(result.rows[0]).length, 3);
});

test('executeQueryPlan runs aggregation with groupBy, sumField, avgField, and sort', () => {
  const result = executeQueryPlan(SAMPLE_DATABASES, {
    database: 'ecommerce_prod',
    collection: 'orders',
    operation: 'aggregate',
    filter: { status: { $ne: 'Cancelled' } },
    groupBy: 'region',
    sumField: 'total_usd',
    avgField: 'total_usd',
    sort: { sum_total_usd: -1 },
  });

  assert.equal(result.rows.length, 3);
  const europe = result.rows.find((r) => r.region === 'Europe');
  assert.ok(europe);
  assert.equal(europe.count, 2);
  assert.equal(europe.sum_total_usd, 706.25);
});
