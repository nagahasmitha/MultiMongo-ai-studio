import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { RECENT_QUERY_LOGS } from './data/sampleData';
import { AboutPage } from './pages/AboutPage';
import { DashboardPage } from './pages/DashboardPage';
import { DatabaseExplorerPage } from './pages/DatabaseExplorerPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { QueryInterfacePage } from './pages/QueryInterfacePage';
import type { DatabaseId, PageId, RecentQueryLog } from './types';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('query');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [queryLogs, setQueryLogs] = useState<RecentQueryLog[]>(RECENT_QUERY_LOGS);
  const [selectedDbId, setSelectedDbId] = useState<DatabaseId>('ecommerce_prod');
  const [querySeedPrompt, setQuerySeedPrompt] = useState<string>('');
  const [querySeedDb, setQuerySeedDb] = useState<DatabaseId | 'all'>('all');
  const [selectedHistoryEntry, setSelectedHistoryEntry] = useState<RecentQueryLog | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/history')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.history)) {
          setQueryLogs(data.history as RecentQueryLog[]);
        }
      })
      .catch(() => {
        // Keep initial seed logs if backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenDatabase = (dbId: DatabaseId) => {
    setSelectedDbId(dbId);
    setActivePage('explorer');
  };

  const handleLoadQueryInInterface = (prompt: string, dbId: DatabaseId) => {
    const matched = queryLogs.find((item) => item.prompt === prompt && item.mongoCode);
    setSelectedHistoryEntry(matched ?? null);
    setQuerySeedPrompt(prompt);
    setQuerySeedDb(dbId);
    setActivePage('query');
  };

  const handleHistoryUpdated = (history: RecentQueryLog[]) => {
    setQueryLogs(history);
  };

  const handleDeleteHistory = (id: string) => {
    setQueryLogs((prev) => prev.filter((item) => item.id !== id));
    void fetch(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
  };

  const handleSelectPage = (page: PageId) => {
    setActivePage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const showNewQueryAction = activePage === 'dashboard' || activePage === 'explorer';

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={handleSelectPage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={showNewQueryAction ? () => handleSelectPage('query') : undefined}
          primaryActionLabel={showNewQueryAction ? 'Ask in Any Language' : undefined}
        />

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {activePage === 'dashboard' && (
            <DashboardPage
              queryLogs={queryLogs}
              onOpenDatabase={handleOpenDatabase}
              onLoadQueryInInterface={handleLoadQueryInInterface}
            />
          )}
          {activePage === 'query' && (
            <QueryInterfacePage
              initialPrompt={querySeedPrompt}
              initialDatabase={querySeedDb}
              initialEntry={selectedHistoryEntry}
              onHistoryUpdated={handleHistoryUpdated}
              onDeleteHistory={handleDeleteHistory}
              sessionLogs={queryLogs}
            />
          )}
          {activePage === 'explorer' && (
            <DatabaseExplorerPage selectedDatabaseId={selectedDbId} />
          )}
          {activePage === 'evaluation' && <EvaluationPage />}
          {activePage === 'about' && <AboutPage />}
        </main>

        <footer className="border-t border-[#1E2A4A] px-4 py-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-1 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <span>MultiMongo AI</span>
            <span>Tamil · Hindi · Telugu · Malayalam · English voice-to-MongoDB</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
