import { ChevronRight, Menu } from 'lucide-react';
import type { PageId } from '../types';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
}

export function TopBar({
  activePage,
  onOpenMobileMenu,
  onPrimaryAction,
  primaryActionLabel,
}: TopBarProps) {
  const currentLabel = NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Dashboard';

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-[#1E2A4A] bg-[#070B19]/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-[#161F3E] hover:text-slate-100 transition-colors lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-400 sm:inline whitespace-nowrap shrink-0">
            MultiMongo AI
          </span>
          <ChevronRight
            className="hidden h-4 w-4 text-slate-500 sm:inline shrink-0"
            aria-hidden="true"
          />
          <span className="font-medium text-slate-100 truncate whitespace-nowrap">
            {currentLabel}
          </span>
        </div>
      </div>

      {onPrimaryAction && primaryActionLabel ? (
        <button
          type="button"
          onClick={onPrimaryAction}
          className="shrink-0 whitespace-nowrap rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition-colors min-h-[36px] cursor-pointer"
        >
          {primaryActionLabel}
        </button>
      ) : null}
    </header>
  );
}
