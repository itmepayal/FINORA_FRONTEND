import { getBudgetSpend } from "../../../store/transactions.helpers";
import {
  findOverlappingBudgetCategories,
  formatBudgetCountLabel,
  formatBudgetMetrics,
} from "../utils/budgetHelpers";
import type { Transaction } from "../../../store/transactions.types";
import type { BackendBudget } from "../../../services/budgets/budgets.types";

describe("Budget Mapping, Formatting & Overlap Detection", () => {
  const now = new Date("2026-12-17T12:00:00.000Z");

  it("formats singular and plural budget count labels", () => {
    expect(formatBudgetCountLabel(0)).toBe("0 budgets");
    expect(formatBudgetCountLabel(1)).toBe("1 budget");
    expect(formatBudgetCountLabel(2)).toBe("2 budgets");
  });

  it("formats over-budget metrics and caps progress ring at 100%", () => {
    const ok = formatBudgetMetrics({ limitAmount: 18000, spentAmount: 500 });
    expect(ok.remaining).toBe(17500);
    expect(ok.isOverBudget).toBe(false);
    expect(ok.percent).toBe(3);
    expect(ok.ringPercent).toBe(3);

    const over = formatBudgetMetrics({ limitAmount: 1000, spentAmount: 1250 });
    expect(over.isOverBudget).toBe(true);
    expect(over.overspent).toBe(250);
    expect(over.percent).toBe(125);
    expect(over.ringPercent).toBe(100);
  });

  it("detects overlapping category budgets within the same period", () => {
    const existing: BackendBudget[] = [
      {
        _id: "b1",
        userId: "u1",
        scopeType: "categories",
        categoryId: "cat-food",
        categoryIds: ["cat-food"],
        category: { _id: "cat-food", name: "Food", icon: "utensils", kind: "expense" },
        categories: [{ _id: "cat-food", name: "Food", icon: "utensils", kind: "expense" }],
        name: "Food",
        limitAmount: 5000,
        limitPaise: 500000,
        spentAmount: 0,
        spentPaise: 0,
        remainingAmount: 5000,
        remainingPaise: 500000,
        overspentAmount: 0,
        utilizationPercent: 0,
        currency: "INR",
        period: "monthly",
        alertThresholdPercent: 80,
        alertThresholds: [50, 75, 90, 100],
        crossedThresholds: [],
        alertStatus: "ok",
        isActive: true,
        windowStart: "",
        windowEnd: "",
        startDate: null,
        endDate: null,
        createdAt: "",
        updatedAt: "",
      },
    ];

    expect(
      findOverlappingBudgetCategories(existing, ["cat-food", "cat-trans"], "monthly"),
    ).toEqual(["Food"]);
    expect(
      findOverlappingBudgetCategories(existing, ["cat-food"], "weekly"),
    ).toEqual([]);
  });

  it("excludes Income, Transfers, last month, and unrelated categories from Food budget in local mode", () => {
    const txs: Transaction[] = [
      { id: "1", name: "Lunch", category: "Food", date: "2026-12-15T10:00:00.000Z", amount: -500, type: "expense", icon: "utensils" },
      { id: "2", name: "Train", category: "Transport", date: "2026-12-15T10:00:00.000Z", amount: -1500, type: "expense", icon: "train" },
      { id: "3", name: "Salary", category: "Food", date: "2026-12-15T10:00:00.000Z", amount: 5000, type: "income", icon: "briefcase" },
      { id: "4", name: "Transfer", category: "Food", date: "2026-12-15T10:00:00.000Z", amount: 20000, type: "transfer", icon: "arrow-left-right" },
      { id: "5", name: "Last month", category: "Food", date: "2026-11-20T10:00:00.000Z", amount: -900, type: "expense", icon: "utensils" },
    ];

    expect(getBudgetSpend(txs, "Food", "monthly", now)).toBe(500);
    expect(getBudgetSpend(txs, "All categories", "monthly", now)).toBe(2000);
  });
});
