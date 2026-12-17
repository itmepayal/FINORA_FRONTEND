import type { BackendAccount } from "../accounts/accounts.types";
import type { BackendBudget } from "../budgets/budgets.types";
import type { LedgerTransactionType } from "../transaction/transaction.types";

export type CashflowRange = "1W" | "1M" | "3M" | "6M" | "1Y";

export interface DashboardOverviewParams {
  month?: string;
  recentLimit?: number;
  upcomingDays?: number;
}

export interface DashboardCashflowParams {
  range?: CashflowRange;
}

export interface DashboardRecentTransaction {
  _id: string;
  name: string;
  type: LedgerTransactionType;
  amount: number;
  amountPaise: number;
  currency?: string;
  occurredAt: string;
  categoryId?: string;
  accountId?: string | null;
  fromAccountId?: string | null;
  toAccountId?: string | null;
}

export interface DashboardSpendingCategory {
  categoryId: string;
  name: string;
  icon: string;
  amount: number;
  amountPaise: number;
  percentage: number;
}

export interface DashboardUpcomingBillItem {
  _id: string;
  name: string;
  amount: number;
  amountPaise: number;
  dueDate: string;
  isOverdue: boolean;
  isSubscription: boolean;
  recurrence: string;
}

export interface DashboardCurrencyBalance {
  currency: string;
  totalBalance: number;
  totalBalancePaise: number;
  totalReserved: number;
  totalReservedPaise: number;
  totalAvailableBalance: number;
  totalAvailableBalancePaise: number;
  accountCount: number;
}

export interface SafeToSpendBreakdown {
  availableBalance: number;
  availableBalancePaise: number;
  overdueUnpaidBills?: number;
  overdueUnpaidBillsPaise?: number;
  upcomingBillsDueThisMonth: number;
  upcomingBillsDueThisMonthPaise: number;
  minBuffer: number;
  minBufferPaise: number;
  isCustomBuffer: boolean;
  remainingDaysInMonth: number;
  safeToSpendToday: number;
  safeToSpendTodayPaise: number;
}

export interface DashboardOverviewResponse {
  accounts: {
    totalBalance: number;
    totalBalancePaise: number;
    totalReserved?: number;
    totalReservedPaise?: number;
    totalAvailableBalance?: number;
    totalAvailableBalancePaise?: number;
    balancesByCurrency?: DashboardCurrencyBalance[];
    totalOutstanding: number;
    totalOutstandingPaise: number;
    netWorth: number;
    netWorthPaise: number;
    accountCount: number;
    primaryAccount: BackendAccount | null;
  };
  cashflow: {
    month: string;
    totalIncome: number;
    totalIncomePaise: number;
    totalExpense: number;
    totalExpensePaise: number;
    netCashflow: number;
    netCashflowPaise: number;
    safeToSpendToday: number;
    safeToSpendTodayPaise: number;
    safeToSpendBreakdown?: SafeToSpendBreakdown;
  };
  recentTransactions: DashboardRecentTransaction[];
  spendingBreakdown: DashboardSpendingCategory[];
  budgets: {
    totalBudgets: number;
    activeBudgets: number;
    exceededBudgets: number;
    approachingBudgets: number;
    totalBudgetAmount: number;
    totalSpentAmount: number;
    overallUtilizationPercent: number;
    alerts: BackendBudget[];
  };
  goals: {
    totalGoals: number;
    activeCount: number;
    completedCount: number;
    totalTargetAmount: number;
    totalTargetPaise: number;
    totalSavedAmount: number;
    totalSavedPaise: number;
    overallProgressPercent: number;
  };
  upcomingBills: {
    count: number;
    overdueCount: number;
    totalAmount: number;
    totalPaise: number;
    items: DashboardUpcomingBillItem[];
  };
  unreadNotificationsCount: number;
}

export interface DashboardCashflowBucket {
  period: string;
  income: number;
  incomePaise: number;
  expense: number;
  expensePaise: number;
}

export interface DashboardCashflowResponse {
  range: CashflowRange;
  startDate: string;
  endDate: string;
  series: DashboardCashflowBucket[];
}
