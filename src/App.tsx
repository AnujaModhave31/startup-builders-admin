import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiLevelSubmission,
  ApiReviewRecord,
  ApiReviewsResponse,
  FieldDef,
  LevelDecisionStatus,
  LevelSubmission,
  MilestoneDef,
  ProjectLevelReview,
  ProjectRemark,
  ReviewFilterTab,
  RewardPayoutPayload,
  RewardPayoutRecord,
  RewardPayoutSummary,
} from './types/review';
import { LEVEL_1_FIELDS, LEVEL_1_MILESTONES } from './data/staticReviews';
import { ReviewHeader } from './components/ReviewHeader';
import { ReviewListPane } from './components/ReviewListPane';
import { LevelDetailPane } from './components/LevelDetailPane';
import { AdminUser, LoginPage } from './components/LoginPage';
import {
  adminFetch,
  clearAdminToken,
  getAdminToken,
  saveAdminToken,
} from './lib/api';

interface DecisionOverride {
  status: LevelDecisionStatus;
  rejectionReason?: string;
  reviewedAt?: string;
}

const DECISIONS_STORAGE_KEY = 'builders_static_review_decisions_v3';
const REMARKS_STORAGE_KEY = 'builders_static_review_remarks_v2';
const AUTH_STORAGE_KEY = 'builders_admin_session_v1';

function loadAuthState(): boolean {
  try {
    return Boolean(sessionStorage.getItem(AUTH_STORAGE_KEY) || getAdminToken());
  } catch {
    return Boolean(getAdminToken());
  }
}

function formatFieldKeyLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (ch) => ch.toUpperCase());
}

function resolveLevelSubmission(raw: ApiLevelSubmission): LevelSubmission {
  const safeData: Record<string, string> = {};
  if (raw.data && typeof raw.data === 'object') {
    Object.entries(raw.data).forEach(([key, value]) => {
      safeData[key] = value == null ? '' : String(value);
    });
  }

  if (
    Array.isArray(raw.fields) &&
    raw.fields.length > 0 &&
    Array.isArray(raw.milestones) &&
    raw.milestones.length > 0
  ) {
    return {
      ...raw,
      data: safeData,
      fields: raw.fields,
      milestones: raw.milestones,
    };
  }

  const dataKeys = Object.keys(safeData);
  const level1KeySet = new Set(LEVEL_1_FIELDS.map((f) => f.key));
  const usesLevel1Schema =
    raw.levelId === 1 || dataKeys.some((key) => level1KeySet.has(key));

  const fields: FieldDef[] = usesLevel1Schema ? [...LEVEL_1_FIELDS] : [];
  const milestones: MilestoneDef[] = usesLevel1Schema
    ? [...LEVEL_1_MILESTONES]
    : [];

  const knownKeys = new Set(fields.map((f) => f.key));
  const extraKeys = dataKeys.filter((key) => !knownKeys.has(key));

  if (extraKeys.length > 0) {
    const extraMilestoneId = usesLevel1Schema ? 'M_EXTRA' : 'M1';
    milestones.push({
      id: extraMilestoneId,
      title: usesLevel1Schema
        ? 'Additional Details'
        : raw.title || `Level ${raw.levelId}`,
    });
    extraKeys.forEach((key) => {
      fields.push({
        key,
        label: formatFieldKeyLabel(key),
        milestone: extraMilestoneId,
      });
    });
  }

  return {
    ...raw,
    data: safeData,
    fields,
    milestones,
  };
}

function normalizeReviews(response: ApiReviewsResponse): ProjectLevelReview[] {
  const normalized: ProjectLevelReview[] = [];
  const list = Array.isArray(response?.reviews) ? response.reviews : [];

  list.forEach((review) => {
    const pending = Array.isArray(review.pendingLevels)
      ? review.pendingLevels
      : [];
    pending.forEach((rawLevel) => {
      const level = resolveLevelSubmission(rawLevel);
      normalized.push({
        reviewKey: `${review.id}::${level.levelId}`,
        projectId: review.id,
        founderName: review.founderName,
        founderEmail: review.founderEmail,
        teamName: review.teamName,
        projectName: review.projectName,
        level,
        status: 'pending_review',
        remarks: [],
      });
    });

    const reviewed = Array.isArray(review.reviewedLevels)
      ? review.reviewedLevels
      : [];
    reviewed.forEach((rawLevel) => {
      const level = resolveLevelSubmission(rawLevel);
      normalized.push({
        reviewKey: `${review.id}::${level.levelId}`,
        projectId: review.id,
        founderName: review.founderName,
        founderEmail: review.founderEmail,
        teamName: review.teamName,
        projectName: review.projectName,
        level,
        status: 'approved',
        remarks: [
          {
            id: `initial-${review.id}-${level.levelId}`,
            author: 'Program Reviewer',
            message: `${level.title} approved — ${level.name} badge granted and next level unlocked.`,
            sentAt: level.submittedAt,
            actionTag: 'approve',
          },
        ],
      });
    });
  });

  return normalized;
}

const REWARD_META_IGNORED_KEYS = new Set([
  'id',
  '_id',
  'projectId',
  'projectName',
  'founderName',
  'founderEmail',
  'teamName',
  'levelId',
  'levelName',
  'levelTitle',
  'name',
  'title',
  'status',
  'submittedAt',
  'reviewedAt',
  'rejectionReason',
  'remarks',
  'data',
  'fields',
  'milestones',
  'pendingLevels',
  'reviewedLevels',
  'project',
  'founder',
  'user',
  'level',
]);

function extractRewardsArray(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return null;

  const obj = payload as Record<string, unknown>;
  for (const key of ['rewards', 'projects', 'reviews', 'items', 'data']) {
    const val = obj[key];
    if (Array.isArray(val)) return val;
  }

  if (obj.data && typeof obj.data === 'object') {
    const nested = obj.data as Record<string, unknown>;
    for (const key of ['rewards', 'projects', 'reviews', 'items']) {
      if (Array.isArray(nested[key])) return nested[key] as unknown[];
    }
  }

  return null;
}

const LEVEL_NAMES_BY_ID: Record<number, string> = {
  1: 'Genesis',
  2: 'Builder',
  3: 'Creator',
  4: 'Prototyper',
  5: 'Launcher',
  6: 'Mainnet',
  7: 'Pioneer',
};

function parsePayoutSummary(rawPayouts: unknown): RewardPayoutSummary | undefined {
  if (!rawPayouts || typeof rawPayouts !== 'object' || Array.isArray(rawPayouts)) {
    return undefined;
  }

  const obj = rawPayouts as Record<string, unknown>;
  const rawTotals = Array.isArray(obj.totals) ? obj.totals : [];
  const totals = rawTotals
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t) => ({
      unit: String(t.unit ?? 'MST'),
      amount: Number(t.amount ?? 0),
    }))
    .filter((t) => Number.isFinite(t.amount));

  const count = Number(obj.count ?? totals.length ?? 0);
  return {
    count: Number.isFinite(count) ? count : 0,
    totals,
    lastWeekStart:
      typeof obj.lastWeekStart === 'string' ? obj.lastWeekStart : undefined,
    lastPaidAt:
      typeof obj.lastPaidAt === 'string' ? obj.lastPaidAt : undefined,
  };
}

function normalizeRewards(payload: unknown): ProjectLevelReview[] {
  const list = extractRewardsArray(payload);
  if (!list) return [];

  const byKey = new Map<string, ProjectLevelReview>();

  list.forEach((rawItem, index) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const item = rawItem as Record<string, unknown>;

    if (
      Array.isArray(item.reviewedLevels) ||
      Array.isArray(item.pendingLevels)
    ) {
      const record = item as unknown as ApiReviewsResponse['reviews'][number];
      const mapped = normalizeReviews({ reviews: [record] });
      mapped.forEach((entry) => {
        const rawLevelObj = entry.level as unknown as Record<string, unknown>;
        byKey.set(entry.reviewKey, {
          ...entry,
          status: entry.status === 'pending_review' ? 'approved' : entry.status,
          source: 'reward',
          rewarded: Boolean(
            rawLevelObj.rewarded ?? item.rewarded ?? item.isRewarded ?? false
          ),
          rewardedAt:
            typeof rawLevelObj.rewardedAt === 'string'
              ? rawLevelObj.rewardedAt
              : undefined,
          payoutSummary: parsePayoutSummary(rawLevelObj.payouts),
          remarks: [],
        });
      });
      return;
    }

    const projectObj =
      item.project && typeof item.project === 'object'
        ? (item.project as Record<string, unknown>)
        : null;
    const founderObj =
      item.founder && typeof item.founder === 'object'
        ? (item.founder as Record<string, unknown>)
        : item.user && typeof item.user === 'object'
          ? (item.user as Record<string, unknown>)
          : null;

    const projectId = String(
      item.projectId ??
        projectObj?._id ??
        projectObj?.id ??
        item._id ??
        item.id ??
        `reward-${index}`
    );
    const projectName = String(
      item.projectName ??
        projectObj?.projectName ??
        projectObj?.name ??
        item.startupName ??
        'Untitled Project'
    );
    const founderName = String(
      item.founderName ??
        founderObj?.name ??
        founderObj?.fullName ??
        'Builder'
    );
    const founderEmail = String(
      item.founderEmail ?? founderObj?.email ?? ''
    );
    const teamName = String(
      item.teamName ?? projectObj?.teamName ?? projectName
    );

    if (Array.isArray(item.levels)) {
      item.levels.forEach((rawLevel) => {
        if (!rawLevel || typeof rawLevel !== 'object') return;
        const lvl = rawLevel as Record<string, unknown>;
        const rawLevelId = Number(lvl.levelId ?? 1);
        const levelId =
          Number.isFinite(rawLevelId) && rawLevelId > 0 ? rawLevelId : 1;
        const defaultLevelName =
          LEVEL_NAMES_BY_ID[levelId] ?? `Stage ${levelId}`;
        const levelName = String(
          lvl.name ?? lvl.levelName ?? defaultLevelName
        );
        const levelTitle = String(
          lvl.title ?? lvl.levelTitle ?? `Level ${levelId} — ${levelName}`
        );
        const approvedAt =
          typeof lvl.approvedAt === 'string' ? lvl.approvedAt : '';
        const rewardedAt =
          typeof lvl.rewardedAt === 'string' ? lvl.rewardedAt : undefined;
        const submittedAt = approvedAt || rewardedAt || '';

        const level = resolveLevelSubmission({
          levelId,
          name: levelName,
          title: levelTitle,
          submittedAt,
          data:
            lvl.data && typeof lvl.data === 'object'
              ? (lvl.data as Record<string, string>)
              : {},
        });

        const payoutSummary = parsePayoutSummary(lvl.payouts);
        const rewarded = Boolean(lvl.rewarded ?? false);
        const reviewKey = `${projectId}::${levelId}`;

        byKey.set(reviewKey, {
          reviewKey,
          projectId,
          founderName,
          founderEmail,
          teamName,
          projectName,
          level,
          status: 'approved',
          rewarded,
          rewardedAt,
          payoutSummary,
          payouts: Array.isArray(lvl.payouts)
            ? (lvl.payouts as RewardPayoutRecord[])
            : [],
          source: 'reward',
          reviewedAt: approvedAt || rewardedAt || undefined,
          remarks: [],
        });
      });
      return;
    }

    const levelObj =
      item.level && typeof item.level === 'object'
        ? (item.level as Record<string, unknown>)
        : null;

    const rawLevelId = Number(
      levelObj?.levelId ?? item.levelId ?? item.level ?? 1
    );
    const levelId = Number.isFinite(rawLevelId) && rawLevelId > 0 ? rawLevelId : 1;
    const defaultLevelName = LEVEL_NAMES_BY_ID[levelId] ?? `Stage ${levelId}`;
    const levelName = String(
      levelObj?.name ??
        item.levelName ??
        item.name ??
        item.badge ??
        defaultLevelName
    );
    const levelTitle = String(
      levelObj?.title ??
        item.levelTitle ??
        item.title ??
        `Level ${levelId} — ${levelName}`
    );
    const submittedAt = String(
      levelObj?.submittedAt ??
        item.submittedAt ??
        item.reviewedAt ??
        item.grantedAt ??
        item.createdAt ??
        ''
    );

    const rawStatus = String(item.status ?? '').toLowerCase();
    const status: LevelDecisionStatus =
      rawStatus === 'rejected' ? 'rejected' : 'approved';

    let data: Record<string, string> = {};
    if (levelObj?.data && typeof levelObj.data === 'object') {
      data = levelObj.data as Record<string, string>;
    } else if (item.data && typeof item.data === 'object') {
      data = item.data as Record<string, string>;
    } else {
      Object.entries(item).forEach(([k, v]) => {
        if (REWARD_META_IGNORED_KEYS.has(k) || v == null || typeof v === 'object') {
          return;
        }
        data[k] = String(v);
      });
    }

    const level = resolveLevelSubmission({
      levelId,
      name: levelName,
      title: levelTitle,
      submittedAt,
      data,
      fields: Array.isArray(levelObj?.fields)
        ? (levelObj.fields as FieldDef[])
        : Array.isArray(item.fields)
          ? (item.fields as FieldDef[])
          : undefined,
      milestones: Array.isArray(levelObj?.milestones)
        ? (levelObj.milestones as MilestoneDef[])
        : Array.isArray(item.milestones)
          ? (item.milestones as MilestoneDef[])
          : undefined,
    });

    const rejectionReason =
      typeof item.rejectionReason === 'string' && item.rejectionReason.trim()
        ? item.rejectionReason.trim()
        : undefined;

    const rawRemarks = Array.isArray(item.remarks) ? item.remarks : [];
    const remarks: ProjectRemark[] = rawRemarks
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, rIdx): ProjectRemark => ({
        id: String(r.id ?? r._id ?? `reward-remark-${projectId}-${levelId}-${rIdx}`),
        author: String(r.author ?? 'Program Reviewer'),
        message: String(r.message ?? ''),
        sentAt: String(r.sentAt ?? r.createdAt ?? submittedAt),
        actionTag:
          r.actionTag === 'approve' || r.actionTag === 'reject'
            ? r.actionTag
            : undefined,
      }))
      .filter((r) => r.message.trim().length > 0);

    const payoutSummary = parsePayoutSummary(item.payouts);
    const rewarded = Boolean(item.rewarded ?? item.isRewarded ?? false);
    const rewardedAt =
      typeof item.rewardedAt === 'string' ? item.rewardedAt : undefined;

    const rawPayouts = Array.isArray(item.payouts)
      ? item.payouts
      : Array.isArray(item.rewardPayouts)
        ? item.rewardPayouts
        : [];
    const payouts: RewardPayoutRecord[] = rawPayouts
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
      .map((p) => ({
        levelId: Number(p.levelId ?? levelId),
        amount: Number(p.amount ?? 0),
        unit: String(p.unit ?? 'MST'),
        weekStart: typeof p.weekStart === 'string' ? p.weekStart : undefined,
        note: typeof p.note === 'string' ? p.note : undefined,
        txHash: typeof p.txHash === 'string' ? p.txHash : undefined,
        createdAt: typeof p.createdAt === 'string' ? p.createdAt : undefined,
      }));

    if (payouts.length === 0 && item.amount != null) {
      payouts.push({
        levelId,
        amount: Number(item.amount),
        unit: String(item.unit ?? 'MST'),
        weekStart: typeof item.weekStart === 'string' ? item.weekStart : undefined,
        note: typeof item.note === 'string' ? item.note : undefined,
        txHash: typeof item.txHash === 'string' ? item.txHash : undefined,
        createdAt: submittedAt || undefined,
      });
    }

    const reviewKey = `${projectId}::${levelId}`;
    byKey.set(reviewKey, {
      reviewKey,
      projectId,
      founderName,
      founderEmail,
      teamName,
      projectName,
      level,
      status,
      rewarded,
      rewardedAt,
      payoutSummary,
      payouts,
      source: 'reward',
      rejectionReason,
      reviewedAt:
        typeof item.reviewedAt === 'string' ? item.reviewedAt : submittedAt || undefined,
      remarks: [],
    });
  });

  return Array.from(byKey.values());
}

function mergeReviewsAndRewards(
  reviews: ProjectLevelReview[],
  rewards: ProjectLevelReview[]
): ProjectLevelReview[] {
  const byKey = new Map<string, ProjectLevelReview>();
  reviews.forEach((entry) => {
    byKey.set(entry.reviewKey, { ...entry, source: entry.source ?? 'review' });
  });
  rewards.forEach((entry) => {
    const existing = byKey.get(entry.reviewKey);
    if (!existing) {
      byKey.set(entry.reviewKey, entry);
    } else if (existing.status !== 'pending_review') {
      byKey.set(entry.reviewKey, {
        ...existing,
        rewarded: entry.rewarded,
        source: 'reward',
      });
    } else {
      byKey.set(`${entry.reviewKey}::reward`, {
        ...entry,
        reviewKey: `${entry.reviewKey}::reward`,
      });
    }
  });
  return Array.from(byKey.values());
}

function loadSavedDecisions(): Record<string, DecisionOverride> {
  try {
    const raw = localStorage.getItem(DECISIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadSavedRemarks(): Record<string, ProjectRemark[]> {
  try {
    const raw = localStorage.getItem(REMARKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(loadAuthState);
  const [levelReviewItems, setLevelReviewItems] = useState<ProjectLevelReview[]>(
    []
  );
  const [rewardItems, setRewardItems] = useState<ProjectLevelReview[]>([]);
  const baseReviews = useMemo(
    () => mergeReviewsAndRewards(levelReviewItems, rewardItems),
    [levelReviewItems, rewardItems]
  );
  const [isLoadingReviews, setIsLoadingReviews] = useState<boolean>(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [reviewSubmittingKey, setReviewSubmittingKey] = useState<string | null>(
    null
  );
  const [rewardSubmittingKey, setRewardSubmittingKey] = useState<string | null>(
    null
  );

  const [decisions, setDecisions] = useState<Record<string, DecisionOverride>>(
    loadSavedDecisions
  );
  const [remarksByKey, setRemarksByKey] = useState<
    Record<string, ProjectRemark[]>
  >(loadSavedRemarks);

  const [activeTab, setActiveTab] = useState<ReviewFilterTab>('pending_review');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [mobileShowingDetail, setMobileShowingDetail] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fetchRewards = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await adminFetch('/api/admin/rewards', {
        method: 'GET',
        signal,
      });

      if (!response.ok) return;

      const payload = (await response.json().catch(() => null)) as unknown;
      if (!payload) return;

      setRewardItems(normalizeRewards(payload));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }, []);

  const fetchReviews = useCallback(async (signal?: AbortSignal) => {
    setIsLoadingReviews(true);
    setReviewsError(null);

    try {
      const [reviewsResult] = await Promise.all([
        adminFetch('/api/admin/level-reviews', {
          method: 'GET',
          signal,
        }),
        fetchRewards(signal),
      ]);

      const response = reviewsResult;

      if (response.status === 401) {
        setReviewsError(
          'Session not authorized (401) when loading /api/admin/level-reviews. Please sign in again.'
        );
        return;
      }

      const payload = (await response.json().catch(() => null)) as
        | (Partial<ApiReviewsResponse> & {
            data?: Partial<ApiReviewsResponse>;
            message?: string;
            error?: string;
          })
        | ApiReviewsResponse['reviews']
        | null;

      if (!response.ok) {
        const errPayload = Array.isArray(payload) ? null : payload;
        setReviewsError(
          errPayload?.message ||
            errPayload?.error ||
            `Failed to load reviews (HTTP ${response.status}).`
        );
        return;
      }

      const reviewsList = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.reviews)
          ? payload.reviews
          : Array.isArray(payload?.data?.reviews)
            ? payload.data.reviews
            : null;

      if (!reviewsList) {
        setReviewsError('Unexpected response format from /api/admin/level-reviews.');
        return;
      }

      const normalized = normalizeReviews({ reviews: reviewsList });
      setLevelReviewItems(normalized);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setReviewsError('Unable to reach server while loading level reviews.');
    } finally {
      if (!signal?.aborted) {
        setIsLoadingReviews(false);
      }
    }
  }, [fetchRewards]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const controller = new AbortController();
    void fetchReviews(controller.signal);
    return () => controller.abort();
  }, [isAuthenticated, fetchReviews]);

  useEffect(() => {
    try {
      localStorage.setItem(DECISIONS_STORAGE_KEY, JSON.stringify(decisions));
    } catch {
      // Ignore storage failures
    }
  }, [decisions]);

  useEffect(() => {
    try {
      localStorage.setItem(REMARKS_STORAGE_KEY, JSON.stringify(remarksByKey));
    } catch {
      // Ignore storage failures
    }
  }, [remarksByKey]);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = setTimeout(() => setStatusNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  const items = useMemo<ProjectLevelReview[]>(() => {
    return baseReviews.map((item) => {
      const override =
        item.status === 'pending_review' ? undefined : decisions[item.reviewKey];
      const savedRemarks = remarksByKey[item.reviewKey] ?? [];
      return {
        ...item,
        status: override ? override.status : item.status,
        rejectionReason: override
          ? override.rejectionReason
          : item.rejectionReason,
        reviewedAt: override ? override.reviewedAt : item.reviewedAt,
        remarks: [...item.remarks, ...savedRemarks],
      };
    });
  }, [baseReviews, decisions, remarksByKey]);

  const counts = useMemo(() => {
    return {
      pending_review: items.filter((i) => i.status === 'pending_review').length,
      reviewed: items.filter(
        (i) => i.status === 'approved' || i.status === 'rejected'
      ).length,
      all: items.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      if (activeTab === 'pending_review' && item.status !== 'pending_review') {
        return false;
      }
      if (
        activeTab === 'reviewed' &&
        item.status !== 'approved' &&
        item.status !== 'rejected'
      ) {
        return false;
      }

      if (query) {
        const haystack = [
          item.projectName,
          item.founderName,
          item.founderEmail,
          item.teamName,
          item.level.title,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [items, activeTab, searchQuery]);

  useEffect(() => {
    if (
      selectedKey &&
      !filteredItems.some((item) => item.reviewKey === selectedKey)
    ) {
      setSelectedKey(filteredItems[0]?.reviewKey ?? null);
    } else if (!selectedKey && filteredItems.length > 0) {
      setSelectedKey(filteredItems[0].reviewKey);
    }
  }, [filteredItems, selectedKey]);

  const selectedItem = useMemo(
    () => filteredItems.find((i) => i.reviewKey === selectedKey) ?? null,
    [filteredItems, selectedKey]
  );

  const handleSelectItem = (key: string) => {
    setSelectedKey(key);
    setMobileShowingDetail(true);
  };

  const appendRemark = (
    reviewKey: string,
    message: string,
    actionTag?: 'approve' | 'reject'
  ) => {
    const entry: ProjectRemark = {
      id: `remark-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      author: 'Admin Reviewer',
      message,
      sentAt: new Date().toISOString(),
      actionTag,
    };
    setRemarksByKey((prev) => ({
      ...prev,
      [reviewKey]: [...(prev[reviewKey] ?? []), entry],
    }));
  };

  const handleSendRemark = (reviewKey: string, message: string) => {
    const target = items.find((i) => i.reviewKey === reviewKey);
    if (!target || !message.trim()) return;

    appendRemark(reviewKey, message.trim());
    setStatusNotice(
      `Remark sent to ${target.founderName} regarding ${target.projectName}.`
    );
  };

  const submitLevelDecision = async (
    reviewKey: string,
    action: 'approve' | 'reject',
    noteOrReason?: string
  ) => {
    const target = items.find((i) => i.reviewKey === reviewKey);
    if (!target) return;

    const reasonText = noteOrReason?.trim() || '';
    if (action === 'reject' && !reasonText) return;

    setReviewSubmittingKey(reviewKey);
    setReviewsError(null);

    try {
      const response = await adminFetch(
        `/api/admin/level-reviews/${encodeURIComponent(target.projectId)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(
            action === 'approve'
              ? { levelId: target.level.levelId, action: 'approve' }
              : {
                  levelId: target.level.levelId,
                  action: 'reject',
                  reason: reasonText,
                }
          ),
        }
      );

      if (response.status === 401) {
        setReviewsError(
          'Session not authorized (401) when submitting level review. Please sign in again.'
        );
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        project?: ApiReviewRecord;
        message?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        setReviewsError(
          payload?.message ||
            payload?.error ||
            `Failed to ${action} level (HTTP ${response.status}).`
        );
        return;
      }

      if (payload?.project) {
        const updatedEntries = normalizeReviews({ reviews: [payload.project] });
        setLevelReviewItems((prev) => [
          ...prev.filter((entry) => entry.projectId !== target.projectId),
          ...updatedEntries,
        ]);
      } else {
        setLevelReviewItems((prev) =>
          prev.filter((entry) => entry.reviewKey !== reviewKey)
        );
      }

      setDecisions((prev) => {
        if (!(reviewKey in prev)) return prev;
        const next = { ...prev };
        delete next[reviewKey];
        return next;
      });

      if (action === 'approve') {
        const note =
          reasonText ||
          `Approved ${target.level.title}. ${target.level.name} badge granted and ${
            target.level.levelId >= 7
              ? 'program certified'
              : `Level ${target.level.levelId + 1} unlocked`
          }.`;
        appendRemark(reviewKey, note, 'approve');
        setStatusNotice(
          `${target.projectName}: ${target.level.title} approved — badge granted and next level unlocked.`
        );
      } else {
        appendRemark(reviewKey, reasonText, 'reject');
        setStatusNotice(
          `${target.projectName}: ${target.level.title} rejected and returned to ${target.founderName} for resubmission.`
        );
      }

      void fetchReviews();
    } catch {
      setReviewsError(
        `Unable to reach server while trying to ${action} level.`
      );
    } finally {
      setReviewSubmittingKey(null);
    }
  };

  const handleApproveLevel = (reviewKey: string, remarkMessage?: string) => {
    void submitLevelDecision(reviewKey, 'approve', remarkMessage);
  };

  const handleRejectLevel = (reviewKey: string, rejectionReason: string) => {
    void submitLevelDecision(reviewKey, 'reject', rejectionReason);
  };

  const handleGrantReward = async (
    target: ProjectLevelReview,
    rewardPayload: RewardPayoutPayload
  ) => {
    setRewardSubmittingKey(target.reviewKey);
    setReviewsError(null);

    try {
      const requestBody: Record<string, unknown> = {
        levelId: rewardPayload.levelId,
        amount: rewardPayload.amount,
        unit: rewardPayload.unit,
      };
      if (rewardPayload.note) {
        requestBody.note = rewardPayload.note;
      }
      if (rewardPayload.txHash) {
        requestBody.txHash = rewardPayload.txHash;
      }

      const response = await adminFetch(
        `/api/admin/rewards/${encodeURIComponent(target.projectId)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (response.status === 401) {
        setReviewsError(
          'Session not authorized (401) when calling /api/admin/rewards. Please sign in again.'
        );
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        if (response.status === 409) {
          setReviewsError(
            payload?.message ||
              payload?.error ||
              'A reward payout has already been recorded for this level this week (409).'
          );
          return;
        }
        setReviewsError(
          payload?.message ||
            payload?.error ||
            `Failed to grant reward (HTTP ${response.status}).`
        );
        return;
      }

      const newPayout: RewardPayoutRecord = {
        levelId: rewardPayload.levelId,
        amount: rewardPayload.amount,
        unit: rewardPayload.unit,
        note: rewardPayload.note,
        txHash: rewardPayload.txHash,
        createdAt: new Date().toISOString(),
      };

      const nowIso = new Date().toISOString();
      const applyRewardPayout = (entry: ProjectLevelReview): ProjectLevelReview => {
        if (
          entry.projectId !== target.projectId ||
          entry.level.levelId !== rewardPayload.levelId
        ) {
          return entry;
        }

        const prevSummary = entry.payoutSummary;
        const nextTotals = [...(prevSummary?.totals ?? [])];
        const existingTotalIdx = nextTotals.findIndex(
          (t) => t.unit === rewardPayload.unit
        );
        if (existingTotalIdx >= 0) {
          nextTotals[existingTotalIdx] = {
            ...nextTotals[existingTotalIdx],
            amount: nextTotals[existingTotalIdx].amount + rewardPayload.amount,
          };
        } else {
          nextTotals.push({
            unit: rewardPayload.unit,
            amount: rewardPayload.amount,
          });
        }

        return {
          ...entry,
          rewarded: true,
          rewardedAt: nowIso,
          payoutSummary: {
            count: (prevSummary?.count ?? 0) + 1,
            totals: nextTotals,
            lastWeekStart: prevSummary?.lastWeekStart,
            lastPaidAt: nowIso,
          },
          payouts: [newPayout, ...(entry.payouts ?? [])],
        };
      };

      setRewardItems((prev) => prev.map(applyRewardPayout));
      setLevelReviewItems((prev) => prev.map(applyRewardPayout));
      setStatusNotice(
        `${target.projectName}: ${rewardPayload.amount} ${rewardPayload.unit} reward recorded for Level ${rewardPayload.levelId}.`
      );
      void fetchRewards();
    } catch {
      setReviewsError('Unable to reach server while granting reward.');
    } finally {
      setRewardSubmittingKey(null);
    }
  };

  const handleLoginSuccess = (admin: AdminUser, token?: string) => {
    saveAdminToken(token);
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ admin }));
    } catch {
      // Ignore storage failures
    }
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    clearAdminToken();
    try {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    setLevelReviewItems([]);
    setRewardItems([]);
    setSelectedKey(null);
    setReviewsError(null);
    setStatusNotice(null);
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex min-h-screen lg:h-screen flex-col bg-zinc-50 text-zinc-900">
      <ReviewHeader
        totalPending={counts.pending_review}
        totalReviewed={counts.reviewed}
        onLogout={handleLogout}
      />

      {statusNotice && (
        <div
          role="status"
          className="border-b border-zinc-200 bg-zinc-900 px-5 py-2 text-xs text-white flex items-center justify-between"
        >
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-zinc-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {reviewsError && (
        <div
          role="alert"
          className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 flex items-center justify-between gap-3"
        >
          <span>{reviewsError}</span>
          <button
            type="button"
            onClick={() => void fetchReviews()}
            className="font-medium text-red-800 underline hover:text-red-900 shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {isLoadingReviews && baseReviews.length === 0 ? (
        <div className="flex-1 flex items-center justify-center bg-zinc-50 text-sm text-zinc-500">
          Loading level reviews...
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          <div
            className={`lg:col-span-4 xl:col-span-3 min-h-0 ${
              mobileShowingDetail ? 'hidden lg:block' : 'block'
            }`}
          >
            <ReviewListPane
              items={filteredItems}
              selectedKey={selectedKey}
              activeTab={activeTab}
              searchQuery={searchQuery}
              counts={counts}
              onTabChange={(tab) => {
                setActiveTab(tab);
                setMobileShowingDetail(false);
                if (tab === 'reviewed' || tab === 'all') {
                  void fetchRewards();
                }
              }}
              onSearchChange={setSearchQuery}
              onSelect={handleSelectItem}
            />
          </div>

          <div
            className={`lg:col-span-8 xl:col-span-9 min-h-0 ${
              mobileShowingDetail ? 'block' : 'hidden lg:block'
            }`}
          >
            <LevelDetailPane
              item={selectedItem}
              isRewardView={activeTab === 'reviewed'}
              reviewSubmittingKey={reviewSubmittingKey}
              rewardSubmittingKey={rewardSubmittingKey}
              onBackMobile={() => setMobileShowingDetail(false)}
              onApproveLevel={handleApproveLevel}
              onRejectLevel={handleRejectLevel}
              onSendRemark={handleSendRemark}
              onGrantReward={handleGrantReward}
            />
          </div>
        </div>
      )}
    </div>
  );
}
