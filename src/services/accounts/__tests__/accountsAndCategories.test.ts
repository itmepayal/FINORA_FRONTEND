import { clearAuthSession, saveAuthTokens } from "../../../features/auth/services/authSession.service";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useCategoriesStore } from "../../../store/categories/categories.store";
import { useTransactionStore } from "../../../store/transaction/transaction.store";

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

describe("Categories & Accounts API + Zustand Stores (All 9 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useCategoriesStore.getState().resetStore();
    useAccountsStore.getState().resetStore();
    useTransactionStore.getState().resetStore();
    await saveAuthTokens({ accessToken: "cat-acc-token", refreshToken: "cat-acc-refresh" });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("integrates GET, POST, PATCH, and DELETE for Categories", async () => {
    const sysCat = { _id: "cat-sys", userId: null, name: "Food", icon: "utensils", kind: "expense" };
    const customCat = { _id: "cat-custom", userId: "u1", name: "Coffee", icon: "coffee", kind: "expense" };
    const updatedCat = { ...customCat, name: "Specialty Coffee" };

    globalThis.fetch = jest
      .fn()
      // GET /categories
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [sysCat] } }))
      // POST /categories -> + refresh GET /categories
      .mockResolvedValueOnce(mockJsonResponse(201, { success: true, data: { category: customCat } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [sysCat, customCat] } }))
      // PATCH /categories/:id -> + refresh GET /categories
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { category: updatedCat } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [sysCat, updatedCat] } }))
      // DELETE /categories/:id
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null })) as unknown as typeof fetch;

    const store = useCategoriesStore.getState();
    await store.fetchCategories();
    expect(useCategoriesStore.getState().systemCategories).toHaveLength(1);
    expect(useCategoriesStore.getState().customCategories).toHaveLength(0);

    await store.createCategory({ name: "Coffee", icon: "coffee", kind: "expense" });
    expect(useCategoriesStore.getState().customCategories).toHaveLength(1);

    await store.updateCategory("cat-custom", { name: "Specialty Coffee" });
    expect(useCategoriesStore.getState().customCategories[0].name).toBe("Specialty Coffee");

    await store.deleteCategory("cat-custom");
    expect(useCategoriesStore.getState().customCategories).toHaveLength(0);
  });

  it("integrates GET, POST, PATCH, DELETE, and POST transfer for Accounts", async () => {
    const acc1 = {
      _id: "acc1",
      userId: "u1",
      name: "HDFC",
      kind: "savings",
      balance: 5000,
      currency: "INR",
      isPrimary: true,
      icon: "landmark",
    };
    const acc2 = {
      _id: "acc2",
      userId: "u1",
      name: "Cash",
      kind: "cash",
      balance: 1000,
      currency: "INR",
      isPrimary: false,
      icon: "wallet",
    };

    const fetchMock = jest
      .fn()
      // GET /accounts
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [acc1], totalBalance: 5000 } }))
      // POST /accounts -> + fetchAccounts + syncReferenceData (categories + accounts)
      .mockResolvedValueOnce(mockJsonResponse(201, { success: true, data: { account: acc2 } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [acc1, acc2], totalBalance: 6000 } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [acc1, acc2], totalBalance: 6000 } }))
      // PATCH /accounts/:id -> + fetchAccounts + syncReferenceData
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { account: { ...acc2, name: "Petty Cash" } } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [acc1, { ...acc2, name: "Petty Cash" }], totalBalance: 6000 } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [acc1, { ...acc2, name: "Petty Cash" }], totalBalance: 6000 } }))
      // POST /accounts/transfer -> + fetchAccounts + fetchTransactions + fetchTransactionSummary + syncReferenceData
      .mockResolvedValueOnce(
        mockJsonResponse(201, {
          success: true,
          data: {
            transaction: { _id: "tx-tr-1", type: "transfer", amount: 500, name: "Top up", occurredAt: "2026-12-15T12:00:00Z" },
            fromAccount: { ...acc1, balance: 4500 },
            toAccount: { ...acc2, name: "Petty Cash", balance: 1500 },
          },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            accounts: [
              { ...acc1, balance: 4500 },
              { ...acc2, name: "Petty Cash", balance: 1500 },
            ],
            totalBalance: 6000,
          },
        }),
      )
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: [], meta: { pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false } } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { totalIncome: 0, totalExpense: 0, totalTransfer: 500, netCashflow: 0, transactionCount: 1, expenseByCategory: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [{ ...acc1, balance: 4500 }, { ...acc2, name: "Petty Cash", balance: 1500 }], totalBalance: 6000 } }))
      // DELETE /accounts/:id -> + fetchAccounts + syncReferenceData
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [{ ...acc1, balance: 4500 }], totalBalance: 4500 } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [{ ...acc1, balance: 4500 }], totalBalance: 4500 } }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const store = useAccountsStore.getState();
    await store.fetchAccounts();
    expect(useAccountsStore.getState().totalBalance).toBe(5000);

    await store.createAccount({ name: "Cash", kind: "cash", balance: 1000 });
    expect(useAccountsStore.getState().accounts).toHaveLength(2);
    expect(useAccountsStore.getState().totalBalance).toBe(6000);

    await store.updateAccount("acc2", { name: "Petty Cash" });
    expect(useAccountsStore.getState().accounts[1].name).toBe("Petty Cash");

    const transferRes = await store.transferFunds({
      fromAccountId: "acc1",
      toAccountId: "acc2",
      amount: 500,
      note: "Top up",
    });
    expect(transferRes.fromAccount.balance).toBe(4500);
    expect(transferRes.toAccount.balance).toBe(1500);

    await store.deleteAccount("acc2");
    expect(useAccountsStore.getState().accounts).toHaveLength(1);
    expect(useAccountsStore.getState().totalBalance).toBe(4500);
  });
});
