import * as SecureStore from "expo-secure-store";
import { saveAuthTokens, clearAuthSession } from "../../../features/auth/services/authSession.service";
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

describe("Transaction API & Zustand Store Integration (All 6 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useTransactionStore.getState().resetStore();
    await saveAuthTokens({ accessToken: "tx-access-token", refreshToken: "tx-refresh-token" });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("integrates GET summary, GET paginated list, GET by id, POST create, PATCH update, and DELETE", async () => {
    const sampleTx = {
      _id: "507f1f77bcf86cd799439011",
      userId: "u1",
      accountId: { _id: "acc1", name: "HDFC", kind: "savings", icon: "landmark" },
      categoryId: { _id: "cat1", name: "Food", icon: "utensils", kind: "expense" },
      type: "expense",
      amount: 350,
      currency: "INR",
      name: "Lunch",
      occurredAt: "2026-12-15T12:00:00.000Z",
      paymentMethod: "UPI",
      note: "Team lunch",
    };

    const summaryPayload = {
      totalIncome: 5000,
      totalExpense: 350,
      totalTransfer: 0,
      netCashflow: 4650,
      transactionCount: 1,
      expenseByCategory: [{ categoryId: "cat1", name: "Food", icon: "utensils", total: 350, count: 1 }],
    };

    const fetchMock = jest
      .fn()
      // 1. fetchTransactionSummary
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: summaryPayload }))
      // 2. fetchTransactions
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: [sampleTx],
          meta: {
            pagination: {
              page: 1,
              limit: 20,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          },
        }),
      )
      // 3. fetchTransactionDetails
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { transaction: sampleTx } }))
      // 4. createTransaction -> POST /transactions + refresh list + summary + syncReferenceData (categories + accounts)
      .mockResolvedValueOnce(mockJsonResponse(201, { success: true, data: { transaction: sampleTx } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: [sampleTx], meta: { pagination: { page: 1, limit: 20, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false } } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: summaryPayload }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [], totalBalance: 0 } }))
      // 5. updateTransaction -> PATCH /transactions/:id + refresh list + summary + syncReferenceData
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { transaction: { ...sampleTx, amount: 400, name: "Updated Lunch" } } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: [{ ...sampleTx, amount: 400, name: "Updated Lunch" }], meta: { pagination: { page: 1, limit: 20, total: 1, totalPages: 1, hasNextPage: false, hasPreviousPage: false } } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { ...summaryPayload, totalExpense: 400, netCashflow: 4600 } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [], totalBalance: 0 } }))
      // 6. deleteTransaction -> DELETE /transactions/:id + refresh list + summary + syncReferenceData
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: null }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: [], meta: { pagination: { page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false } } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { ...summaryPayload, totalExpense: 0, netCashflow: 5000, transactionCount: 0 } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { categories: [] } }))
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { accounts: [], totalBalance: 0 } }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const store = useTransactionStore.getState();
    await store.fetchTransactionSummary();
    expect(useTransactionStore.getState().transactionSummary?.netCashflow).toBe(4650);

    await store.fetchTransactions({ reset: true });
    expect(useTransactionStore.getState().transactions).toHaveLength(1);
    expect(useTransactionStore.getState().transactions[0].amount).toBe(-350);

    const details = await store.fetchTransactionDetails(sampleTx._id);
    expect(details?.name).toBe("Lunch");

    await store.createTransaction({
      accountId: "acc1",
      categoryId: "cat1",
      type: "expense",
      amount: 350,
      name: "Lunch",
    });

    const updated = await store.updateTransaction(sampleTx._id, {
      name: "Updated Lunch",
      amount: 400,
    });
    expect(updated.name).toBe("Updated Lunch");
    expect(useTransactionStore.getState().transactionSummary?.netCashflow).toBe(4600);

    await store.deleteTransaction(sampleTx._id);
    expect(useTransactionStore.getState().transactions).toHaveLength(0);
    expect(useTransactionStore.getState().transactionSummary?.netCashflow).toBe(5000);
  });

  it("sets error state on API failure without injecting mock fallback data", async () => {
    globalThis.fetch = jest.fn().mockResolvedValueOnce(
      mockJsonResponse(500, {
        success: false,
        message: "Database unavailable",
        error: { code: "INTERNAL_SERVER_ERROR" },
      }),
    ) as unknown as typeof fetch;

    await useTransactionStore.getState().fetchTransactions({ reset: true });
    expect(useTransactionStore.getState().transactions).toEqual([]);
    expect(useTransactionStore.getState().error).toBe("Database unavailable");
  });
});
