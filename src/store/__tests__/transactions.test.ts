import {
  getBudgetSpend,
  getFinancialTotals,
  reconcileAccountsWithTotals,
  useTransactions,
  type FinanceAccount,
  type SavingsGoal,
} from "../transactions";
import { formatFinancialAmount, HIDDEN_FINANCIAL_AMOUNT } from "../../utils/financial-display";

jest.mock("expo-sqlite/kv-store", () => ({
  __esModule: true,
  default: { getItem: jest.fn(() => null), setItem: jest.fn(), removeItem: jest.fn() },
}));

const accounts: FinanceAccount[] = [
  { id: "cash", name: "Cash", kind: "cash", balance: 1000, primary: true, icon: "cash" },
  { id: "bank", name: "Bank", kind: "savings", balance: 250, primary: false, icon: "bank" },
];
const goals: SavingsGoal[] = [
  { id: "emergency", name: "Emergency fund", target: 5000, saved: 500, icon: "shield" },
];

beforeEach(() => {
  useTransactions.setState({
    transactions: [],
    accounts: accounts.map((account) => ({ ...account })),
    goals: goals.map((goal) => ({ ...goal })),
    preferences: { notifications: false, upiTracking: false, appLock: false, hideBalance: false, cloudBackup: false, currency: "INR" },
  });
});

describe("transaction account balance bookkeeping", () => {
  it("reverses an edited expense and applies its replacement, then reverses deletion", () => {
    useTransactions.getState().add({
      name: "Coffee", category: "Food", date: "2026-12-14T10:00:00.000Z", amount: -100,
      type: "expense", icon: "coffee", account: "Cash",
    });
    const created = useTransactions.getState().transactions[0];
    expect(useTransactions.getState().accounts[0].balance).toBe(900);

    expect(useTransactions.getState().updateTransaction(created.id, { ...created, amount: -175 })).toBe(true);
    expect(useTransactions.getState().accounts[0].balance).toBe(825);

    useTransactions.getState().remove(created.id);
    expect(useTransactions.getState().accounts[0].balance).toBe(1000);
    expect(useTransactions.getState().transactions).toHaveLength(0);
  });

  it("moves balances for transfers and restores both accounts on deletion", () => {
    expect(useTransactions.getState().transferBetweenAccounts("cash", "bank", 125, "2026-12-14T10:00:00.000Z")).toBe(true);
    const transfer = useTransactions.getState().transactions[0];
    expect(useTransactions.getState().accounts.map((account) => account.balance)).toEqual([875, 375]);

    useTransactions.getState().remove(transfer.id);
    expect(useTransactions.getState().accounts.map((account) => account.balance)).toEqual([1000, 250]);
  });

  it("keeps goal allocation history read-only without changing account balances", () => {
    expect(useTransactions.getState().contributeToGoal("emergency", "cash", 200)).toBe(true);
    const allocation = useTransactions.getState().transactions[0];
    expect(useTransactions.getState().accounts[0].balance).toBe(1000);
    expect(useTransactions.getState().goals[0].saved).toBe(700);

    expect(useTransactions.getState().updateTransaction(allocation.id, { ...allocation, amount: 300 })).toBe(false);
    useTransactions.getState().remove(allocation.id);
    expect(useTransactions.getState().transactions).toContainEqual(allocation);
    expect(useTransactions.getState().accounts[0].balance).toBe(1000);
    expect(useTransactions.getState().goals[0].saved).toBe(700);
  });

  it("calculates monthly income, expenses, balance, and budget spend without counting transfers", () => {
    const transactions = [
      { id: "income", name: "Pay", category: "Income", date: "2026-12-14T10:00:00.000Z", amount: 1000, type: "income" as const, icon: "income" },
      { id: "expense", name: "Food", category: "Food", date: "2026-12-14T11:00:00.000Z", amount: -125, type: "expense" as const, icon: "food" },
      { id: "transfer", name: "Move", category: "Transfer", date: "2026-12-14T12:00:00.000Z", amount: 300, type: "transfer" as const, icon: "transfer" },
    ];
    expect(getFinancialTotals(transactions, 500, new Date("2026-12-14T13:00:00.000Z"))).toEqual({
      income: 1000, availableFunds: 1500, expenses: 125, savings: 875, net: 875, balance: 1375,
    });
    expect(getBudgetSpend(transactions, "Food", "monthly", new Date("2026-12-14T13:00:00.000Z"))).toBe(125);
  });

  it("masks only display output when privacy mode is enabled", () => {
    const formatter = (amount: number) => `₹${amount}`;
    expect(formatFinancialAmount(42, true, formatter)).toBe(HIDDEN_FINANCIAL_AMOUNT);
    expect(formatFinancialAmount(42, false, formatter)).toBe("₹42");
  });

  it("handles openingBalance, income, expense, deletion, transfer, cross-month, and account reconciliation", () => {
    const now = new Date("2026-12-15T12:00:00.000Z");

    // 7. opening 0, no transactions -> balance 0
    expect(getFinancialTotals([], 0, now).balance).toBe(0);

    // Setup store with opening 20000 in primary account
    useTransactions.setState({
      accounts: [
        { id: "acc-1", name: "HDFC", kind: "savings", balance: 20000, primary: true, icon: "landmark" },
        { id: "acc-2", name: "Cash", kind: "cash", balance: 0, primary: false, icon: "wallet" },
      ],
      transactions: [],
      openingBalance: 20000,
    });

    // 1. opening 20000, one expense 1500 -> balance 18500
    useTransactions.getState().add({
      name: "Groceries",
      category: "Food",
      date: "2026-12-15T10:00:00.000Z",
      amount: -1500,
      type: "expense",
      icon: "food",
      account: "HDFC",
    });
    let state = useTransactions.getState();
    expect(getFinancialTotals(state.transactions, state.openingBalance, now)).toEqual({
      income: 0,
      availableFunds: 20000,
      expenses: 1500,
      savings: -1500,
      net: -1500,
      balance: 18500,
    });
    expect(reconcileAccountsWithTotals(state.accounts, state.transactions, state.openingBalance, now)).toBe(0);

    // 2. same + income 3000 -> balance 21500
    useTransactions.getState().add({
      name: "Bonus",
      category: "Income",
      date: "2026-12-15T11:00:00.000Z",
      amount: 3000,
      type: "income",
      icon: "income",
      account: "HDFC",
    });
    state = useTransactions.getState();
    expect(getFinancialTotals(state.transactions, state.openingBalance, now).balance).toBe(21500);
    expect(getFinancialTotals(state.transactions, state.openingBalance, now).availableFunds).toBe(23000);
    expect(reconcileAccountsWithTotals(state.accounts, state.transactions, state.openingBalance, now)).toBe(0);

    // 3. delete the 1500 expense -> balance 23000
    const expenseTx = state.transactions.find((t) => t.name === "Groceries")!;
    useTransactions.getState().remove(expenseTx.id);
    state = useTransactions.getState();
    expect(getFinancialTotals(state.transactions, state.openingBalance, now).balance).toBe(23000);
    expect(reconcileAccountsWithTotals(state.accounts, state.transactions, state.openingBalance, now)).toBe(0);

    // 4. change opening balance to 25000 -> balance up by 5000 (28000)
    useTransactions.getState().setOpeningBalance(25000);
    state = useTransactions.getState();
    expect(getFinancialTotals(state.transactions, state.openingBalance, now).balance).toBe(28000);
    expect(reconcileAccountsWithTotals(state.accounts, state.transactions, state.openingBalance, now)).toBe(0);

    // 5. transfer 500 between two accounts -> total balance unchanged (28000)
    expect(
      useTransactions.getState().transferBetweenAccounts("acc-1", "acc-2", 500, "2026-12-15T12:00:00.000Z"),
    ).toBe(true);
    state = useTransactions.getState();
    expect(getFinancialTotals(state.transactions, state.openingBalance, now).balance).toBe(28000);
    expect(reconcileAccountsWithTotals(state.accounts, state.transactions, state.openingBalance, now)).toBe(0);

    // 6. expense dated last month -> balance includes it (27000), monthly Expenses card does not (0)
    useTransactions.getState().add({
      name: "Last month bill",
      category: "Bills",
      date: "2026-11-20T10:00:00.000Z",
      amount: -1000,
      type: "expense",
      icon: "bills",
      account: "HDFC",
    });
    state = useTransactions.getState();
    const lastMonthTotals = getFinancialTotals(state.transactions, state.openingBalance, now);
    expect(lastMonthTotals.balance).toBe(27000);
    expect(lastMonthTotals.expenses).toBe(0);
    expect(reconcileAccountsWithTotals(state.accounts, state.transactions, state.openingBalance, now)).toBe(0);
  });
});
