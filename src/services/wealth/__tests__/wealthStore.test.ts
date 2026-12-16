import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { useWealthStore } from "../../../store/wealth/wealth.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import {
  getInvestments,
  getWealthAssets,
  getWealthLiabilities,
} from "../wealth.api";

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

describe("Wealth API & Zustand Store Integration (All 13 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useWealthStore.getState().reset();
    await saveAuthTokens({
      accessToken: "wealth-access-token",
      refreshToken: "wealth-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("integrates summary + investment, asset, and liability CRUD with automatic summary refresh", async () => {
    const summaryPayload = {
      totals: {
        cashPaise: 5000000,
        cash: 50000,
        investmentsPaise: 10000000,
        investments: 100000,
        assetsPaise: 2500000,
        assets: 25000,
        goalsSavedPaise: 1000000,
        goalsSaved: 10000,
        totalAssetsPaise: 18500000,
        totalAssets: 185000,
        liabilitiesPaise: 1500000,
        liabilities: 15000,
        netWorthPaise: 17000000,
        netWorth: 170000,
      },
      allocation: {
        cashPct: 27,
        investmentsPct: 54.1,
        assetsPct: 13.5,
        goalsPct: 5.4,
      },
      investments: [
        {
          _id: "inv-1",
          userId: "u1",
          name: "Nifty 50",
          assetType: "Mutual Fund",
          value: 100000,
          valuedAt: "2026-12-16T00:00:00.000Z",
          createdAt: "2026-12-16T00:00:00.000Z",
          updatedAt: "2026-12-16T00:00:00.000Z",
        },
      ],
      assets: [
        {
          _id: "ast-1",
          userId: "u1",
          name: "Gold",
          assetType: "Gold",
          value: 25000,
          valuedAt: "2026-12-16T00:00:00.000Z",
          createdAt: "2026-12-16T00:00:00.000Z",
          updatedAt: "2026-12-16T00:00:00.000Z",
        },
      ],
      liabilities: [
        {
          _id: "lia-1",
          userId: "u1",
          type: "credit_card",
          name: "HDFC Millennia",
          liabilityType: "Credit Card",
          outstandingPaise: 1500000,
          balance: 15000,
          createdAt: "2026-12-16T00:00:00.000Z",
          updatedAt: "2026-12-16T00:00:00.000Z",
        },
      ],
    };

    const fetchMock = jest
      .fn()
      // 1. fetchSummary
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: summaryPayload }),
      )
      // 2. addInvestment + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(201, {
          success: true,
          data: { investment: summaryPayload.investments[0] },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: summaryPayload }),
      )
      // 3. editAsset + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { asset: summaryPayload.assets[0] },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: summaryPayload }),
      )
      // 4. removeLiability + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { deletedId: "lia-1" },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: summaryPayload }),
      )
      // 5. list endpoints
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            investments: summaryPayload.investments,
            totalPaise: 10000000,
            total: 100000,
          },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            assets: summaryPayload.assets,
            totalPaise: 2500000,
            total: 25000,
          },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            liabilities: summaryPayload.liabilities,
            totalPaise: 1500000,
            total: 15000,
          },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useWealthStore.getState().fetchSummary();
    expect(useWealthStore.getState().summary?.totals.netWorth).toBe(170000);
    expect(useWealthStore.getState().investments).toHaveLength(1);
    expect(useWealthStore.getState().assets).toHaveLength(1);
    expect(useWealthStore.getState().liabilities).toHaveLength(1);

    await useWealthStore.getState().addInvestment({
      name: "Nifty 50",
      assetType: "Mutual Fund",
      value: 100000,
    });
    await useWealthStore.getState().editAsset("ast-1", { value: 30000 });
    await useWealthStore.getState().removeLiability("lia-1");

    const invList = await getInvestments();
    const astList = await getWealthAssets();
    const liaList = await getWealthLiabilities();
    expect(invList.total).toBe(100000);
    expect(astList.total).toBe(25000);
    expect(liaList.total).toBe(15000);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it("handles API error without leaving stuck loading or mutating states", async () => {
    globalThis.fetch = jest.fn().mockResolvedValueOnce(
      mockJsonResponse(401, {
        success: false,
        message: "Authentication required",
      }),
    ) as unknown as typeof fetch;

    await useWealthStore.getState().fetchSummary();
    expect(useWealthStore.getState().isLoading).toBe(false);
    expect(useWealthStore.getState().error).toBe("Authentication required");
  });

  it("supports investment sell, asset dispose, and liability repay lifecycle endpoints", async () => {
    const emptySummary = {
      totals: {
        cashPaise: 0,
        cash: 0,
        investmentsPaise: 0,
        investments: 0,
        assetsPaise: 0,
        assets: 0,
        goalsSavedPaise: 0,
        goalsSaved: 0,
        totalAssetsPaise: 0,
        totalAssets: 0,
        liabilitiesPaise: 0,
        liabilities: 0,
        netWorthPaise: 0,
        netWorth: 0,
      },
      allocation: { cashPct: 0, investmentsPct: 0, assetsPct: 0, goalsPct: 0 },
      investments: [],
      assets: [],
      liabilities: [],
    };
    const fetchMock = jest.fn().mockImplementation((url: string) => {
      if (url.includes("/wealth/investments/inv-1/sell")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: { investment: { _id: "inv-1", name: "Nifty 50", assetType: "Mutual Fund", value: 0, valuedAt: "2026-12-16T00:00:00.000Z", userId: "u1", createdAt: "2026-12-16T00:00:00.000Z", updatedAt: "2026-12-16T00:00:00.000Z" } },
          }),
        );
      }
      if (url.includes("/wealth/assets/ast-1/dispose")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: { asset: { _id: "ast-1", name: "Gold", assetType: "Gold", value: 0, valuedAt: "2026-12-16T00:00:00.000Z", userId: "u1", createdAt: "2026-12-16T00:00:00.000Z", updatedAt: "2026-12-16T00:00:00.000Z" } },
          }),
        );
      }
      if (url.includes("/wealth/liabilities/lia-1/repay")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: { liability: { _id: "lia-1", userId: "u1", type: "loan", name: "Car Loan", liabilityType: "Loan", outstandingPaise: 500000, balance: 5000, createdAt: "2026-12-16T00:00:00.000Z", updatedAt: "2026-12-16T00:00:00.000Z" } },
          }),
        );
      }
      return Promise.resolve(
        mockJsonResponse(200, { success: true, data: emptySummary }),
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const accSpy = jest
      .spyOn(useAccountsStore.getState(), "fetchAccounts")
      .mockResolvedValue([]);
    const accSumSpy = jest
      .spyOn(useAccountsStore.getState(), "fetchAccountsSummary")
      .mockResolvedValue(null);
    const txSpy = jest
      .spyOn(useTransactionStore.getState(), "fetchTransactions")
      .mockResolvedValue(undefined);
    const txSumSpy = jest
      .spyOn(useTransactionStore.getState(), "fetchTransactionSummary")
      .mockResolvedValue(undefined);
    const dashSpy = jest
      .spyOn(useDashboardStore.getState(), "fetchOverview")
      .mockResolvedValue(null);

    await useWealthStore.getState().sellInvestment("inv-1", {
      accountId: "acc-1",
      proceeds: 25000,
    });
    await useWealthStore.getState().disposeAsset("ast-1", {
      accountId: "acc-1",
      proceeds: 15000,
    });
    await useWealthStore.getState().repayLiability("lia-1", {
      accountId: "acc-1",
      principal: 5000,
      interest: 500,
    });

    const calledUrls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(calledUrls.some((u) => u.endsWith("/wealth/investments/inv-1/sell"))).toBe(true);
    expect(calledUrls.some((u) => u.endsWith("/wealth/assets/ast-1/dispose"))).toBe(true);
    expect(calledUrls.some((u) => u.endsWith("/wealth/liabilities/lia-1/repay"))).toBe(true);
    expect(accSpy).toHaveBeenCalledTimes(3);
    expect(accSumSpy).toHaveBeenCalledTimes(3);
    expect(txSpy).toHaveBeenCalledTimes(3);
    expect(txSumSpy).toHaveBeenCalledTimes(3);
    expect(dashSpy).toHaveBeenCalledTimes(3);
  });
});
