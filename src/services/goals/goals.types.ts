export type GoalStatus = "active" | "completed" | "archived";
export type GoalAllocationDirection = "allocate" | "release";

export interface BackendGoal {
  _id: string;
  userId: string;
  name: string;
  targetAmount: number;
  targetPaise: number;
  savedAmount: number;
  savedPaise: number;
  remainingAmount: number;
  remainingPaise: number;
  progressPercent: number;
  currency: string;
  monthlyContribution: number | null;
  monthlyRequired?: number | null;
  monthlyRequiredPaise?: number | null;
  isOverdue?: boolean;
  estimatedMonthsLeft: number | null;
  targetDate: string | null;
  icon: string;
  status: GoalStatus;
  completedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface GoalsSummary {
  totalGoals: number;
  activeCount: number;
  completedCount: number;
  archivedCount: number;
  totalTargetAmount: number;
  totalTargetPaise: number;
  totalSavedAmount: number;
  totalSavedPaise: number;
}

export interface ListGoalsParams {
  page?: number;
  limit?: number;
  status?: GoalStatus;
  search?: string;
  sortBy?: "createdAt" | "targetAmount" | "progress";
  sortOrder?: "asc" | "desc";
  tzOffsetMinutes?: number;
}

export interface ListGoalsResponse {
  items: BackendGoal[];
  summary: GoalsSummary;
  pagination: GoalPaginationMeta;
}

export interface GoalContribution {
  _id: string;
  goalId: string;
  accountId: string;
  direction: GoalAllocationDirection;
  amount: number;
  amountPaise: number;
  note?: string | null;
  createdAt: string;
}

export interface GoalDetailResponse {
  goal: BackendGoal;
  recentContributions: GoalContribution[];
}

export interface GoalProgressResponse {
  goalId: string;
  name: string;
  targetAmount: number;
  targetPaise: number;
  savedAmount: number;
  savedPaise: number;
  remainingAmount: number;
  remainingPaise: number;
  progressPercent: number;
  monthlyContribution: number | null;
  monthlyRequired?: number | null;
  monthlyRequiredPaise?: number | null;
  isOverdue?: boolean;
  estimatedMonthsLeft: number | null;
  status: GoalStatus;
  allocationCount: number;
}

export interface GoalContributionsResponse {
  goalId: string;
  items: GoalContribution[];
  pagination: GoalPaginationMeta;
}

export interface CreateGoalPayload {
  name: string;
  targetAmount: number;
  currency?: string;
  monthlyContribution?: number | null;
  targetDate?: string | null;
  icon?: string;
}

export interface UpdateGoalPayload {
  name?: string;
  targetAmount?: number;
  monthlyContribution?: number | null;
  targetDate?: string | null;
  icon?: string;
}

export interface ContributeGoalPayload {
  accountId: string;
  amount: number;
  direction: GoalAllocationDirection;
  note?: string | null;
  idempotencyKey?: string;
  confirmOverTarget?: boolean;
}

export interface ContributeGoalResponse {
  goal: BackendGoal;
  contribution: GoalContribution;
}

export interface UpdateGoalStatusPayload {
  status: GoalStatus;
  archiveAction?: "release" | "keep_reserved";
}
