import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import * as dashboardApi from "../dashboard.api";
import type {
  DashboardCashflowResponse,
  DashboardOverviewResponse,
} from "../dashboard.types";

const sampleOverview: DashboardOverviewResponse = {
  accounts: {
    totalBalance: 50000,
    totalBalancePaise: 5000000,
    totalReserved: 5000,
    totalReservedPaise: 500000,
    totalAvailableBalance: 45000,
    totalAvailableBalancePaise: 4500000,
    balancesByCurrency: [
      {
        currency: "INR",
        totalBalance: 50000,
        totalBalancePaise: 5000000,
        totalReserved: 5000,
        totalReservedPaise: 500000,
        totalAvailableBalance: 45000,
        totalAvailableBalancePaise: 4500000,
        accountCount: 1,
      },
    ],
    totalOutstanding: 0,
    totalOutstandingPaise: 0,
    netWorth: 50000,
    netWorthPaise: 5000000,
    accountCount: 1,
    primaryAccount: null,
  },
  cashflow: {
    month: "2026-12",
    totalIncome: 20000,
    totalIncomePaise: 2000000,
    totalExpense: 1500,
    totalExpensePaise: 150000,
    netCashflow: 18500,
    netCashflowPaise: 1850000,
    safeToSpendToday: 48500,
    safeToSpendTodayPaise: 4850000,
  },
  recentTransactions: [],
  spendingBreakdown: [],
  budgets: {
    totalBudgets: 1,
    activeBudgets: 1,
    exceededBudgets: 0,
    approachingBudgets: 0,
    totalBudgetAmount: 5000,
    totalSpentAmount: 1500,
    overallUtilizationPercent: 30,
    alerts: [],
  },
  goals: {
    totalGoals: 1,
    activeCount: 1,
    completedCount: 0,
    totalTargetAmount: 10000,
    totalTargetPaise: 1000000,
    totalSavedAmount: 4000,
    totalSavedPaise: 400000,
    overallProgressPercent: 40,
  },
  upcomingBills: {
    count: 1,
    overdueCount: 0,
    totalAmount: 999,
    totalPaise: 99900,
    items: [],
  },
  unreadNotificationsCount: 0,
};

const sampleCashflow: DashboardCashflowResponse = {
  range: "1M",
  startDate: "2026-11-16T00:00:00.000Z",
  endDate: "2026-12-15T23:59:59.999Z",
  series: [
    {
      period: "2026-12-15",
      income: 20000,
      incomePaise: 2000000,
      expense: 1500,
      expensePaise: 150000,
    },
  ],
};

describe("useDashboardStore — Dashboard API Integration", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useDashboardStore.getState().resetStore();
  });

  it("fetches overview and cashflow and skips duplicate cashflow fetches for same range", async () => {
    const ovSpy = jest
      .spyOn(dashboardApi, "getDashboardOverviewApi")
      .mockResolvedValue(sampleOverview);
    const cfSpy = jest
      .spyOn(dashboardApi, "getDashboardCashflowApi")
      .mockResolvedValue(sampleCashflow);

    await useDashboardStore.getState().fetchOverview({ recentLimit: 4 });
    await useDashboardStore.getState().fetchCashflow("1M");
    await useDashboardStore.getState().fetchCashflow("1M");

    expect(ovSpy).toHaveBeenCalledTimes(1);
    expect(cfSpy).toHaveBeenCalledTimes(1);
    expect(useDashboardStore.getState().overview?.accounts.totalBalance).toBe(50000);
    expect(useDashboardStore.getState().cashflow?.series).toHaveLength(1);
  });

  it("refreshDashboard forces both overview and cashflow reload", async () => {
    const ovSpy = jest
      .spyOn(dashboardApi, "getDashboardOverviewApi")
      .mockResolvedValue(sampleOverview);
    const cfSpy = jest
      .spyOn(dashboardApi, "getDashboardCashflowApi")
      .mockResolvedValue(sampleCashflow);

    await useDashboardStore.getState().refreshDashboard({ recentLimit: 4 });

    expect(ovSpy).toHaveBeenCalledTimes(1);
    expect(cfSpy).toHaveBeenCalledTimes(1);
  });

  it("preserves reserved/available balance fields and handles API errors without fabricating 0", async () => {
    jest
      .spyOn(dashboardApi, "getDashboardOverviewApi")
      .mockRejectedValueOnce(new Error("Network offline"))
      .mockResolvedValueOnce(sampleOverview);
    jest
      .spyOn(dashboardApi, "getDashboardCashflowApi")
      .mockRejectedValueOnce(new Error("Cashflow failed"));

    await useDashboardStore.getState().fetchOverview();
    await useDashboardStore.getState().fetchCashflow("1M");

    expect(useDashboardStore.getState().overview).toBeNull();
    expect(useDashboardStore.getState().overviewError).toBe("Network offline");
    expect(useDashboardStore.getState().cashflow).toBeNull();
    expect(useDashboardStore.getState().cashflowError).toBe("Cashflow failed");

    await useDashboardStore.getState().fetchOverview();
    const state = useDashboardStore.getState();
    expect(state.overviewError).toBeNull();
    expect(state.overview?.accounts.totalAvailableBalance).toBe(45000);
    expect(state.overview?.accounts.totalReserved).toBe(5000);
    expect(state.overview?.accounts.balancesByCurrency).toHaveLength(1);

    state.resetStore();
    expect(useDashboardStore.getState().overview).toBeNull();
    expect(useDashboardStore.getState().overviewError).toBeNull();
  });
});
