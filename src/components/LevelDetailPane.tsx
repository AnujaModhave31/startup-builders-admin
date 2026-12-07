import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  X,
  ExternalLink,
  Loader2,
  Mail,
  Send,
  MessageSquare,
} from 'lucide-react';
import {
  FieldDef,
  ProjectLevelReview,
  RewardPayoutPayload,
} from '../types/review';

interface LevelDetailPaneProps {
  item: ProjectLevelReview | null;
  isRewardView?: boolean;
  reviewSubmittingKey?: string | null;
  rewardSubmittingKey?: string | null;
  onBackMobile: () => void;
  onApproveLevel: (reviewKey: string, remarkMessage?: string) => void;
  onRejectLevel: (reviewKey: string, rejectionReason: string) => void;
  onSendRemark: (reviewKey: string, message: string) => void;
  onGrantReward?: (
    item: ProjectLevelReview,
    payload: RewardPayoutPayload
  ) => void;
}

function isSafeHttpUrl(candidate: string): string | null {
  try {
    const parsed = new URL(candidate.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function FieldValueDisplay({ rawValue }: { rawValue?: string }) {
  if (!rawValue || !rawValue.trim()) {
    return <span className="text-sm text-zinc-400">Not provided</span>;
  }

  const lines = rawValue
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const allLinesAreUrls =
    lines.length > 0 && lines.every((line) => isSafeHttpUrl(line) !== null);

  if (allLinesAreUrls) {
    return (
      <ul className="space-y-1">
        {lines.map((line, index) => {
          const safeHref = isSafeHttpUrl(line);
          if (!safeHref) return null;
          return (
            <li key={`${safeHref}-${index}`}>
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 hover:underline break-all"
              >
                <span>{safeHref}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <p className="text-sm leading-relaxed text-zinc-800 whitespace-pre-line break-words">
      {rawValue}
    </p>
  );
}

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function LevelDetailPane({
  item,
  isRewardView = false,
  reviewSubmittingKey = null,
  rewardSubmittingKey = null,
  onBackMobile,
  onApproveLevel,
  onRejectLevel,
  onSendRemark,
  onGrantReward,
}: LevelDetailPaneProps) {
  const [activeSection, setActiveSection] = useState<string>('all');
  const [messageInput, setMessageInput] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [rewardLevelId, setRewardLevelId] = useState('1');
  const [rewardAmount, setRewardAmount] = useState('');
  const [rewardUnit, setRewardUnit] = useState('MST');
  const [rewardNote, setRewardNote] = useState('');
  const [rewardTxHash, setRewardTxHash] = useState('');
  const [rewardFormError, setRewardFormError] = useState('');
  const remarkInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setActiveSection('all');
    setMessageInput('');
    setRejectOpen(false);
    setRejectionReason(item?.rejectionReason ?? '');
    setRejectError('');
    setRewardLevelId(String(item?.level.levelId ?? 1));
    setRewardAmount('');
    setRewardUnit('MST');
    setRewardNote('');
    setRewardTxHash('');
    setRewardFormError('');
  }, [item?.reviewKey]);

  const groupedSections = useMemo(() => {
    if (!item) return [];

    const { level } = item;
    const fieldsByMilestone = new Map<string, FieldDef[]>();

    level.fields.forEach((field) => {
      const existing = fieldsByMilestone.get(field.milestone) ?? [];
      existing.push(field);
      fieldsByMilestone.set(field.milestone, existing);
    });

    return level.milestones
      .map((milestone) => ({
        id: milestone.id,
        title: milestone.title,
        fields: fieldsByMilestone.get(milestone.id) ?? [],
      }))
      .filter((section) => section.fields.length > 0);
  }, [item]);

  if (!item) {
    return (
      <section className="flex h-full min-h-[420px] items-center justify-center bg-zinc-50 p-8 text-center">
        <div className="max-w-sm space-y-1.5">
          <p className="font-display text-base font-semibold text-zinc-900">
            Select a project submission
          </p>
          <p className="text-sm text-zinc-500">
            Pick a project from the left queue to inspect its level answers, send a remark, or approve or reject it.
          </p>
        </div>
      </section>
    );
  }

  if (isRewardView || item.source === 'reward') {
    const isSubmittingReward = rewardSubmittingKey === item.reviewKey;
    const isRewarded = Boolean(item.rewarded);

    const handleRewardSubmit = (e: FormEvent) => {
      e.preventDefault();
      setRewardFormError('');

      const parsedLevelId = Number(rewardLevelId);
      if (!Number.isInteger(parsedLevelId) || parsedLevelId < 1) {
        setRewardFormError('Enter a valid level ID (e.g. 1).');
        return;
      }

      const parsedAmount = Number(rewardAmount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        setRewardFormError('Enter a valid reward amount greater than 0.');
        return;
      }

      const trimmedUnit = rewardUnit.trim();
      if (!trimmedUnit) {
        setRewardFormError('Enter a reward unit (e.g. MST).');
        return;
      }

      const payload: RewardPayoutPayload = {
        levelId: parsedLevelId,
        amount: parsedAmount,
        unit: trimmedUnit,
      };
      if (rewardNote.trim()) {
        payload.note = rewardNote.trim();
      }
      if (rewardTxHash.trim()) {
        payload.txHash = rewardTxHash.trim();
      }

      onGrantReward?.(item, payload);
    };

    return (
      <section className="flex h-full flex-col bg-white overflow-y-auto">
        <div className="border-b border-zinc-200 px-6 py-6 sm:px-8">
          <button
            type="button"
            onClick={onBackMobile}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to list</span>
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span className="font-medium text-zinc-700">{item.level.title}</span>
              {item.teamName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{item.teamName}</span>
                </>
              )}
              {item.level.submittedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDateTime(item.level.submittedAt)}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
                {item.projectName}
              </h2>
              <span className="text-xs font-medium text-emerald-700">
                {isRewarded ? 'Rewarded' : 'Reviewed'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 text-sm text-zinc-600">
              <span>{item.founderName}</span>
              {item.founderEmail && (
                <>
                  <span aria-hidden="true" className="text-zinc-300">
                    ·
                  </span>
                  <a
                    href={`mailto:${item.founderEmail}`}
                    className="inline-flex items-center gap-1 text-zinc-600 hover:text-blue-600"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{item.founderEmail}</span>
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-6 sm:px-8 max-w-2xl space-y-6">
          {item.payoutSummary && (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-zinc-900">
                  Payout Summary
                </h3>
                <span className="font-mono text-xs text-zinc-600">
                  {item.payoutSummary.count}{' '}
                  {item.payoutSummary.count === 1 ? 'payout' : 'payouts'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                <div>
                  <span className="block text-zinc-500">Totals</span>
                  <span className="mt-0.5 block font-medium text-zinc-900">
                    {item.payoutSummary.totals.length > 0
                      ? item.payoutSummary.totals
                          .map((t) => `${t.amount} ${t.unit}`)
                          .join(' · ')
                      : '0'}
                  </span>
                </div>

                <div>
                  <span className="block text-zinc-500">Last Week Start</span>
                  <span className="mt-0.5 block font-mono text-zinc-900">
                    {item.payoutSummary.lastWeekStart
                      ? formatDateTime(item.payoutSummary.lastWeekStart)
                      : '—'}
                  </span>
                </div>

                <div>
                  <span className="block text-zinc-500">Last Paid At</span>
                  <span className="mt-0.5 block font-mono text-zinc-900">
                    {item.payoutSummary.lastPaidAt
                      ? formatDateTime(item.payoutSummary.lastPaidAt)
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleRewardSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="reward-level-id"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Level ID
                </label>
                <input
                  id="reward-level-id"
                  type="number"
                  min={1}
                  step={1}
                  value={rewardLevelId}
                  onChange={(e) => {
                    setRewardLevelId(e.target.value);
                    if (rewardFormError) setRewardFormError('');
                  }}
                  placeholder="1"
                  className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reward-amount"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Amount
                </label>
                <input
                  id="reward-amount"
                  type="number"
                  min={0}
                  step="any"
                  value={rewardAmount}
                  onChange={(e) => {
                    setRewardAmount(e.target.value);
                    if (rewardFormError) setRewardFormError('');
                  }}
                  placeholder="500"
                  className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reward-unit"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Unit
                </label>
                <input
                  id="reward-unit"
                  type="text"
                  value={rewardUnit}
                  onChange={(e) => {
                    setRewardUnit(e.target.value);
                    if (rewardFormError) setRewardFormError('');
                  }}
                  placeholder="MST"
                  className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reward-note"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Note
              </label>
              <input
                id="reward-note"
                type="text"
                value={rewardNote}
                onChange={(e) => setRewardNote(e.target.value)}
                placeholder="Week 1 builder reward"
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reward-tx-hash"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Transaction Hash (txHash)
              </label>
              <input
                id="reward-tx-hash"
                type="text"
                value={rewardTxHash}
                onChange={(e) => setRewardTxHash(e.target.value)}
                placeholder="0xabc123..."
                className="w-full h-10 rounded-md border border-zinc-300 bg-white px-3 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
              />
            </div>

            {rewardFormError && (
              <p role="alert" className="text-xs text-rose-700">
                {rewardFormError}
              </p>
            )}

            <div className="pt-1">
              <button
                type="submit"
                disabled={isSubmittingReward}
                className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isSubmittingReward ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Award className="h-3.5 w-3.5" />
                    <span>Rewards</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {item.payouts && item.payouts.length > 0 && (
            <div className="border-t border-zinc-200 pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-zinc-900">
                Recorded Reward Payouts
              </h3>
              <div className="space-y-2.5">
                {item.payouts.map((payout, idx) => (
                  <div
                    key={`${payout.txHash ?? 'payout'}-${idx}`}
                    className="rounded-md border border-zinc-200 bg-zinc-50/70 px-4 py-3 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-zinc-900">
                        Level {payout.levelId} · {payout.amount} {payout.unit}
                      </span>
                      {(payout.weekStart || payout.createdAt) && (
                        <span className="font-mono text-[11px] text-zinc-500">
                          {payout.weekStart
                            ? `Week of ${payout.weekStart}`
                            : formatDateTime(payout.createdAt ?? '')}
                        </span>
                      )}
                    </div>
                    {payout.note && (
                      <p className="text-zinc-700">{payout.note}</p>
                    )}
                    {payout.txHash && (
                      <p className="font-mono text-[11px] text-zinc-500 break-all">
                        txHash: {payout.txHash}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  const visibleSections =
    activeSection === 'all' || activeSection === 'remarks'
      ? groupedSections
      : groupedSections.filter((s) => s.id === activeSection);

  const handleSendRemarkSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = messageInput.trim();
    if (!trimmed) return;
    onSendRemark(item.reviewKey, trimmed);
    setMessageInput('');
  };

  const handleConfirmReject = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      setRejectError(
        'Please write a rejection reason so the founder knows what to update and resubmit.'
      );
      return;
    }
    setRejectError('');
    setRejectOpen(false);
    onRejectLevel(item.reviewKey, trimmed);
  };

  const jumpToRemarkComposer = () => {
    setActiveSection('remarks');
    setTimeout(() => {
      remarkInputRef.current?.focus();
    }, 30);
  };

  const isSubmittingDecision = reviewSubmittingKey === item.reviewKey;
  const nextLevelOutcome =
    item.level.levelId >= 7
      ? 'Program Certified'
      : `Level ${item.level.levelId + 1} unlocked`;

  return (
    <section className="flex h-full flex-col bg-white">
      <div className="shrink-0 border-b border-zinc-200 px-6 pt-5 sm:px-8">
        <button
          type="button"
          onClick={onBackMobile}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 lg:hidden"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to list</span>
        </button>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span className="font-medium text-zinc-700">{item.level.title}</span>
              <span aria-hidden="true">·</span>
              <span>{item.teamName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatDateTime(item.level.submittedAt)}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
                {item.projectName}
              </h2>
              <span
                className={`text-xs font-medium ${
                  item.status === 'approved'
                    ? 'text-emerald-700'
                    : item.status === 'rejected'
                      ? 'text-rose-700'
                      : 'text-amber-700'
                }`}
              >
                {item.status === 'approved'
                  ? `Approved · ${item.level.name} badge granted (${nextLevelOutcome})`
                  : item.status === 'rejected'
                    ? 'Rejected · Returned for resubmission'
                    : 'Pending Review'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 text-sm text-zinc-600">
              <span>{item.founderName}</span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <a
                href={`mailto:${item.founderEmail}`}
                className="inline-flex items-center gap-1 text-zinc-600 hover:text-blue-600"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{item.founderEmail}</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={jumpToRemarkComposer}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5 text-zinc-500" />
              <span>Remark ({item.remarks.length})</span>
            </button>

            <button
              type="button"
              disabled={isSubmittingDecision}
              onClick={() => setRejectOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reject</span>
            </button>

            <button
              type="button"
              disabled={item.status === 'approved' || isSubmittingDecision}
              onClick={() =>
                onApproveLevel(
                  item.reviewKey,
                  messageInput.trim() || undefined
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:bg-emerald-700 disabled:opacity-95 transition-colors whitespace-nowrap"
            >
              {isSubmittingDecision ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>
                {isSubmittingDecision
                  ? 'Submitting...'
                  : item.status === 'approved'
                    ? 'Approved'
                    : 'Approve'}
              </span>
            </button>
          </div>
        </div>

        {rejectOpen && (
          <form
            onSubmit={handleConfirmReject}
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50/40 p-4 space-y-3"
          >
            <div>
              <label
                htmlFor="rejection-reason-input"
                className="block text-xs font-medium text-rose-900"
              >
                Rejection Reason — sent to {item.founderName} so they can update and resubmit {item.level.title}
              </label>
              <textarea
                id="rejection-reason-input"
                rows={2}
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (rejectError) setRejectError('');
                }}
                placeholder="State clearly what needs to be fixed or clarified..."
                className="mt-1.5 w-full rounded-md border border-rose-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-rose-500 focus:outline-none"
              />
              {rejectError && (
                <p className="mt-1 text-xs text-rose-700">{rejectError}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectOpen(false);
                  setRejectError('');
                }}
                className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingDecision}
                className="rounded-md bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isSubmittingDecision
                  ? 'Submitting...'
                  : 'Send Rejection & Return Level'}
              </button>
            </div>
          </form>
        )}

        {!rejectOpen && item.status === 'rejected' && item.rejectionReason && (
          <div className="mt-4 border-t border-rose-100 pt-3 text-sm text-rose-800">
            <span className="font-medium">Rejection reason: </span>
            <span>{item.rejectionReason}</span>
          </div>
        )}

        <div className="mt-5 flex items-center gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSection('all')}
            className={`pb-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'all'
                ? 'border-b-2 border-zinc-900 text-zinc-900'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            All Responses ({item.level.fields.length})
          </button>

          {groupedSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveSection(section.id)}
              className={`pb-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeSection === section.id
                  ? 'border-b-2 border-zinc-900 text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {section.id} · {section.title}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setActiveSection('remarks')}
            className={`pb-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'remarks'
                ? 'border-b-2 border-zinc-900 text-zinc-900'
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Remarks ({item.remarks.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 sm:px-8">
        {activeSection !== 'remarks' && (
          <div className="divide-y divide-zinc-200">
            {visibleSections.map((section) => (
              <div key={section.id} className="py-6 space-y-4">
                <h3 className="font-display text-sm font-semibold text-zinc-900">
                  {section.id} — {section.title}
                </h3>

                <dl className="divide-y divide-zinc-100">
                  {section.fields.map((field) => (
                    <div
                      key={field.key}
                      className="py-3.5 first:pt-0 last:pb-0 grid grid-cols-1 gap-1.5 md:grid-cols-12 md:gap-8"
                    >
                      <dt className="md:col-span-5 text-xs font-medium leading-relaxed text-zinc-500">
                        {field.label}
                      </dt>
                      <dd className="md:col-span-7">
                        <FieldValueDisplay
                          rawValue={item.level.data[field.key]}
                        />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-zinc-200 py-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-zinc-900">
              Remarks & Messages
            </h3>
            <span className="text-xs text-zinc-500">
              To {item.founderName} ({item.founderEmail})
            </span>
          </div>

          {item.remarks.length > 0 ? (
            <div className="space-y-2.5">
              {item.remarks.map((remark) => (
                <div
                  key={remark.id}
                  className="rounded-md border border-zinc-200 bg-zinc-50/60 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-zinc-900">
                      {remark.author}
                      {remark.actionTag === 'approve' && (
                        <span className="ml-2 text-emerald-700 font-normal">
                          · Approved
                        </span>
                      )}
                      {remark.actionTag === 'reject' && (
                        <span className="ml-2 text-rose-700 font-normal">
                          · Rejected
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                      {formatDateTime(remark.sentAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 whitespace-pre-line">
                    {remark.message}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              No remarks sent yet regarding {item.projectName}.
            </p>
          )}

          <form onSubmit={handleSendRemarkSubmit} className="space-y-2.5 pt-1">
            <textarea
              ref={remarkInputRef}
              rows={3}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder={`Write a remark or message to ${item.founderName} regarding ${item.projectName}...`}
              aria-label="Write remark message"
              className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!messageInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
              >
                <Send className="h-3.5 w-3.5 text-zinc-600" />
                <span>Send Remark</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
