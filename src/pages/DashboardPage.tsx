import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Search } from 'lucide-react';
import {
  DASHBOARD_TRENDS,
  SAMPLE_DATABASES,
  SAMPLE_MODELS,
} from '../data/sampleData';
import type { DatabaseId, RecentQueryLog } from '../types';
import { filterQueries } from '../utils/queryHelpers';

interface DashboardPageProps {
  queryLogs: RecentQueryLog[];
  onOpenDatabase: (dbId: DatabaseId) => void;
  onLoadQueryInInterface: (prompt: string, dbId: DatabaseId) => void;
}

type RangeKey = '7d' | '30d' | '90d';

export function DashboardPage({
  queryLogs,
  onOpenDatabase,
  onLoadQueryInInterface,
}: DashboardPageProps) {
  const [range, setRange] = useState<RangeKey>('7d');
  const [searchTerm, setSearchTerm] = useState('');
  const [dbFilter, setDbFilter] = useState<DatabaseId | 'all'>('all');

  const totalCollections = useMemo(
    () => SAMPLE_DATABASES.reduce((sum, db) => sum + db.collections.length, 0),
    [],
  );

  const totalDocuments = useMemo(
    () =>
      SAMPLE_DATABASES.reduce(
        (sum, db) =>
          sum + db.collections.reduce((cSum, col) => cSum + col.documentCount, 0),
        0,
      ),
    [],
  );

  const filteredLogs = useMemo(
    () => filterQueries(queryLogs, searchTerm, dbFilter),
    [queryLogs, searchTerm, dbFilter],
  );

  const chartData = DASHBOARD_TRENDS[range];

  const kpis = [
    {
      label: 'Sample Databases',
      value: String(SAMPLE_DATABASES.length),
      detail: `${totalCollections} indexed collections`,
    },
    {
      label: 'Sample Models',
      value: String(SAMPLE_MODELS.length),
      detail: 'Cloud & self-hosted profiles',
    },
    {
      label: 'Sample Documents',
      value: totalDocuments.toLocaleString(),
      detail: 'Across 6 domain datasets',
    },
    {
      label: 'Top Model Accuracy',
      value: `${Math.max(...SAMPLE_MODELS.map((m) => m.sampleAccuracy)).toFixed(1)}%`,
      detail: 'MultiMongo Pro sample run',
    },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
          Workspace Overview
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Monitor sample multi-database query volume, collection inventory, and recent
          natural-language translations. All figures shown are placeholder data.
        </p>
      </section>

      <section
        aria-label="Key metrics"
        className="grid grid-cols-2 rounded-xl border border-[#1E2A4A] bg-[#0F162D] xl:grid-cols-4 xl:divide-x xl:divide-[#1E2A4A]"
      >
        {kpis.map((kpi, idx) => (
          <div
            key={kpi.label}
            className={`p-4 sm:p-6 ${
              idx >= 2 ? 'border-t border-[#1E2A4A] xl:border-t-0' : ''
            } ${
              idx % 2 === 1 ? 'border-l border-[#1E2A4A] xl:border-l-0' : ''
            }`}
          >
            <p className="text-xs font-medium text-slate-400">{kpi.label}</p>
            <p className="mt-2 font-mono text-xl font-semibold tracking-tight text-slate-100 tabular-nums sm:text-3xl">
              {kpi.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-400">{kpi.detail}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
        <div className="flex flex-col rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6 xl:col-span-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Query Activity Trend
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Sample prompt volume and translation match rate
              </p>
            </div>
            <div
              role="group"
              aria-label="Chart timeframe"
              className="inline-flex items-center gap-1 self-start rounded-lg bg-[#0B1124] p-1 border border-[#1E2A4A]"
            >
              {(['7d', '30d', '90d'] as RangeKey[]).map((key) => {
                const label = key === '7d' ? '7 Days' : key === '30d' ? '30 Days' : '90 Days';
                const active = range === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRange(key)}
                    aria-pressed={active}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="queryVolumeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1E2A4A" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#7E8DA8"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E2A4A' }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#7E8DA8"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1124',
                    borderColor: '#2B3A67',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#C4B5FD' }}
                  formatter={(value: unknown, name: unknown) => {
                    if (name === 'queries') return [String(value), 'Sample Queries'];
                    return [`${value}%`, 'Accuracy'];
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="queries"
                  stroke="#A78BFA"
                  strokeWidth={2}
                  fill="url(#queryVolumeFill)"
                  activeDot={{ r: 5, fill: '#C4B5FD', stroke: '#0B1124', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#1E2A4A] pt-4 text-xs text-slate-400">
            <span>
              Peak accuracy:{' '}
              <span className="font-mono text-slate-200 tabular-nums">
                {Math.max(...chartData.map((d) => d.accuracy)).toFixed(1)}%
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Total queries in range:{' '}
              <span className="font-mono text-slate-200 tabular-nums">
                {chartData.reduce((sum, d) => sum + d.queries, 0).toLocaleString()}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6 xl:col-span-5">
          <h2 className="text-base font-semibold text-slate-100">
            Sample Databases ({SAMPLE_DATABASES.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Select a database to inspect its collections and schemas
          </p>

          <div className="mt-4 max-h-[320px] flex-1 divide-y divide-[#1E2A4A] overflow-y-auto pr-1">
            {SAMPLE_DATABASES.map((db) => {
              const docCount = db.collections.reduce((sum, c) => sum + c.documentCount, 0);
              return (
                <button
                  key={db.id}
                  type="button"
                  onClick={() => onOpenDatabase(db.id)}
                  className="group flex w-full items-start justify-between gap-4 py-3 text-left transition-colors hover:bg-[#141D3A]/60 -mx-2 px-2 rounded-lg cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-medium text-slate-100 group-hover:text-violet-300 transition-colors truncate">
                      {db.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400 line-clamp-1">
                      {db.description}
                    </p>
                    <p className="mt-1 text-xs text-slate-400 tabular-nums">
                      {db.collections.length} collections · {docCount.toLocaleString()} docs ·{' '}
                      {db.region}
                    </p>
                  </div>
                  <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 group-hover:text-violet-300 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2A4A] bg-[#0F162D]">
        <div className="border-b border-[#1E2A4A] p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-100">
            Configured Sample Models ({SAMPLE_MODELS.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Placeholder model profiles available for query previews and evaluation comparisons
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1E2A4A] text-xs font-medium text-slate-400">
                <th className="px-6 py-3">Model</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Best For</th>
                <th className="px-4 py-3">Context</th>
                <th className="px-4 py-3 text-right">Accuracy</th>
                <th className="px-6 py-3 text-right">Avg Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2A4A]">
              {SAMPLE_MODELS.map((model) => (
                <tr key={model.id} className="hover:bg-[#141D3A]/60 transition-colors">
                  <td className="px-6 py-3.5 text-sm font-medium text-slate-100 whitespace-nowrap">
                    {model.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-300 whitespace-nowrap">
                    {model.provider} · {model.deployment}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400">
                    {model.role}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                    {model.contextWindow}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-violet-300 tabular-nums whitespace-nowrap">
                    {model.sampleAccuracy.toFixed(1)}%
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                    {model.avgLatencyMs} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2A4A] bg-[#0F162D]">
        <div className="flex flex-col gap-4 border-b border-[#1E2A4A] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Recent Sample Queries
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Click any prompt to open its simulated MongoDB query preview
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter prompts..."
                aria-label="Filter recent queries"
                className="w-full rounded-lg border border-[#222F57] bg-[#0B1124] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none sm:w-52 min-h-[38px]"
              />
            </div>

            <select
              value={dbFilter}
              onChange={(e) => setDbFilter(e.target.value as DatabaseId | 'all')}
              aria-label="Filter by database"
              className="rounded-lg border border-[#222F57] bg-[#0B1124] px-3 py-2 text-xs text-slate-100 focus:border-violet-500 focus:outline-none min-h-[38px] cursor-pointer"
            >
              <option value="all">All Databases</option>
              {SAMPLE_DATABASES.map((db) => (
                <option key={db.id} value={db.id}>
                  {db.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1E2A4A] text-xs font-medium text-slate-400">
                <th className="px-6 py-3">Natural Language Prompt</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Rows</th>
                <th className="px-4 py-3 text-right">Latency</th>
                <th className="px-6 py-3 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2A4A]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">
                    No sample queries match your current filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#141D3A]/60 transition-colors"
                  >
                    <td className="px-6 py-3.5 max-w-md">
                      <button
                        type="button"
                        onClick={() => onLoadQueryInInterface(log.prompt, log.database)}
                        className="text-left text-sm text-slate-100 hover:text-violet-300 transition-colors line-clamp-1 cursor-pointer"
                      >
                        {log.prompt}
                      </button>
                      {log.englishTranslation && log.englishTranslation !== log.prompt && (
                        <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">
                          {log.detectedLanguage ? `${log.detectedLanguage} → ` : ''}
                          {log.englishTranslation}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {log.database}.{log.collection}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span
                        className={
                          log.status === 'Succeeded'
                            ? 'text-teal-300 font-medium'
                            : 'text-amber-300 font-medium'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      {log.matchedRows}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      {log.latencyMs} ms
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-slate-400 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
