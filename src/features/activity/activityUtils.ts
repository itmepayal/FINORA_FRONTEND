import type { Transaction } from "../../store/transactions";
import { calendarDateKey } from "../../components/shared/FinancialCalendar";

export const ACTIVITY_CATEGORIES = [
  "All categories",
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Others",
  "Income",
  "Transfer",
];

export type KindFilter = "all" | "income" | "expense";
export type Scope = "day" | "month";

export type DayGroup = {
  key: string;
  date: Date;
  items: Transaction[];
  income: number;
  expenses: number;
};

export function atMonthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function sameLocalDay(first: Date, second: Date) {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

export function dateKey(date: Date) {
  return calendarDateKey(date);
}

export function timeLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function moveByMonth(date: Date, offset: number) {
  const next = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), lastDay));
  return next;
}

export function groupHeading(date: Date, today: Date) {
  if (sameLocalDay(date, today)) return "Today";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (sameLocalDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
