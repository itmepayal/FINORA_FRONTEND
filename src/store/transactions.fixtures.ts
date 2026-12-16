import type {
  Budget,
  FinanceAccount,
  Investment,
  Liability,
  SavingsGoal,
  Bill,
  SharedExpense,
  Transaction,
  TransactionStoreState,
} from "./transactions.types";

const sampleDate = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();

export const initialTransactions: Transaction[] = [
  { id: "tx-1", name: "Zomato", category: "Food", date: sampleDate(13, 10), amount: -450, type: "expense", icon: "Food", account: "UPI account", paymentMethod: "UPI" },
  { id: "tx-2", name: "Salary", category: "Income", date: sampleDate(13, 9), amount: 82500, type: "income", icon: "↗", account: "Bank account" },
  { id: "tx-3", name: "Uber", category: "Transport", date: sampleDate(12, 20), amount: -180, type: "expense", icon: "Transport", account: "UPI account", paymentMethod: "UPI" },
  { id: "tx-4", name: "Amazon", category: "Shopping", date: sampleDate(12, 18), amount: -2499, type: "expense", icon: "Shopping", account: "UPI account", paymentMethod: "Card" },
  { id: "tx-5", name: "Jio recharge", category: "Bills", date: sampleDate(1, 11), amount: -299, type: "expense", icon: "⚡", account: "UPI account", paymentMethod: "UPI" },
  { id: "tx-6", name: "Groceries & dining", category: "Food", date: sampleDate(10), amount: -15210, type: "expense", icon: "Food", account: "Bank account" },
  { id: "tx-7", name: "Travel & fuel", category: "Transport", date: sampleDate(9), amount: -10120, type: "expense", icon: "Transport", account: "Bank account" },
  { id: "tx-8", name: "Shopping", category: "Shopping", date: sampleDate(8), amount: -13531, type: "expense", icon: "Shopping", account: "UPI account" },
  { id: "tx-9", name: "Bills & essentials", category: "Others", date: sampleDate(6), amount: -14941, type: "expense", icon: "▤", account: "Bank account" },
];

export const initialBudgets: Budget[] = [
  { id: "budget-food", category: "Food", limit: 18000, period: "monthly" },
  { id: "budget-shopping", category: "Shopping", limit: 18000, period: "monthly" },
  { id: "budget-transport", category: "Transport", limit: 12000, period: "monthly" },
  { id: "budget-others", category: "Others", limit: 17000, period: "monthly" },
];

export const initialGoals: SavingsGoal[] = [
  { id: "goal-europe", name: "Europe trip", target: 50000, saved: 25000, icon: "✈️", targetDate: "2027-10-01", monthlyContribution: 7500 },
  { id: "goal-emergency", name: "Emergency fund", target: 100000, saved: 30000, icon: "shield", monthlyContribution: 10000 },
  { id: "goal-laptop", name: "New laptop", target: 90000, saved: 30000, icon: "laptop", monthlyContribution: 5000 },
];

export const initialBills: Bill[] = [
  { id: "bill-electricity", name: "Electricity", amount: 1200, dueDate: "2026-12-15", status: "upcoming", subscription: false, recurrence: "monthly", reminderDays: 2, account: "Bank account" },
  { id: "bill-netflix", name: "Netflix", amount: 649, dueDate: "2026-12-18", status: "upcoming", subscription: true, recurrence: "monthly", reminderDays: 2, account: "UPI account" },
  { id: "bill-mobile", name: "Mobile", amount: 299, dueDate: "2026-12-20", status: "upcoming", subscription: false, recurrence: "monthly", reminderDays: 2, account: "UPI account" },
  { id: "bill-car-loan", name: "Car loan EMI", amount: 8500, dueDate: "2026-12-22", status: "upcoming", subscription: false, recurrence: "monthly", reminderDays: 2, account: "Bank account" },
];

export const initialAccounts: FinanceAccount[] = [
  { id: "account-bank", name: "Bank account", kind: "savings", balance: 72500, primary: true, icon: "bank" },
  { id: "account-upi", name: "UPI account", kind: "wallet", balance: 18350, primary: false, icon: "◈" },
  { id: "account-cash", name: "Cash", kind: "cash", balance: 8000, primary: false, icon: "₹" },
];

export const initialInvestments: Investment[] = [
  { id: "investment-sip", name: "Mutual fund SIP", type: "Mutual fund", value: 100000, updatedAt: "2026-12-13" },
  { id: "investment-stocks", name: "Stocks", type: "Stocks", value: 50000, updatedAt: "2026-12-13" },
  { id: "investment-gold", name: "Gold", type: "Gold", value: 25000, updatedAt: "2026-12-13" },
];

export const initialLiabilities: Liability[] = [
  { id: "liability-card", name: "Credit card", type: "Credit card", balance: 12600, dueDate: "2026-12-28", updatedAt: "2026-12-13" },
  { id: "liability-car", name: "Car loan", type: "Loan", balance: 80000, emi: 8500, dueDate: "2026-12-22", updatedAt: "2026-12-13" },
];

export const initialSharedExpenses: SharedExpense[] = [
  { id: "split-dinner", title: "Dinner split", date: "2026-12-13", total: 2700, mode: "equal", shares: [{ id: "share-rahul", person: "Rahul", amount: 1350, settled: false, direction: "receive" }, { id: "share-dinner-self", person: "You", amount: 1350, settled: true, direction: "pay" }] },
  { id: "split-rent", title: "Shared rent", date: "2026-12-12", total: 1000, mode: "equal", shares: [{ id: "share-flat", person: "Flat group", amount: 500, settled: false, direction: "receive" }, { id: "share-rent-self", person: "You", amount: 500, settled: true, direction: "pay" }] },
  { id: "split-movie", title: "Movie tickets", date: "2026-12-11", total: 1200, mode: "custom", shares: [{ id: "share-neha", person: "Neha", amount: 600, settled: false, direction: "pay" }, { id: "share-movie-self", person: "You", amount: 600, settled: true, direction: "receive" }] },
];

export function mergePersistedTransactionState(persisted: unknown, current: TransactionStoreState): TransactionStoreState {
  const saved = persisted as Partial<TransactionStoreState> | undefined;
  const merged = { ...current, ...saved };
  if (__DEV__) return merged;

  const fixtureIds = {
    budgets: new Set(["budget-food", "budget-shopping", "budget-transport", "budget-others"]),
    goals: new Set(["goal-europe", "goal-emergency", "goal-laptop"]),
    bills: new Set(["bill-electricity", "bill-netflix", "bill-mobile", "bill-car-loan"]),
    accounts: new Set(["account-bank", "account-upi", "account-cash"]),
    investments: new Set(["investment-sip", "investment-stocks", "investment-gold"]),
    liabilities: new Set(["liability-card", "liability-car"]),
  };
  return {
    ...merged,
    transactions: merged.transactions.filter((item) => !/^tx-[1-9]$/.test(item.id)),
    budgets: merged.budgets.filter((item) => !fixtureIds.budgets.has(item.id)),
    goals: merged.goals.filter((item) => !fixtureIds.goals.has(item.id)),
    bills: merged.bills.filter((item) => !fixtureIds.bills.has(item.id)),
    accounts: merged.accounts.filter((item) => !fixtureIds.accounts.has(item.id)),
    investments: merged.investments.filter((item) => !fixtureIds.investments.has(item.id)),
    liabilities: merged.liabilities.filter((item) => !fixtureIds.liabilities.has(item.id)),
    sharedExpenses: merged.sharedExpenses.filter((item) => !["split-dinner", "split-rent", "split-movie"].includes(item.id)),
    openingBalance: merged.openingBalance === 73580 ? 0 : merged.openingBalance,
  };
}
