import { useBudgetStore } from "../../../store/budgets/budget.store";
import * as budgetsApi from "../budgets.api";
import type { BackendBudget, BudgetSummaryResponse } from "../budgets.types";

const sampleBudget: BackendBudget = {
  _id: "b1",
  userId: "u1",
  categoryId: "c1",
  category: { _id: "c1", name: "Food", icon: "utensils", kind: "expense" },
  name: "Monthly Food",
  limitAmount: 5000,
  limitPaise: 500000,
  spentAmount: 2000,
  spentPaise: 200000,
  remainingAmount: 3000,
  remainingPaise: 300000,
  overspentAmount: 0,
  utilizationPercent: 40,
  currency: "INR",
  period: "monthly",
  alertThresholdPercent: 80,
  alertThresholds: [50, 75, 90, 100],
  crossedThresholds: [],
  alertStatus: "ok",
  isActive: true,
  windowStart: "2026-12-01T00:00:00.000Z",
  windowEnd: "2026-12-31T23:59:59.999Z",
  startDate: null,
  endDate: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const sampleSummary: BudgetSummaryResponse = {
  totalBudgets: 1,
  activeBudgets: 1,
  exceededBudgets: 0,
  approachingBudgets: 0,
  totalBudgetAmount: 5000,
  totalBudgetPaise: 500000,
  totalSpentAmount: 2000,
  totalSpentPaise: 200000,
  totalRemainingAmount: 3000,
  totalRemainingPaise: 300000,
  overallUtilizationPercent: 40,
  statusCounts: { ok: 1, warning: 0, exceeded: 0 },
  categoryUtilization: [sampleBudget],
  alerts: [],
  budgets: [sampleBudget],
};

describe("useBudgetStore — Budgets API Integration", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useBudgetStore.getState().resetStore();
  });

  it("fetches budgets, summary, and alerts", async () => {
    jest.spyOn(budgetsApi, "getBudgetsApi").mockResolvedValue({
      items: [sampleBudget],
      pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest
      .spyOn(budgetsApi, "getBudgetSummaryApi")
      .mockResolvedValue(sampleSummary);
    jest.spyOn(budgetsApi, "getBudgetAlertsApi").mockResolvedValue({
      alerts: [],
      counts: { ok: 1, warning: 0, exceeded: 0 },
    });

    await useBudgetStore.getState().fetchBudgets({ period: "monthly" });
    await useBudgetStore.getState().fetchBudgetSummary({ period: "monthly" });
    await useBudgetStore.getState().fetchBudgetAlerts();

    const state = useBudgetStore.getState();
    expect(state.budgets).toHaveLength(1);
    expect(state.summary?.totalBudgetAmount).toBe(5000);
    expect(state.alertCounts.ok).toBe(1);
  });

  it("creates, updates, fetches details, and deletes a budget while refreshing dependent data", async () => {
    const getBudgetsSpy = jest
      .spyOn(budgetsApi, "getBudgetsApi")
      .mockResolvedValue({
        items: [sampleBudget],
        pagination: {
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });
    const getSummarySpy = jest
      .spyOn(budgetsApi, "getBudgetSummaryApi")
      .mockResolvedValue(sampleSummary);
    const getAlertsSpy = jest
      .spyOn(budgetsApi, "getBudgetAlertsApi")
      .mockResolvedValue({
        alerts: [],
        counts: { ok: 1, warning: 0, exceeded: 0 },
      });

    jest.spyOn(budgetsApi, "createBudgetApi").mockResolvedValue(sampleBudget);
    jest.spyOn(budgetsApi, "updateBudgetApi").mockResolvedValue({
      ...sampleBudget,
      limitAmount: 6000,
    });
    jest.spyOn(budgetsApi, "getBudgetByIdApi").mockResolvedValue({
      budget: sampleBudget,
      recentTransactions: [],
    });
    jest.spyOn(budgetsApi, "deleteBudgetApi").mockResolvedValue(undefined);

    await useBudgetStore
      .getState()
      .createBudget({ limitAmount: 5000, period: "monthly" });
    await useBudgetStore.getState().fetchBudgetById("b1");
    await useBudgetStore
      .getState()
      .updateBudget("b1", { limitAmount: 6000 });
    await useBudgetStore.getState().deleteBudget("b1");

    expect(getBudgetsSpy).toHaveBeenCalledTimes(3);
    expect(getSummarySpy).toHaveBeenCalledTimes(3);
    expect(getAlertsSpy).toHaveBeenCalledTimes(3);
    expect(useBudgetStore.getState().budgetDetails).toBeNull();
  });

  it("fetches budget progress and paginated budget transactions without duplicates", async () => {
    jest.spyOn(budgetsApi, "getBudgetProgressApi").mockResolvedValue({
      budgetId: "b1",
      budgetAmount: 5000,
      limitPaise: 500000,
      totalSpending: 2500,
      spentPaise: 250000,
      remainingBalance: 2500,
      remainingPaise: 250000,
      overspentAmount: 0,
      spendingPercentage: 50,
      dailyAverageSpending: 250,
      dailyAveragePaise: 25000,
      categorySpending: null,
      budgetStatus: {
        isActive: true,
        period: "monthly",
        windowStart: "2026-12-01T00:00:00.000Z",
        windowEnd: "2026-12-31T23:59:59.999Z",
        elapsedDays: 10,
        totalDays: 31,
      },
      alertThresholdStatus: {
        alertStatus: "ok",
        alertThresholdPercent: 80,
        alertThresholds: [80, 100],
        crossedThresholds: [],
        nextThreshold: 80,
      },
    });

    jest
      .spyOn(budgetsApi, "getBudgetTransactionsApi")
      .mockResolvedValueOnce({
        budgetId: "b1",
        windowStart: "2026-12-01T00:00:00.000Z",
        windowEnd: "2026-12-31T23:59:59.999Z",
        items: [
          {
            _id: "tx-1",
            name: "Groceries",
            amount: 1500,
            amountPaise: 150000,
            occurredAt: "2026-12-05T10:00:00.000Z",
          },
        ],
        pagination: {
          page: 1,
          limit: 1,
          total: 2,
          totalPages: 2,
          hasNextPage: true,
          hasPreviousPage: false,
        },
      })
      .mockResolvedValueOnce({
        budgetId: "b1",
        windowStart: "2026-12-01T00:00:00.000Z",
        windowEnd: "2026-12-31T23:59:59.999Z",
        items: [
          {
            _id: "tx-1",
            name: "Groceries",
            amount: 1500,
            amountPaise: 150000,
            occurredAt: "2026-12-05T10:00:00.000Z",
          },
          {
            _id: "tx-2",
            name: "Snacks",
            amount: 1000,
            amountPaise: 100000,
            occurredAt: "2026-12-06T10:00:00.000Z",
          },
        ],
        pagination: {
          page: 2,
          limit: 1,
          total: 2,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      });

    await useBudgetStore.getState().fetchBudgetProgress("b1");
    await useBudgetStore.getState().fetchBudgetTransactions("b1", { page: 1, limit: 1 });
    await useBudgetStore.getState().fetchBudgetTransactions("b1", { page: 2, limit: 1 });

    const state = useBudgetStore.getState();
    expect(state.budgetProgress?.dailyAverageSpending).toBe(250);
    expect(state.budgetTransactions).toHaveLength(2);
    expect(state.budgetTransactionsPagination?.hasNextPage).toBe(false);
  });
});
