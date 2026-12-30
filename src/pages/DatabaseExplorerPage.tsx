import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { SAMPLE_DATABASES } from '../data/sampleData';
import type { DatabaseId } from '../types';
import { filterDocuments, inferSchemaFields } from '../utils/queryHelpers';

interface DatabaseExplorerPageProps {
  selectedDatabaseId?: DatabaseId;
}

type InspectorTab = 'documents' | 'table' | 'schema';

export function DatabaseExplorerPage({
  selectedDatabaseId = 'ecommerce_prod',
}: DatabaseExplorerPageProps) {
  const [activeDbId, setActiveDbId] = useState<DatabaseId>(selectedDatabaseId);
  const [expandedDbs, setExpandedDbs] = useState<Record<DatabaseId, boolean>>({
    ecommerce_prod: true,
    analytics_warehouse: true,
    support_archive: true,
    healthcare_records: false,
    fintech_ledger: false,
    hr_directory: false,
  });
  const initialDb =
    SAMPLE_DATABASES.find((db) => db.id === selectedDatabaseId) ?? SAMPLE_DATABASES[0];
  const [activeCollectionName, setActiveCollectionName] = useState<string>(
    initialDb.collections[0].name,
  );
  const [tab, setTab] = useState<InspectorTab>('documents');
  const [docSearch, setDocSearch] = useState('');

  useEffect(() => {
    const targetDb =
      SAMPLE_DATABASES.find((db) => db.id === selectedDatabaseId) ?? SAMPLE_DATABASES[0];
    setActiveDbId(targetDb.id);
    setActiveCollectionName(targetDb.collections[0].name);
    setExpandedDbs((prev) => ({ ...prev, [targetDb.id]: true }));
    setDocSearch('');
  }, [selectedDatabaseId]);

  const activeDatabase = useMemo(
    () => SAMPLE_DATABASES.find((db) => db.id === activeDbId) ?? SAMPLE_DATABASES[0],
    [activeDbId],
  );

  const activeCollection = useMemo(
    () =>
      activeDatabase.collections.find((col) => col.name === activeCollectionName) ??
      activeDatabase.collections[0],
    [activeDatabase, activeCollectionName],
  );

  const filteredDocs = useMemo(
    () => filterDocuments(activeCollection.sampleDocuments, docSearch),
    [activeCollection, docSearch],
  );

  const schemaFields = useMemo(
    () => inferSchemaFields(activeCollection.sampleDocuments),
    [activeCollection],
  );

  const tableColumns = useMemo(() => {
    const keys = new Set<string>();
    for (const doc of filteredDocs) {
      for (const key of Object.keys(doc)) {
        keys.add(key);
      }
    }
    return Array.from(keys);
  }, [filteredDocs]);

  const toggleDb = (dbId: DatabaseId) => {
    setExpandedDbs((prev) => ({ ...prev, [dbId]: !prev[dbId] }));
  };

  const handleSelectCollection = (dbId: DatabaseId, collectionName: string) => {
    setActiveDbId(dbId);
    setActiveCollectionName(collectionName);
    setDocSearch('');
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
          Database Explorer
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Browse sample databases, collections, JSON documents, and inferred field schemas.
          Changes and connections are disabled in this frontend preview.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] p-4 lg:col-span-4 xl:col-span-3">
          <h2 className="px-2 text-xs font-semibold text-slate-300">
            Sample Databases ({SAMPLE_DATABASES.length})
          </h2>

          <div className="mt-3 space-y-2">
            {SAMPLE_DATABASES.map((db) => {
              const isExpanded = expandedDbs[db.id];
              return (
                <div key={db.id} className="border-b border-[#1E2A4A]/70 pb-2 last:border-b-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => toggleDb(db.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm font-medium text-slate-100 hover:bg-[#161F3E] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className="font-mono text-xs truncate">{db.name}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {db.collections.length}
                    </span>
                  </button>

                  {isExpanded && (
                    <ul className="mt-1 space-y-0.5 pl-6">
                      {db.collections.map((col) => {
                        const isSelected =
                          activeDbId === db.id && activeCollection.name === col.name;
                        return (
                          <li key={col.name}>
                            <button
                              type="button"
                              onClick={() => handleSelectCollection(db.id, col.name)}
                              aria-current={isSelected ? 'true' : undefined}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer min-h-[36px] ${
                                isSelected
                                  ? 'bg-violet-600/20 text-violet-200 font-medium'
                                  : 'text-slate-400 hover:bg-[#141D3A] hover:text-slate-100'
                              }`}
                            >
                              <span className="font-mono truncate">{col.name}</span>
                              <span className="font-mono text-[11px] tabular-nums opacity-80 shrink-0">
                                {col.documentCount.toLocaleString()}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        <div className="rounded-xl border border-[#1E2A4A] bg-[#0F162D] lg:col-span-8 xl:col-span-9">
          <div className="border-b border-[#1E2A4A] p-5 sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                <h2 className="font-mono text-lg font-semibold text-slate-100 break-all">
                  {activeDatabase.name}.{activeCollection.name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {activeCollection.description}
                </p>
                <p className="mt-2.5 text-xs text-slate-400 tabular-nums">
                  {activeCollection.documentCount.toLocaleString()} total docs ·{' '}
                  {activeCollection.avgDocumentSizeBytes} B avg size ·{' '}
                  {activeCollection.indexCount} indexes ({activeDatabase.region})
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Collection view"
                className="inline-flex items-center gap-1 self-start rounded-lg border border-[#1E2A4A] bg-[#0B1124] p-1 shrink-0"
              >
                {(['documents', 'table', 'schema'] as InspectorTab[]).map((key) => {
                  const label =
                    key === 'documents' ? 'Documents' : key === 'table' ? 'Table' : 'Schema';
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(key)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

            {tab !== 'schema' && (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Search sample documents..."
                    aria-label="Search sample documents"
                    className="w-full rounded-lg border border-[#222F57] bg-[#0B1124] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none min-h-[38px]"
                  />
                </div>
                <p className="text-xs text-slate-400 tabular-nums">
                  Showing {filteredDocs.length} of {activeCollection.sampleDocuments.length} sample
                  documents
                </p>
              </div>
            )}
          </div>

          {tab === 'documents' && (
            <div className="divide-y divide-[#1E2A4A]">
              {filteredDocs.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-slate-400">
                  No sample documents match "{docSearch}".
                </div>
              ) : (
                filteredDocs.map((doc) => (
                  <div key={doc._id} className="p-5 sm:px-6">
                    <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-violet-300">_id: {doc._id}</span>
                      <span>{Object.keys(doc).length} fields</span>
                    </div>
                    <pre className="overflow-x-auto rounded-lg bg-[#070B19] p-4 font-mono text-xs leading-6 text-slate-200">
                      <code>{JSON.stringify(doc, null, 2)}</code>
                    </pre>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1E2A4A] font-medium text-slate-400">
                    {tableColumns.map((col) => (
                      <th key={col} className="px-5 py-3 font-mono whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2A4A]">
                  {filteredDocs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={Math.max(tableColumns.length, 1)}
                        className="px-6 py-10 text-center text-sm text-slate-400"
                      >
                        No sample documents match "{docSearch}".
                      </td>
                    </tr>
                  ) : (
                    filteredDocs.map((doc) => (
                      <tr key={doc._id} className="hover:bg-[#141D3A]/60 transition-colors">
                        {tableColumns.map((col) => {
                          const value = doc[col];
                          const isNum = typeof value === 'number';
                          return (
                            <td
                              key={col}
                              className={`px-5 py-3 text-slate-200 whitespace-nowrap ${
                                isNum ? 'font-mono tabular-nums' : col === '_id' ? 'font-mono text-violet-300' : ''
                              }`}
                            >
                              {value === undefined
                                ? '—'
                                : typeof value === 'object'
                                  ? JSON.stringify(value)
                                  : String(value)}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'schema' && (
            <div className="space-y-6 p-5 sm:p-6">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#1E2A4A] font-medium text-slate-400">
                      <th className="py-3 pr-4">Field Name</th>
                      <th className="px-4 py-3">Inferred Type</th>
                      <th className="px-4 py-3 text-right">Presence</th>
                      <th className="py-3 pl-4">Sample Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2A4A]">
                    {schemaFields.map((field) => (
                      <tr key={field.field} className="hover:bg-[#141D3A]/50 transition-colors">
                        <td className="py-3 pr-4 font-mono text-violet-200">{field.field}</td>
                        <td className="px-4 py-3 text-slate-300">{field.types.join(', ')}</td>
                        <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                          {field.presencePercent}%
                        </td>
                        <td className="py-3 pl-4 font-mono text-slate-400 truncate max-w-[260px]">
                          {field.sampleValue}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-[#1E2A4A] pt-4">
                <h3 className="text-xs font-semibold text-slate-300">Sample Indexes</h3>
                <p className="mt-2 font-mono text-xs leading-6 text-slate-400">
                  {activeCollection.indexes.join('  ·  ')}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
