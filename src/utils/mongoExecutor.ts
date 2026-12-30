import type { DatabaseId, DatabaseInfo, SampleDocument } from '../types';

export type FilterOperator =
  | { $eq?: unknown; $ne?: unknown; $gt?: number | string; $gte?: number | string; $lt?: number | string; $lte?: number | string; $in?: unknown[]; $nin?: unknown[]; $regex?: string; $options?: string };

export interface ExecutionPlan {
  database: DatabaseId;
  collection: string;
  operation: 'find' | 'aggregate';
  filter?: Record<string, unknown>;
  sort?: Record<string, 1 | -1>;
  projection?: string[];
  limit?: number;
  groupBy?: string;
  sumField?: string;
  avgField?: string;
  countField?: string;
  minField?: string;
  maxField?: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toComparable(value: unknown): number | string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return null;
}

export function matchesFilter(doc: SampleDocument, filter?: Record<string, unknown>): boolean {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, condition] of Object.entries(filter)) {
    if (key === '$and' && Array.isArray(condition)) {
      if (!condition.every((sub) => isPlainObject(sub) && matchesFilter(doc, sub))) {
        return false;
      }
      continue;
    }
    if (key === '$or' && Array.isArray(condition)) {
      if (!condition.some((sub) => isPlainObject(sub) && matchesFilter(doc, sub))) {
        return false;
      }
      continue;
    }

    const docVal = doc[key];

    if (isPlainObject(condition)) {
      const ops = condition as FilterOperator;
      if ('$eq' in ops && docVal !== ops.$eq) return false;
      if ('$ne' in ops && docVal === ops.$ne) return false;

      if ('$gt' in ops) {
        const a = toComparable(docVal);
        const b = toComparable(ops.$gt);
        if (a === null || b === null || !(a > b)) return false;
      }
      if ('$gte' in ops) {
        const a = toComparable(docVal);
        const b = toComparable(ops.$gte);
        if (a === null || b === null || !(a >= b)) return false;
      }
      if ('$lt' in ops) {
        const a = toComparable(docVal);
        const b = toComparable(ops.$lt);
        if (a === null || b === null || !(a < b)) return false;
      }
      if ('$lte' in ops) {
        const a = toComparable(docVal);
        const b = toComparable(ops.$lte);
        if (a === null || b === null || !(a <= b)) return false;
      }
      if ('$in' in ops && Array.isArray(ops.$in)) {
        const lowered = ops.$in.map((v) => (typeof v === 'string' ? v.toLowerCase() : v));
        const valNorm = typeof docVal === 'string' ? docVal.toLowerCase() : docVal;
        if (!lowered.includes(valNorm)) return false;
      }
      if ('$nin' in ops && Array.isArray(ops.$nin)) {
        const lowered = ops.$nin.map((v) => (typeof v === 'string' ? v.toLowerCase() : v));
        const valNorm = typeof docVal === 'string' ? docVal.toLowerCase() : docVal;
        if (lowered.includes(valNorm)) return false;
      }
      if ('$regex' in ops && typeof ops.$regex === 'string') {
        try {
          const flags = typeof ops.$options === 'string' ? ops.$options : 'i';
          const re = new RegExp(ops.$regex, flags.replace(/[^gimsuy]/g, ''));
          if (!re.test(String(docVal ?? ''))) return false;
        } catch {
          return false;
        }
      }
    } else if (typeof docVal === 'string' && typeof condition === 'string') {
      if (docVal.toLowerCase() !== condition.toLowerCase()) return false;
    } else if (docVal !== condition) {
      return false;
    }
  }

  return true;
}

function sortRows(
  rows: Record<string, unknown>[],
  sort?: Record<string, 1 | -1>,
): Record<string, unknown>[] {
  if (!sort || Object.keys(sort).length === 0) return rows;
  const entries = Object.entries(sort);
  return [...rows].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = toComparable(a[field]);
      const bv = toComparable(b[field]);
      if (av === bv) continue;
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv)) * dir;
    }
    return 0;
  });
}

function roundNum(value: number): number {
  return Number(value.toFixed(2));
}

export function executeQueryPlan(
  databases: DatabaseInfo[],
  plan: ExecutionPlan,
): { rows: Record<string, unknown>[]; database: DatabaseId; collection: string } {
  const db = databases.find((d) => d.id === plan.database) ?? databases[0];
  const col = db.collections.find((c) => c.name === plan.collection) ?? db.collections[0];

  const filtered = col.sampleDocuments.filter((doc) => matchesFilter(doc, plan.filter));
  const safeLimit = Math.min(Math.max(plan.limit ?? 20, 1), 50);

  if (plan.operation === 'aggregate') {
    const groupKey = plan.groupBy || '_all';
    const buckets = new Map<string, SampleDocument[]>();

    for (const doc of filtered) {
      const key =
        groupKey === '_all' ? 'All Records' : String(doc[groupKey] ?? 'Unknown');
      const list = buckets.get(key) ?? [];
      list.push(doc);
      buckets.set(key, list);
    }

    const aggregated: Record<string, unknown>[] = [];
    for (const [key, docs] of buckets.entries()) {
      const row: Record<string, unknown> = {};
      if (groupKey !== '_all') {
        row[groupKey] = key;
      } else {
        row.group = key;
      }
      row[plan.countField || 'count'] = docs.length;

      if (plan.sumField) {
        const sum = docs.reduce(
          (acc, d) => acc + (typeof d[plan.sumField!] === 'number' ? (d[plan.sumField!] as number) : 0),
          0,
        );
        row[`sum_${plan.sumField}`] = roundNum(sum);
      }
      if (plan.avgField) {
        const vals = docs
          .map((d) => d[plan.avgField!])
          .filter((v): v is number => typeof v === 'number');
        const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        row[`avg_${plan.avgField}`] = roundNum(avg);
      }
      if (plan.minField) {
        const vals = docs
          .map((d) => d[plan.minField!])
          .filter((v): v is number => typeof v === 'number');
        if (vals.length > 0) row[`min_${plan.minField}`] = roundNum(Math.min(...vals));
      }
      if (plan.maxField) {
        const vals = docs
          .map((d) => d[plan.maxField!])
          .filter((v): v is number => typeof v === 'number');
        if (vals.length > 0) row[`max_${plan.maxField}`] = roundNum(Math.max(...vals));
      }

      aggregated.push(row);
    }

    const sortedAgg = sortRows(aggregated, plan.sort).slice(0, safeLimit);
    return { rows: sortedAgg, database: db.id, collection: col.name };
  }

  const sorted = sortRows(filtered, plan.sort).slice(0, safeLimit);
  const projected =
    plan.projection && plan.projection.length > 0
      ? sorted.map((doc) => {
          const out: Record<string, unknown> = {};
          for (const field of plan.projection!) {
            if (field in doc) out[field] = doc[field];
          }
          return out;
        })
      : sorted;

  return { rows: projected, database: db.id, collection: col.name };
}
