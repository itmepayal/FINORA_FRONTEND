import type { Budget, BudgetPeriod } from "../../../store/transactions";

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
