import { LogOut } from 'lucide-react';

interface ReviewHeaderProps {
  totalPending: number;
  totalReviewed: number;
  onLogout: () => void;
}

export function ReviewHeader({
  totalPending,
  totalReviewed,
  onLogout,
}: ReviewHeaderProps) {
  return (
    <header className="h-14 shrink-0 border-b border-zinc-200 bg-white px-5 flex items-center justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-display text-base font-semibold tracking-tight text-zinc-900 whitespace-nowrap">
          Builders Admin
        </span>
        <span aria-hidden="true" className="text-zinc-300 hidden sm:inline">
          /
        </span>
        <span className="hidden sm:inline text-sm text-zinc-500 truncate">
          Project Level Reviews
        </span>
      </div>

      <div className="flex items-center gap-4 text-xs text-zinc-500 tabular-nums whitespace-nowrap">
        <span>
          <strong className="font-medium text-zinc-900">{totalPending}</strong>{' '}
          pending
        </span>
        <span>
          <strong className="font-medium text-zinc-900">{totalReviewed}</strong>{' '}
          reviewed
        </span>
        <button
          type="button"
          onClick={onLogout}
          aria-label="Log out"
          title="Log out"
          className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
