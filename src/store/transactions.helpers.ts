import type { BudgetPeriod, Transaction, TransactionType } from "./transactions.types";

export function toPaise(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

const NEUTRAL_LEDGER_TYPES = new Set([
  "transfer",
  "opening_balance",
  "adjustment",
  "reversal",
  "goal_transfer_in",
  "goal_transfer_out",
  "goal_allocation",
  "goal_release",
  "liability_payment",
]);

export function transactionType(transaction: Transaction): TransactionType {
  const ledgerRaw =
    typeof transaction.ledgerType === "string"
      ? transaction.ledgerType.trim().toLowerCase()
      : "";
  if (ledgerRaw) {
    if (NEUTRAL_LEDGER_TYPES.has(ledgerRaw)) return "transfer";
    if (ledgerRaw === "income") return "income";
    if (ledgerRaw === "expense" || ledgerRaw === "loan_interest") return "expense";
  }

  const raw = typeof transaction.type === "string" ? transaction.type.trim().toLowerCase() : "";
  if (raw === "income" || raw === "credit") return "income";
  if (raw === "expense" || raw === "debit") return "expense";
  if (raw === "transfer" || NEUTRAL_LEDGER_TYPES.has(raw)) return "transfer";
  return "transfer";
}

/** Excludes malformed records from financial summaries while keeping them inspectable in the ledger. */
export function isValidFinancialTransaction(transaction: Transaction) {
  const date = new Date(transaction.date);
  const type = transactionType(transaction);
  const numericAmount = Number(transaction.amount);
  return (
    Number.isFinite(numericAmount) &&
    Math.abs(numericAmount) > 0 &&
    !Number.isNaN(date.getTime()) &&
    (type === "expense" || type === "income" || type === "transfer")
  );
}

export function getMonthTransactions(transactions: Transaction[], now = new Date()) {
  return transactions.filter((transaction) => {
    if (!isValidFinancialTransaction(transaction)) return false;
    const date = new Date(transaction.date);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  });
}

export function getFinancialTotals(transactions: Transaction[], openingBalance: number, now = new Date()) {
  const monthTransactions = getMonthTransactions(transactions, now);
  const incomePaise = monthTransactions.reduce(
    (total, item) => total + (transactionType(item) === "income" ? toPaise(Math.abs(Number(item.amount))) : 0),
    0,
  );
  const expensesPaise = monthTransactions.reduce(
    (total, item) => total + (transactionType(item) === "expense" ? toPaise(Math.abs(Number(item.amount))) : 0),
    0,
  );
  const lifetimeNetPaise = transactions.reduce((total, item) => {
    if (!isValidFinancialTransaction(item)) return total;
    const type = transactionType(item);
    const amt = Math.abs(Number(item.amount));
    if (type === "income") return total + toPaise(amt);
    if (type === "expense") return total - toPaise(amt);
    return total;
  }, 0);

  const income = fromPaise(incomePaise);
  const expenses = fromPaise(expensesPaise);
  const net = fromPaise(incomePaise - expensesPaise);
  const availableFunds = fromPaise(toPaise(openingBalance) + incomePaise);
  const balance = fromPaise(toPaise(openingBalance) + lifetimeNetPaise);
  return { income, availableFunds, expenses, savings: net, net, balance };
}

export function reconcileAccountsWithTotals(
  accounts: readonly { balance: number }[],
  transactions: Transaction[],
  openingBalance: number,
  now = new Date(),
): number {
  if (accounts.length === 0) return 0;
  const accountsSumPaise = accounts.reduce((sum, acc) => sum + toPaise(acc.balance), 0);
  const expectedPaise = toPaise(getFinancialTotals(transactions, openingBalance, now).balance);
  const diff = fromPaise(accountsSumPaise - expectedPaise);
  if (typeof __DEV__ !== "undefined" && __DEV__ && diff !== 0) {
    console.warn(`[Finora Reconciliation] Account sum diverges from financial total by ₹${diff}`);
  }
  return diff;
}

export function getPeriodStart(period: BudgetPeriod, now = new Date()) {
  if (period === "weekly") {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return monday;
  }
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function transactionDeltaForAccount(transaction: Transaction, accountName: string, direction: 1 | -1 = 1): number {
  const amount = Math.abs(transaction.amount) * direction;
  const type = transactionType(transaction);
  if (type === "income" && transaction.account === accountName) return amount;
  if (type === "expense" && transaction.account === accountName) return -amount;
  if (type === "transfer" && transaction.account === accountName) return -amount;
  if (type === "transfer" && transaction.toAccount === accountName) return amount;
  return 0;
}

export function getBudgetSpend(transactions: Transaction[], category: string, period: BudgetPeriod, now = new Date(), startDate?: string, endDate?: string) {
  const start = period === "custom" && startDate ? new Date(`${startDate.slice(0, 10)}T00:00:00`) : getPeriodStart(period, now);
  const end = period === "custom" && endDate ? new Date(endDate.length === 10 ? `${endDate}T23:59:59.999` : endDate) : now;
  const targetNorm = category.trim().toLowerCase();
  const isOverall = targetNorm === "all categories" || targetNorm === "overall";

  const spentPaise = transactions.reduce((totalPaise, transaction) => {
    const txCatNorm = transaction.category.trim().toLowerCase();
    const matchesCategory = isOverall || txCatNorm === targetNorm;
    if (!matchesCategory) return totalPaise;

    const date = new Date(transaction.date);
    if (date < start || date > end) return totalPaise;

    const ledgerRaw =
      typeof transaction.ledgerType === "string"
        ? transaction.ledgerType.trim().toLowerCase()
        : "";
    if (ledgerRaw === "refund") {
      return totalPaise - toPaise(Math.abs(transaction.amount));
    }
    if (transactionType(transaction) !== "expense") return totalPaise;
    return totalPaise + toPaise(Math.abs(transaction.amount));
  }, 0);

  return fromPaise(Math.max(0, spentPaise));
}
