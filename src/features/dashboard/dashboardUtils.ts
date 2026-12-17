import { transactionType, type Transaction } from "../../store/transactions";
import {
  classifyLedgerTransaction,
  getLedgerTransactionLabel,
} from "../../services/transaction/transaction.service";
import type { DashboardOverviewResponse } from "../../services/dashboard/dashboard.types";

export const RANGES = ["1W", "1M", "3M", "6M", "1Y"] as const;
export type Range = (typeof RANGES)[number];

export const RANGE_LABELS: Record<Range, string> = {
  "1W": "Last 7 days",
  "1M": "This month",
  "3M": "Last 3 months",
  "6M": "Last 6 months",
  "1Y": "Last 12 months",
};

const MONTH_COUNT = { "3M": 3, "6M": 6, "1Y": 12 } as const;
type Tx = Parameters<typeof transactionType>[0] & { date: string; amount: number };

export const sumExpenses = (items: Tx[], matches: (date: Date) => boolean) =>
  items
    .filter((item) => transactionType(item) === "expense" && matches(new Date(item.date)))
    .reduce((sum, item) => sum + Math.abs(item.amount), 0);

export const dayLabel = (date: Date) =>
  date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function resolveDashboardRecentTransactions(params: {
  isAuthenticated: boolean;
  overview: DashboardOverviewResponse | null;
  activeTransactions: Transaction[];
}): Transaction[] {
  const { isAuthenticated, overview, activeTransactions } = params;
  if (isAuthenticated && overview) {
    const catNames = new Map(
      overview.spendingBreakdown.map((c) => [c.categoryId, c.name]),
    );
    return (overview.recentTransactions ?? []).map((tx) => {
      const classified = classifyLedgerTransaction({
        type: tx.type,
        amount: tx.amount,
        fromAccountId: tx.fromAccountId,
        toAccountId: tx.toAccountId,
      });
      return {
        id: tx._id,
        name: tx.name,
        category:
          (tx.categoryId && catNames.get(tx.categoryId)) ||
          getLedgerTransactionLabel(tx.type),
        date: tx.occurredAt,
        amount: classified.signedAmount,
        type: classified.uiType,
        ledgerType: tx.type,
        icon: "receipt",
      };
    });
  }
  return [...activeTransactions]
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 4);
}

const monthLabel = (date: Date) =>
  date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

export function getSpendingSeries(items: Tx[], range: Range, now: Date) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  if (range === "1W") {
    const days = Array.from({ length: 7 }, (_, i) => new Date(year, month, today - 6 + i));
    return {
      values: days.map((day) => sumExpenses(items, (date) => date.toDateString() === day.toDateString())),
      start: dayLabel(days[0]),
      end: "Today",
    };
  }

  if (range === "1M") {
    const days = Array.from({ length: Math.max(today, 2) }, (_, i) => new Date(year, month, i + 1));
    return {
      values: days.map((day) => sumExpenses(items, (date) => date.toDateString() === day.toDateString())),
      start: dayLabel(days[0]),
      end: dayLabel(days[days.length - 1]),
    };
  }

  const count = MONTH_COUNT[range];
  const months = Array.from({ length: count }, (_, i) => new Date(year, month - (count - 1 - i), 1));
  return {
    values: months.map((start) =>
      sumExpenses(items, (date) => date.getMonth() === start.getMonth() && date.getFullYear() === start.getFullYear()),
    ),
    start: monthLabel(months[0]),
    end: monthLabel(now),
  };
}
