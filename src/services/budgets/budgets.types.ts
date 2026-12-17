export type BackendBudgetPeriod =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly"
  | "custom";

export type BudgetAlertStatus = "ok" | "warning" | "exceeded";

export interface BudgetCategoryRef {
  _id: string;
  name: string;
  icon: string;
  kind: string;
}

export type BudgetScopeType = "categories" | "all";

export interface BackendBudget {
  _id: string;
  userId: string;
  scopeType?: BudgetScopeType;
  needsScopeSelection?: boolean;
  categoryId: string | null;
  categoryIds?: string[];
  category: BudgetCategoryRef | null;
  categories?: BudgetCategoryRef[];
  name: string | null;
  limitAmount: number;
  limitPaise: number;
  spentAmount: number;
  spentPaise: number;
  remainingAmount: number;
  remainingPaise: number;
  overspentAmount: number;
  utilizationPercent: number;
  currency: string;
  period: BackendBudgetPeriod;
  alertThresholdPercent: number;
  alertThresholds: number[];
  crossedThresholds: number[];
  alertStatus: BudgetAlertStatus;
  isActive: boolean;
  windowStart: string;
  windowEnd: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListBudgetsParams {
  page?: number;
  limit?: number;
  period?: BackendBudgetPeriod;
  categoryId?: string;
  status?: BudgetAlertStatus;
  isActive?: boolean;
  search?: string;
  sortBy?: "createdAt" | "limitAmount" | "utilization";
  sortOrder?: "asc" | "desc";
  tzOffsetMinutes?: number;
}

export interface ListBudgetsResponse {
  items: BackendBudget[];
  pagination: BudgetPaginationMeta;
}

export interface BudgetSummaryParams {
  period?: BackendBudgetPeriod;
  month?: string;
  tzOffsetMinutes?: number;
}

export interface BudgetStatusCounts {
  ok: number;
  warning: number;
  exceeded: number;
}

export interface BudgetSummaryResponse {
  totalBudgets: number;
  activeBudgets: number;
  exceededBudgets: number;
  approachingBudgets: number;
  totalBudgetAmount: number;
  totalBudgetPaise: number;
  totalSpentAmount: number;
  totalSpentPaise: number;
  totalRemainingAmount: number;
  totalRemainingPaise: number;
  overallUtilizationPercent: number;
  statusCounts: BudgetStatusCounts;
  categoryUtilization: BackendBudget[];
  alerts: BackendBudget[];
  budgets: BackendBudget[];
}

export interface BudgetAlertsResponse {
  alerts: BackendBudget[];
  counts: BudgetStatusCounts;
}

export interface BudgetRecentTransaction {
  _id: string;
  name: string;
  amount: number;
  amountPaise: number;
  occurredAt: string;
  categoryId?: string;
  accountId?: string | null;
}

export interface BudgetDetailResponse {
  budget: BackendBudget;
  recentTransactions: BudgetRecentTransaction[];
}

export interface CreateBudgetPayload {
  scopeType?: BudgetScopeType;
  categoryIds?: string[];
  categoryId?: string | null;
  name?: string | null;
  limitAmount: number;
  currency?: string;
  period?: BackendBudgetPeriod;
  alertThresholdPercent?: number;
  alertThresholds?: number[];
  isActive?: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export interface UpdateBudgetPayload {
  scopeType?: BudgetScopeType;
  categoryIds?: string[];
  categoryId?: string | null;
  name?: string | null;
  limitAmount?: number;
  currency?: string;
  period?: BackendBudgetPeriod;
  alertThresholdPercent?: number;
  alertThresholds?: number[];
  isActive?: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export interface BudgetProgressResponse {
  budgetId: string;
  budgetAmount: number;
  limitPaise: number;
  totalSpending: number;
  spentPaise: number;
  remainingBalance: number;
  remainingPaise: number;
  overspentAmount: number;
  spendingPercentage: number;
  dailyAverageSpending: number;
  dailyAveragePaise: number;
  categorySpending: {
    categoryId: string;
    categoryName: string;
    spentAmount: number;
    spentPaise: number;
  } | null;
  budgetStatus: {
    isActive: boolean;
    period: BackendBudgetPeriod;
    windowStart: string;
    windowEnd: string;
    elapsedDays: number;
    totalDays: number;
  };
  alertThresholdStatus: {
    alertStatus: BudgetAlertStatus;
    alertThresholdPercent: number;
    alertThresholds: number[];
    crossedThresholds: number[];
    nextThreshold: number | null;
  };
}

export interface BudgetTransactionsParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  sortOrder?: "asc" | "desc";
}

export interface BudgetTransactionsResponse {
  budgetId: string;
  windowStart: string;
  windowEnd: string;
  items: BudgetRecentTransaction[];
  pagination: BudgetPaginationMeta;
}
