import { Fragment, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import {
  EVALUATION_CASES,
  SAMPLE_MODELS,
  STRATEGY_COMPLEXITY_BENCHMARKS,
  STRATEGY_LATENCY_SERIES,
} from '../data/sampleData';
import type { EvalStatus, EvalStrategy } from '../types';
import { computeEvalSummary, filterEvalCases } from '../utils/queryHelpers';

const STRATEGY_OPTIONS: Array<EvalStrategy | 'All'> = [
  'All',
  'Baseline Prompt',
  'Schema-Aware',
  'Multi-DB Router',
];

const STATUS_OPTIONS: Array<EvalStatus | 'All'> = [
  'All',
  'Passed',
  'Needs Review',
  'Failed',
];

export function EvaluationPage() {
  const [strategyFilter, setStrategyFilter] = useState<EvalStrategy | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<EvalStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>('EV-003');

  const strategyCases = useMemo(
    () => filterEvalCases(EVALUATION_CASES, 'All', strategyFilter, ''),
    [strategyFilter],
  );

  const summary = useMemo(() => computeEvalSummary(strategyCases), [strategyCases]);

  const filteredCases = useMemo(
    () => filterEvalCases(EVALUATION_CASES, statusFilter, strategyFilter, searchTerm),
    [statusFilter, strategyFilter, searchTerm],
  );

  const metricCards = [
    {
      label: 'Evaluated Cases',
      value: String(summary.total),
      detail: `${summary.passed} passed checks`,
    },
    {
      label: 'Execution Match',
      value: `${summary.accuracyPercent.toFixed(1)}%`,
      detail: 'Sample exact-intent score',
    },
    {
      label: 'Syntax Validity',
      value: `${summary.syntaxValidPercent.toFixed(1)}%`,
      detail: 'Valid MongoDB shell syntax',
    },
    {
      label: 'Avg. Latency',
      value: `${summary.avgLatencyMs} ms`,
      detail: 'Simulated query generation time',
    },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
            Evaluation Benchmarks
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            Compare sample prompting strategies across query complexity tiers and inspect
            expected versus generated query pairs. Placeholder dataset only.
          </p>
        </div>

        <div
          role="group"
          aria-label="Prompting strategy filter"
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[#1E2A4A] bg-[#0B1124] p-1 self-start shrink-0"
        >
          {STRATEGY_OPTIONS.map((option) => {
            const active = strategyFilter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setStrategyFilter(option)}
                aria-pressed={active}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {option === 'All' ? 'All Strategies' : option}
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-label="Evaluation summary metrics"
        className="grid grid-cols-2 rounded-xl border border-[#1E2A4A] bg-[#0F162D] xl:grid-cols-4 xl:divide-x xl:divide-[#1E2A4A]"
      >
        {metricCards.map((card, idx) => (
          <div
            key={card.label}
            className={`p-4 sm:p-6 ${
              idx >= 2 ? 'border-t border-[#1E2A4A] xl:border-t-0' : ''
            } ${idx % 2 === 1 ? 'border-l border-[#1E2A4A] xl:border-l-0' : ''}`}
          >
            <p className="text-xs font-medium text-slate-400">{card.label}</p>
            <p className="mt-2 font-mono text-xl font-semibold text-slate-100 tabular-nums sm:text-3xl">
              {card.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-400">{card.detail}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-100">
            Accuracy by Query Complexity
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Sample pass rate (%) across single-collection and multi-database tasks
          </p>

          <div className="mt-6 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={STRATEGY_COMPLEXITY_BENCHMARKS}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke="#1E2A4A" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="complexity"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E2A4A' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1124',
                    borderColor: '#2B3A67',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                  formatter={(value: unknown) => [`${value}%`, undefined]}
                />
                <Legend
                  itemSorter={null}
                  wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
                />
                {(strategyFilter === 'All' || strategyFilter === 'Baseline Prompt') && (
                  <Bar dataKey="Baseline Prompt" fill="#64748B" radius={[4, 4, 0, 0]} />
                )}
                {(strategyFilter === 'All' || strategyFilter === 'Schema-Aware') && (
                  <Bar dataKey="Schema-Aware" fill="#6366F1" radius={[4, 4, 0, 0]} />
                )}
                {(strategyFilter === 'All' || strategyFilter === 'Multi-DB Router') && (
                  <Bar dataKey="Multi-DB Router" fill="#A78BFA" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-100">
            Response Latency by Run
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Simulated end-to-end generation time (ms) across benchmark runs
          </p>

          <div className="mt-6 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={STRATEGY_LATENCY_SERIES}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke="#1E2A4A" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="run"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E2A4A' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1124',
                    borderColor: '#2B3A67',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                  formatter={(value: unknown) => [`${value} ms`, undefined]}
                />
                <Legend
                  itemSorter={null}
                  wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
                />
                {(strategyFilter === 'All' || strategyFilter === 'Baseline Prompt') && (
                  <Line
                    type="monotone"
                    dataKey="Baseline Prompt"
                    stroke="#94A3B8"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                )}
                {(strategyFilter === 'All' || strategyFilter === 'Schema-Aware') && (
                  <Line
                    type="monotone"
                    dataKey="Schema-Aware"
                    stroke="#6366F1"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                )}
                {(strategyFilter === 'All' || strategyFilter === 'Multi-DB Router') && (
                  <Line
                    type="monotone"
                    dataKey="Multi-DB Router"
                    stroke="#A78BFA"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2A4A] bg-[#0F162D]">
        <div className="border-b border-[#1E2A4A] p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-100">
            Model Benchmark Comparison
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Sample accuracy, syntax validity, cross-database score, and latency across 5 models
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1E2A4A] text-xs font-medium text-slate-400">
                <th className="px-6 py-3">Model</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3 text-right">Accuracy</th>
                <th className="px-4 py-3 text-right">Syntax Valid</th>
                <th className="px-4 py-3 text-right">Cross-DB Score</th>
                <th className="px-6 py-3 text-right">Avg Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2A4A]">
              {SAMPLE_MODELS.map((model) => (
                <tr key={model.id} className="hover:bg-[#141D3A]/60 transition-colors">
                  <td className="px-6 py-3.5 text-sm font-medium text-slate-100 whitespace-nowrap">
                    {model.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-400 whitespace-nowrap">
                    {model.provider} · {model.deployment}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-violet-300 tabular-nums whitespace-nowrap">
                    {model.sampleAccuracy.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-teal-300 tabular-nums whitespace-nowrap">
                    {model.syntaxValidity.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                    {model.crossDbScore.toFixed(1)}%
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
              Sample Evaluation Cases
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Expand a row to compare expected and sample generated queries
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
                placeholder="Search cases..."
                aria-label="Search evaluation cases"
                className="w-full rounded-lg border border-[#222F57] bg-[#0B1124] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none sm:w-48 min-h-[38px]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as EvalStatus | 'All')}
              aria-label="Filter by case status"
              className="rounded-lg border border-[#222F57] bg-[#0B1124] px-3 py-2 text-xs text-slate-100 focus:border-violet-500 focus:outline-none min-h-[38px] cursor-pointer"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === 'All' ? 'All Statuses' : status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1E2A4A] text-xs font-medium text-slate-400">
                <th className="w-10 px-4 py-3" aria-label="Expand" />
                <th className="px-2 py-3">Case</th>
                <th className="px-4 py-3">Prompt</th>
                <th className="px-4 py-3">Strategy</th>
                <th className="px-4 py-3">Complexity</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-6 py-3 text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2A4A]">
              {filteredCases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    No evaluation cases match your filters.
                  </td>
                </tr>
              ) : (
                filteredCases.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const statusClass =
                    item.status === 'Passed'
                      ? 'text-teal-300'
                      : item.status === 'Needs Review'
                        ? 'text-amber-300'
                        : 'text-rose-300';

                  return (
                    <Fragment key={item.id}>
                      <tr className="hover:bg-[#141D3A]/60 transition-colors">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} case ${item.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-[#1B274C] hover:text-slate-100 cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-2 py-3 font-mono text-xs text-violet-300 whitespace-nowrap">
                          {item.id}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-100 max-w-sm">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="text-left hover:text-violet-300 transition-colors cursor-pointer"
                          >
                            {item.prompt}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-300 whitespace-nowrap">
                          {item.strategy}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                          {item.complexity}
                        </td>
                        <td className={`px-4 py-3 text-xs font-medium whitespace-nowrap ${statusClass}`}>
                          {item.status}
                        </td>
                        <td className="px-6 py-3 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                          {item.latencyMs} ms
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#0B1124]/80">
                          <td colSpan={7} className="px-6 py-5">
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                              <div>
                                <p className="text-xs font-medium text-slate-400">
                                  Expected Query ({item.targetDatabase})
                                </p>
                                <pre className="mt-2 overflow-x-auto rounded-lg bg-[#070B19] p-3.5 font-mono text-xs leading-5 text-slate-200">
                                  <code>{item.expectedQuery}</code>
                                </pre>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-slate-400">
                                  Sample Generated Query
                                </p>
                                <pre className="mt-2 overflow-x-auto rounded-lg bg-[#070B19] p-3.5 font-mono text-xs leading-5 text-violet-100">
                                  <code>{item.generatedQuery}</code>
                                </pre>
                              </div>
                            </div>
                            <p className="mt-4 text-xs text-slate-300">
                              <span className="font-medium text-slate-200">Reviewer note: </span>
                              {item.reviewerNote}
                            </p>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
