export type AnalyticsPeriod = "month" | "6m" | "year" | "custom";

export interface AnalyticsBucket {
  key: string;
  label: string;
  incomePaise: number;
  income: number;
  expensePaise: number;
  expense: number;
  netPaise: number;
  net: number;
}

export interface AnalyticsCategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  totalPaise: number;
  total: number;
  percentage: number;
  transactionCount: number;
}

export interface AnalyticsTopExpense {
  transactionId: string;
  name: string;
  amountPaise: number;
  amount: number;
  occurredAt: string;
  categoryName: string;
}

export interface AnalyticsOverviewResponse {
  period: AnalyticsPeriod;
  dateRange: {
    startDate: string;
    endDate: string;
    label: string;
  };
  totals: {
    incomePaise: number;
    income: number;
    expensePaise: number;
    expense: number;
    netSavingsPaise: number;
    netSavings: number;
    savingsRate: number;
    transactionCount: number;
  };
  comparison: {
    prevIncomePaise: number;
    prevIncome: number;
    prevExpensePaise: number;
    prevExpense: number;
    incomeChangePct: number | null;
    expenseChangePct: number | null;
  };
  buckets: AnalyticsBucket[];
  categoryBreakdown: AnalyticsCategoryBreakdownItem[];
  topExpenses: AnalyticsTopExpense[];
}

export interface MoneyHealthResponse {
  month: string;
  score: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs Attention";
  pillars: {
    savingsRate: { score: number; maxScore: number; valuePct: number };
    budgetAdherence: {
      score: number;
      maxScore: number;
      withinLimit: number;
      totalBudgets: number;
    };
    emergencyRunway: { score: number; maxScore: number; months: number };
    debtToAsset: { score: number; maxScore: number; ratio: number };
    billTimeliness: { score: number; maxScore: number; overdueCount: number };
  };
  recommendations: string[];
}

export interface CashflowForecastPoint {
  date: string;
  projectedBalancePaise: number;
  projectedBalance: number;
  scheduledBillsPaise: number;
}

export interface CashflowForecastResponse {
  horizonDays: number;
  currentBalancePaise: number;
  currentBalance: number;
  projectedEndBalancePaise: number;
  projectedEndBalance: number;
  lowestProjectedBalancePaise: number;
  lowestProjectedBalance: number;
  upcomingBillsTotalPaise: number;
  upcomingBillsTotal: number;
  avgDailyIncomePaise: number;
  avgDailyExpensePaise: number;
  safeDailySpendPaise: number;
  safeDailySpend: number;
  runwayDays: number | null;
  riskLevel: "low" | "moderate" | "high";
  timeline: CashflowForecastPoint[];
}

export interface SpendingAnomaly {
  kind: "category_spike" | "large_transaction";
  severity: "info" | "warning" | "critical";
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  currentPaise: number;
  currentAmount: number;
  baselinePaise: number;
  baselineAmount: number;
  deviationPct: number;
  transactionId?: string;
}

export interface UnusualSpendingResponse {
  month: string;
  thresholdPct: number;
  anomalyCount: number;
  anomalies: SpendingAnomaly[];
}

export interface MonthlyReportResponse {
  month: string;
  label: string;
  summary: AnalyticsOverviewResponse["totals"];
  comparison: AnalyticsOverviewResponse["comparison"];
  categoryBreakdown: AnalyticsCategoryBreakdownItem[];
  topExpenses: AnalyticsTopExpense[];
  accountsSnapshot: {
    totalBalance: number;
    totalBalancePaise: number;
    accountCount: number;
  };
  activeBudgetsCount: number;
  goalsSummary: {
    totalGoals: number;
    completedGoals: number;
    totalSavedPaise: number;
  };
}
