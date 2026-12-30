import { useEffect } from 'react';
import {
  BarChart3,
  Database,
  Info,
  LayoutDashboard,
  TerminalSquare,
  X,
} from 'lucide-react';
import type { PageId } from '../types';
import { BrandMark } from './BrandMark';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'query', label: 'Query Interface', icon: TerminalSquare },
  { id: 'explorer', label: 'Database Explorer', icon: Database },
  { id: 'evaluation', label: 'Evaluation', icon: BarChart3 },
  { id: 'about', label: 'About', icon: Info },
];

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleNavClick = (pageId: PageId) => {
    onSelectPage(pageId);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0B1124] border-r border-[#1E2A4A]">
      <div className="flex h-14 items-center justify-between px-5 border-b border-[#1E2A4A] shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-violet-400 cursor-pointer"
        >
          <BrandMark className="h-7 w-7 shrink-0" />
          <span className="font-display text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            MultiMongo AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#161F3E] hover:text-slate-100 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activePage === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => handleNavClick(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[42px] ${
                    isActive
                      ? 'bg-violet-600/20 text-violet-200 ring-1 ring-inset ring-violet-500/35'
                      : 'text-slate-400 hover:bg-[#141D38] hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      isActive ? 'text-violet-300' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-[#1E2A4A] px-5 py-4 shrink-0">
        <p className="text-xs font-medium text-slate-300">Multilingual Voice Ready</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Tamil, Hindi, Telugu, Malayalam, and English translated to MongoDB with saved history.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[248px] lg:flex-col">
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#040712]/75 backdrop-blur-xs cursor-pointer"
          />
          <div className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
