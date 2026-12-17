import { fromPaise, toPaise, type Budget, type BudgetPeriod } from "../../../store/transactions";
import type { BackendTransaction } from "../../../services/transaction/transaction.types";
import type { BackendBudget } from "../../../services/budgets/budgets.types";

export type BudgetSuggestion = {
  categoryId: string | null;
  category: string;
  average: number;
  suggested: number;
};

export function computeBackendSmartSuggestions(
  txs: BackendTransaction[],
  now = new Date(),
): BudgetSuggestion[] {
  const monthKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  const priorMonths = [0, 1, 2].map(
    (offset) => new Date(now.getFullYear(), now.getMonth() - offset - 1, 1),
  );
  const priorKeys = new Set(priorMonths.map((m) => monthKey(m)));

  const eligibleExpenses = txs.filter(
    (tx) =>
      tx.type === "expense" &&
      tx.status !== "pending" &&
      tx.status !== "voided" &&
      priorKeys.has(monthKey(new Date(tx.occurredAt))),
  );

  const monthsWithData = new Set(
    eligibleExpenses.map((tx) => monthKey(new Date(tx.occurredAt))),
  );
  if (monthsWithData.size < 3) return [];

  const totalsByCategory = new Map<
    string,
    { categoryId: string | null; category: string; totalPaise: number }
  >();

  for (const tx of eligibleExpenses) {
    const catObj =
      typeof tx.categoryId === "object" && tx.categoryId !== null
        ? tx.categoryId
        : null;
    const catId = catObj?._id ?? (typeof tx.categoryId === "string" ? tx.categoryId : null);
    const catName = catObj?.name ?? "Uncategorized";
    const mapKey = catId ?? catName.toLowerCase();
    const txPaise =
      typeof tx.amountPaise === "number" && tx.amountPaise > 0
        ? tx.amountPaise
        : toPaise(Math.abs(Number(tx.amount ?? 0)));

    const prev = totalsByCategory.get(mapKey);
    if (prev) {
      prev.totalPaise += txPaise;
    } else {
      totalsByCategory.set(mapKey, {
        categoryId: catId,
        category: catName,
        totalPaise: txPaise,
      });
    }
  }

  return Array.from(totalsByCategory.values())
    .map((entry) => {
      const averagePaise = Math.round(entry.totalPaise / 3);
      const average = fromPaise(averagePaise);
      const suggested = Math.max(500, Math.round(average / 500) * 500);
      return {
        categoryId: entry.categoryId,
        category: entry.category,
        average,
        suggested,
      };
    })
    .filter((item) => item.average > 0)
    .sort((a, b) => b.average - a.average);
}

export const BUDGET_PERIODS: { label: string; value: BudgetPeriod }[] = [
  { label: "Monthly", value: "monthly" },
  { label: "Weekly", value: "weekly" },
  { label: "Custom", value: "custom" },
];

export const localDateValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const isValidBudgetDate = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && localDateValue(date) === value;
};

export function formatBudgetCountLabel(count: number): string {
  return `${count} ${count === 1 ? "budget" : "budgets"}`;
}

export function formatBudgetMetrics(input: {
  limitAmount: number;
  spentAmount: number;
  remainingAmount?: number;
  utilizationPercent?: number;
}): {
  limit: number;
  spent: number;
  remaining: number;
  overspent: number;
  isOverBudget: boolean;
  percent: number;
  ringPercent: number;
} {
  const limit = Math.max(0, Number(input.limitAmount) || 0);
  const spent = Math.max(0, Number(input.spentAmount) || 0);
  const remaining =
    typeof input.remainingAmount === "number"
      ? input.remainingAmount
      : Math.round((limit - spent) * 100) / 100;
  const isOverBudget = remaining < 0;
  const overspent = isOverBudget ? Math.abs(remaining) : 0;
  const rawPercent =
    typeof input.utilizationPercent === "number"
      ? input.utilizationPercent
      : limit > 0
        ? (spent / limit) * 100
        : 0;
  const percent = Math.round(rawPercent);
  const ringPercent = Math.min(Math.max(percent, 0), 100);
  return {
    limit,
    spent,
    remaining,
    overspent,
    isOverBudget,
    percent,
    ringPercent,
  };
}

export function findOverlappingBudgetCategories(
  existingBudgets: BackendBudget[],
  selectedCategoryIds: string[],
  period: string,
  excludeBudgetId?: string | null,
): string[] {
  if (selectedCategoryIds.length === 0) return [];
  const selectedSet = new Set(selectedCategoryIds);
  const overlappingNames = new Set<string>();

  for (const b of existingBudgets) {
    if (!b.isActive || b.period !== period || b._id === excludeBudgetId) {
      continue;
    }
    const existingIds =
      b.categoryIds && b.categoryIds.length > 0
        ? b.categoryIds
        : b.categoryId
          ? [b.categoryId]
          : [];
    for (const id of existingIds) {
      if (selectedSet.has(id)) {
        const match =
          b.categories?.find((c) => c._id === id)?.name ??
          (b.category?._id === id ? b.category.name : null) ??
          id;
        overlappingNames.add(match);
      }
    }
  }
  return Array.from(overlappingNames);
}

export function getDisplayedBudgets(budgets: Budget[], period: BudgetPeriod) {
  const exactPeriodBudgets = budgets.filter((budget) => budget.period === period);
  const fallbackBudgets = budgets.filter(
    (budget) =>
      budget.period === "monthly" &&
      period !== "monthly" &&
      !exactPeriodBudgets.some((exact) => exact.category === budget.category),
  );
  return [
    ...exactPeriodBudgets.map((budget) => ({ budget, limit: budget.limit, editableInPeriod: true })),
    ...fallbackBudgets.map((budget) => ({
      budget,
      limit: period === "weekly" ? budget.limit / 4.33 : budget.limit,
      editableInPeriod: false,
    })),
  ].sort((a, b) => a.budget.category.localeCompare(b.budget.category));
}
