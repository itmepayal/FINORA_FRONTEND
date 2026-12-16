import { transactionType, type Transaction } from "../../../store/transactions";

export type Period = "Month" | "6 months" | "Year";
export type Bucket = { label: string; income: number; expenses: number };

export function makeBuckets(transactions: Transaction[], period: Period, now: Date): Bucket[] {
  if (period === "Month") {
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil(daysInMonth / 7) }, (_, index) => {
      const startDay = index * 7 + 1;
      const endDay = Math.min(startDay + 6, daysInMonth);
      const entries = transactions.filter((item) => new Date(item.date).getDate() >= startDay && new Date(item.date).getDate() <= endDay);
      return {
        label: `W${index + 1}`,
        income: entries.reduce((sum, item) => sum + (transactionType(item) === "income" ? Math.abs(item.amount) : 0), 0),
        expenses: entries.reduce((sum, item) => sum + (transactionType(item) === "expense" ? Math.abs(item.amount) : 0), 0),
      };
    });
  }
  const count = period === "Year" ? 12 : 6;
  return Array.from({ length: count }, (_, index) => {
    const month = period === "Year" ? index : now.getMonth() - count + index + 1;
    const date = new Date(now.getFullYear(), month, 1);
    const entries = transactions.filter((item) => new Date(item.date).getFullYear() === date.getFullYear() && new Date(item.date).getMonth() === date.getMonth());
    return {
      label: date.toLocaleDateString("en-IN", { month: "short" }),
      income: entries.reduce((sum, item) => sum + (transactionType(item) === "income" ? Math.abs(item.amount) : 0), 0),
      expenses: entries.reduce((sum, item) => sum + (transactionType(item) === "expense" ? Math.abs(item.amount) : 0), 0),
    };
  });
}
