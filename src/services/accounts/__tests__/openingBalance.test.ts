import { clearAuthSession, saveAuthTokens } from "../../../features/auth/services/authSession.service";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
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

describe("Opening Balance & Balance Adjustment Store Integration", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useAccountsStore.getState().resetStore();
    useTransactionStore.getState().resetStore();
    await saveAuthTokens({ accessToken: "ob-token", refreshToken: "ob-refresh" });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("sends openingBalance when creating accounts with ₹0 and ₹50,000 and updates store", async () => {
    const accZero = {
      _id: "acc-0",
      userId: "u1",
      name: "Zero Cash",
      kind: "cash",
      openingBalance: 0,
      balance: 0,
      currency: "INR",
      isPrimary: true,
      icon: "banknote",
    };
    const accFifty = {
      _id: "acc-50k",
      userId: "u1",
      name: "HDFC Savings",
      kind: "savings",
      openingBalance: 50000,
      balance: 50000,
      currency: "INR",
      isPrimary: false,
      icon: "landmark",
    };

    let currentAccounts: (typeof accZero | typeof accFifty)[] = [];
    const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      if (url.includes("/categories")) {
        return mockJsonResponse(200, { success: true, data: { categories: [] } });
      }
      if (url.endsWith("/accounts") && method === "POST") {
        const body = JSON.parse((init?.body as string) ?? "{}");
        const created = body.openingBalance === 0 ? accZero : accFifty;
        currentAccounts = [...currentAccounts, created];
        return mockJsonResponse(201, { success: true, data: { account: created } });
      }
      if (url.includes("/accounts") && method === "GET") {
        const totalBalance = currentAccounts.reduce((sum, a) => sum + a.balance, 0);
        return mockJsonResponse(200, {
          success: true,
          data: { accounts: currentAccounts, totalBalance },
        });
      }
      return mockJsonResponse(200, { success: true, data: {} });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const store = useAccountsStore.getState();
    await store.createAccount({ name: "Zero Cash", kind: "cash", openingBalance: 0, currency: "INR", isPrimary: true });
    expect(useAccountsStore.getState().totalBalance).toBe(0);

    await store.createAccount({ name: "HDFC Savings", kind: "savings", openingBalance: 50000, currency: "INR", isPrimary: false });
    expect(useAccountsStore.getState().totalBalance).toBe(50000);
    expect(useAccountsStore.getState().accounts[1].openingBalance).toBe(50000);
  });

  it("sends balance and reason when reconciling account balance", async () => {
    const updatedAcc = {
      _id: "acc-1",
      userId: "u1",
      name: "HDFC",
      kind: "savings",
      openingBalance: 25000,
      balance: 26500,
      currency: "INR",
      isPrimary: true,
      icon: "landmark",
    };

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, { success: true, data: { account: updatedAcc } }))
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: { accounts: [updatedAcc], totalBalance: 26500 } }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useAccountsStore.getState().updateAccount("acc-1", {
      balance: 26500,
      reason: "Bank statement reconciliation",
    });

    const patchCall = fetchMock.mock.calls[0];
    expect(patchCall[0]).toContain("/accounts/acc-1");
    expect(JSON.parse(patchCall[1].body as string)).toEqual({
      balance: 26500,
      reason: "Bank statement reconciliation",
    });
    expect(useAccountsStore.getState().totalBalance).toBe(26500);
  });
});
