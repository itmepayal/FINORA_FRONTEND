import { useBudgetStore } from "../../../store/budgets/budget.store";
import * as budgetsApi from "../budgets.api";
import { emitTransactionMutated } from "../../transaction/transactionEvents";
import { computeBackendSmartSuggestions } from "../../../features/budgets/utils/budgetHelpers";
import type { BackendTransaction } from "../../transaction/transaction.types";

describe("Budget Store Sync & Smart Budget Backend Calculation", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useBudgetStore.getState().resetStore();
  });

  it("automatically refreshes budgets, summary, and alerts when a transaction mutates", async () => {
    useBudgetStore.setState({
      budgets: [
        {
          _id: "b1",
          userId: "u1",
          categoryId: "c1",
          category: { _id: "c1", name: "Food", icon: "utensils", kind: "expense" },
          name: "Food",
          limitAmount: 5000,
          limitPaise: 500000,
          spentAmount: 1000,
          spentPaise: 100000,
          remainingAmount: 4000,
          remainingPaise: 400000,
          overspentAmount: 0,
          utilizationPercent: 20,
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
        },
      ],
    });

    const getBudgetsSpy = jest.spyOn(budgetsApi, "getBudgetsApi").mockResolvedValue({
      items: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    const getSummarySpy = jest
      .spyOn(budgetsApi, "getBudgetSummaryApi")
      .mockResolvedValue({
        totalBudgets: 0,
        activeBudgets: 0,
        exceededBudgets: 0,
        approachingBudgets: 0,
        totalBudgetAmount: 0,
        totalBudgetPaise: 0,
        totalSpentAmount: 0,
        totalSpentPaise: 0,
        totalRemainingAmount: 0,
        totalRemainingPaise: 0,
        overallUtilizationPercent: 0,
        statusCounts: { ok: 0, warning: 0, exceeded: 0 },
        categoryUtilization: [],
        alerts: [],
        budgets: [],
      });
    const getAlertsSpy = jest
      .spyOn(budgetsApi, "getBudgetAlertsApi")
      .mockResolvedValue({ alerts: [], counts: { ok: 0, warning: 0, exceeded: 0 } });

    await emitTransactionMutated();

    expect(getBudgetsSpy).toHaveBeenCalledTimes(1);
    expect(getSummarySpy).toHaveBeenCalledTimes(1);
    expect(getAlertsSpy).toHaveBeenCalledTimes(1);
  });

  it("computes Smart Budget suggestions from 3 prior months of posted expenses only", () => {
    const now = new Date("2026-12-15T10:00:00.000Z");
    const foodCat = { _id: "cat-food", name: "Food", icon: "utensils", kind: "expense" as const };
    const salCat = { _id: "cat-sal", name: "Salary", icon: "briefcase", kind: "income" as const };

    const txs: BackendTransaction[] = [
      // 3 prior months: Sep, Oct, Nov 2026
      { _id: "1", userId: "u1", categoryId: foodCat, type: "expense", status: "posted", amount: 3000, amountPaise: 300000, currency: "INR", name: "Sep Food", occurredAt: "2026-09-10T10:00:00.000Z" },
      { _id: "2", userId: "u1", categoryId: foodCat, type: "expense", status: "posted", amount: 3000, amountPaise: 300000, currency: "INR", name: "Oct Food", occurredAt: "2026-10-10T10:00:00.000Z" },
      { _id: "3", userId: "u1", categoryId: foodCat, type: "expense", status: "posted", amount: 3000, amountPaise: 300000, currency: "INR", name: "Nov Food", occurredAt: "2026-11-10T10:00:00.000Z" },
      // Must be excluded: pending, voided, income, transfer
      { _id: "4", userId: "u1", categoryId: foodCat, type: "expense", status: "pending", amount: 9000, amountPaise: 900000, currency: "INR", name: "Pending", occurredAt: "2026-11-12T10:00:00.000Z" },
      { _id: "5", userId: "u1", categoryId: foodCat, type: "expense", status: "voided", amount: 9000, amountPaise: 900000, currency: "INR", name: "Voided", occurredAt: "2026-11-13T10:00:00.000Z" },
      { _id: "6", userId: "u1", categoryId: salCat, type: "income", status: "posted", amount: 50000, amountPaise: 5000000, currency: "INR", name: "Salary", occurredAt: "2026-11-01T10:00:00.000Z" },
    ];

    const suggestions = computeBackendSmartSuggestions(txs, now);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]).toEqual({
      categoryId: "cat-food",
      category: "Food",
      average: 3000,
      suggested: 3000,
    });
  });
});
