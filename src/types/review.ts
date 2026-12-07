export interface MilestoneDef {
  id: string;
  title: string;
}

export interface FieldDef {
  key: string;
  label: string;
  milestone: string;
}

export interface ApiLevelSubmission {
  levelId: number;
  name: string;
  title: string;
  data: Record<string, string>;
  submittedAt: string;
  fields?: FieldDef[];
  milestones?: MilestoneDef[];
}

export interface LevelSubmission extends ApiLevelSubmission {
  fields: FieldDef[];
  milestones: MilestoneDef[];
}

export interface ApiReviewRecord {
  id: string;
  founderName: string;
  founderEmail: string;
  teamName: string;
  projectName: string;
  pendingLevels?: ApiLevelSubmission[];
  reviewedLevels?: ApiLevelSubmission[];
}

export interface ApiReviewsResponse {
  reviews: ApiReviewRecord[];
}

export type LevelDecisionStatus = 'pending_review' | 'approved' | 'rejected';

export type ReviewFilterTab = 'pending_review' | 'reviewed' | 'all';

export interface ProjectRemark {
  id: string;
  author: string;
  message: string;
  sentAt: string;
  actionTag?: 'approve' | 'reject';
}

export interface RewardPayoutPayload {
  levelId: number;
  amount: number;
  unit: string;
  note?: string;
  txHash?: string;
}

export interface RewardPayoutTotal {
  unit: string;
  amount: number;
}

export interface RewardPayoutSummary {
  count: number;
  totals: RewardPayoutTotal[];
  lastWeekStart?: string;
  lastPaidAt?: string;
}

export interface RewardPayoutRecord {
  levelId: number;
  amount: number;
  unit: string;
  weekStart?: string;
  note?: string;
  txHash?: string;
  createdAt?: string;
}

export interface ProjectLevelReview {
  reviewKey: string;
  projectId: string;
  founderName: string;
  founderEmail: string;
  teamName: string;
  projectName: string;
  level: LevelSubmission;
  status: LevelDecisionStatus;
  rewarded?: boolean;
  rewardedAt?: string;
  payoutSummary?: RewardPayoutSummary;
  payouts?: RewardPayoutRecord[];
  source?: 'review' | 'reward';
  rejectionReason?: string;
  reviewedAt?: string;
  remarks: ProjectRemark[];
}
