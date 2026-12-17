import {
  getLedgerTransactionLabel,
  isSystemLedgerTransaction,
} from "../transaction.service";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";

const mockSecureStoreMem = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (k: string) => mockSecureStoreMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockSecureStoreMem.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockSecureStoreMem.delete(k);
  }),
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("System Ledger Protection & Store Synchronization", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useTransactionStore.getState().resetStore();
    useAccountsStore.getState().resetStore();
    useDashboardStore.getState().resetStore();
    await saveAuthTokens({ accessToken: "tx-sync-token", refreshToken: "tx-sync-refresh" });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("identifies system-generated ledger transactions and resolves proper labels", () => {
    expect(isSystemLedgerTransaction({ ledgerType: "opening_balance" })).toBe(true);
    expect(isSystemLedgerTransaction({ ledgerType: "adjustment" })).toBe(true);
    expect(isSystemLedgerTransaction({ ledgerType: "reversal" })).toBe(true);
    expect(isSystemLedgerTransaction({ ledgerType: "goal_allocation" })).toBe(true);
    expect(isSystemLedgerTransaction({ ledgerType: "liability_payment" })).toBe(true);
    expect(isSystemLedgerTransaction({ ledgerType: "income" })).toBe(false);
    expect(isSystemLedgerTransaction({ ledgerType: "expense" })).toBe(false);
    expect(isSystemLedgerTransaction({ ledgerType: "transfer" })).toBe(false);

    expect(getLedgerTransactionLabel("opening_balance")).toBe("Opening Balance");
    expect(getLedgerTransactionLabel("adjustment")).toBe("Balance Adjustment");
    expect(getLedgerTransactionLabel("reversal")).toBe("Reversal");
  });

  it("synchronizes Accounts and Dashboard stores on transaction create, update, and delete", async () => {
    let accountBalance = 50000;
    const salaryCat = { _id: "cat-sal", name: "Salary", icon: "briefcase", kind: "income" };
    const txDoc = {
      _id: "tx-1",
      userId: "u1",
      accountId: "acc-1",
      categoryId: salaryCat,
      type: "income",
      amount: 10000,
      currency: "INR",
      name: "Salary",
      occurredAt: "2026-12-01T10:00:00.000Z",
    };

    useAccountsStore.setState({
      accountsChecked: true,
      accounts: [
        {
          _id: "acc-1",
          userId: "u1",
          name: "HDFC",
          kind: "savings",
          openingBalance: 50000,
          balance: 50000,
          currency: "INR",
          isPrimary: true,
          icon: "landmark",
        },
      ],
      totalBalance: 50000,
    });
    useDashboardStore.setState({
      overview: {
        accounts: {
          totalBalance: 50000,
          totalBalancePaise: 5000000,
          totalOutstanding: 0,
          totalOutstandingPaise: 0,
          netWorth: 50000,
          netWorthPaise: 5000000,
          accountCount: 1,
          primaryAccount: null,
        },
        cashflow: {
          month: "2026-12",
          totalIncome: 0,
          totalIncomePaise: 0,
          totalExpense: 0,
          totalExpensePaise: 0,
          netCashflow: 0,
          netCashflowPaise: 0,
          safeToSpendToday: 50000,
          safeToSpendTodayPaise: 5000000,
        },
        spendingBreakdown: [],
        budgets: {
          totalBudgets: 0,
          activeBudgets: 0,
          exceededBudgets: 0,
          approachingBudgets: 0,
          totalBudgetAmount: 0,
          totalSpentAmount: 0,
          overallUtilizationPercent: 0,
          alerts: [],
        },
        goals: {
          totalGoals: 0,
          activeCount: 0,
          completedCount: 0,
          totalTargetAmount: 0,
          totalTargetPaise: 0,
          totalSavedAmount: 0,
          totalSavedPaise: 0,
          overallProgressPercent: 0,
        },
        upcomingBills: {
          count: 0,
          overdueCount: 0,
          totalAmount: 0,
          totalPaise: 0,
          items: [],
        },
        recentTransactions: [],
        unreadNotificationsCount: 0,
      },
    });

    globalThis.fetch = jest.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      if (url.endsWith("/transactions") && method === "POST") {
        accountBalance = 60000;
        return mockJsonResponse(201, { success: true, data: { transaction: txDoc } });
      }
      if (url.includes("/transactions/tx-1") && method === "PATCH") {
        accountBalance = 62000;
        return mockJsonResponse(200, {
          success: true,
          data: { transaction: { ...txDoc, amount: 12000 } },
        });
      }
      if (url.includes("/transactions/tx-1") && method === "DELETE") {
        accountBalance = 50000;
        return mockJsonResponse(200, { success: true, data: null });
      }
      if (url.includes("/transactions/summary")) {
        return mockJsonResponse(200, {
          success: true,
          data: { totalIncome: accountBalance - 50000, totalExpense: 0, totalTransfer: 0, netCashflow: accountBalance - 50000, transactionCount: 1, expenseByCategory: [] },
        });
      }
      if (url.includes("/transactions")) {
        return mockJsonResponse(200, {
          success: true,
          data: { items: [txDoc], pagination: { page: 1, limit: 20, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false } },
        });
      }
      if (url.includes("/categories")) {
        return mockJsonResponse(200, { success: true, data: { categories: [salaryCat] } });
      }
      if (url.includes("/accounts")) {
        return mockJsonResponse(200, {
          success: true,
          data: {
            accounts: [
              {
                _id: "acc-1",
                userId: "u1",
                name: "HDFC",
                kind: "savings",
                openingBalance: 50000,
                balance: accountBalance,
                currency: "INR",
                isPrimary: true,
                icon: "landmark",
              },
            ],
            totalBalance: accountBalance,
          },
        });
      }
      if (url.includes("/dashboard/overview") || url.includes("/dashboard/summary")) {
        return mockJsonResponse(200, {
          success: true,
          data: {
            ...useDashboardStore.getState().overview,
            accounts: { totalBalance: accountBalance, totalBalancePaise: accountBalance * 100, count: 1 },
          },
        });
      }
      if (url.includes("/dashboard/cashflow")) {
        return mockJsonResponse(200, {
          success: true,
          data: { range: "1M", startDate: "2026-12-01", endDate: "2026-12-31", series: [] },
        });
      }
      return mockJsonResponse(200, { success: true, data: {} });
    }) as unknown as typeof fetch;

    await useTransactionStore.getState().createTransaction({
      accountId: "acc-1",
      categoryId: "cat-sal",
      type: "income",
      amount: 10000,
      name: "Salary",
    });
    expect(useAccountsStore.getState().totalBalance).toBe(60000);
    expect(useDashboardStore.getState().overview?.accounts.totalBalance).toBe(60000);

    await useTransactionStore.getState().updateTransaction("tx-1", { amount: 12000 });
    expect(useAccountsStore.getState().totalBalance).toBe(62000);
    expect(useDashboardStore.getState().overview?.accounts.totalBalance).toBe(62000);

    await useTransactionStore.getState().deleteTransaction("tx-1");
    expect(useAccountsStore.getState().totalBalance).toBe(50000);
    expect(useDashboardStore.getState().overview?.accounts.totalBalance).toBe(50000);
  });
});
