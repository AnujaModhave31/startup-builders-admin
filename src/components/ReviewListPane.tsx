import { Search } from 'lucide-react';
import { ProjectLevelReview, ReviewFilterTab } from '../types/review';

interface ReviewListPaneProps {
  items: ProjectLevelReview[];
  selectedKey: string | null;
  activeTab: ReviewFilterTab;
  searchQuery: string;
  counts: {
    pending_review: number;
    reviewed: number;
    all: number;
  };
  onTabChange: (tab: ReviewFilterTab) => void;
  onSearchChange: (value: string) => void;
  onSelect: (reviewKey: string) => void;
}

const FILTER_TABS: Array<{ key: ReviewFilterTab; label: string }> = [
  { key: 'pending_review', label: 'Pending Review' },
  { key: 'reviewed', label: 'Reviewed' },
  { key: 'all', label: 'All' },
];

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function ReviewListPane({
  items,
  selectedKey,
  activeTab,
  searchQuery,
  counts,
  onTabChange,
  onSearchChange,
  onSelect,
}: ReviewListPaneProps) {
  return (
    <aside className="flex h-full flex-col border-r border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 pt-3">
        <div
          role="tablist"
          aria-label="Filter submissions by review status"
          className="flex items-center gap-5"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.key)}
                className={`relative pb-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-zinc-900 border-b-2 border-zinc-900 -mb-px'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 font-mono text-[11px] tabular-nums text-zinc-400">
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-b border-zinc-100 px-4 py-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by project, founder, team..."
            aria-label="Search submissions"
            className="h-8 w-full rounded-md border border-zinc-200 bg-zinc-50 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
        {items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-zinc-700">
              No submissions found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {activeTab === 'pending_review'
                ? 'Nothing waiting for review right now.'
                : 'Try switching tabs or clearing your search.'}
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isSelected = item.reviewKey === selectedKey;
            return (
              <button
                key={item.reviewKey}
                type="button"
                onClick={() => onSelect(item.reviewKey)}
                className={`w-full px-4 py-3.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-zinc-100/90'
                    : 'hover:bg-zinc-50'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-zinc-900 truncate">
                    {item.projectName}
                  </span>
                  {activeTab === 'reviewed' || item.source === 'reward' ? (
                    <span className="shrink-0 text-[11px] font-medium whitespace-nowrap text-emerald-700">
                      {item.rewarded ? 'Rewarded' : 'Reviewed'}
                    </span>
                  ) : (
                    <span
                      className={`shrink-0 text-[11px] font-medium whitespace-nowrap ${
                        item.status === 'approved'
                          ? 'text-emerald-700'
                          : item.status === 'rejected'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {item.status === 'approved'
                        ? 'Approved'
                        : item.status === 'rejected'
                          ? 'Rejected'
                          : 'Pending'}
                    </span>
                  )}
                </div>

                <p className="mt-0.5 text-xs text-zinc-600 truncate">
                  {item.founderName} · {item.teamName}
                </p>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                  <span className="truncate">
                    {item.level.title}
                    {activeTab !== 'reviewed' &&
                    item.source !== 'reward' &&
                    item.remarks.length > 0
                      ? ` · ${item.remarks.length} ${
                          item.remarks.length === 1 ? 'remark' : 'remarks'
                        }`
                      : ''}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatDate(item.level.submittedAt)}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
