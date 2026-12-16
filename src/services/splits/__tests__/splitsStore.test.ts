import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { buildSplitExpenseRecord } from "../../../features/split-expenses/splitHelpers";
import { useSplitsStore } from "../../../store/splits/splits.store";

jest.mock("lucide-react-native", () => ({}));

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

describe("Splits API, Store & Deterministic Paise Calculations (All 6 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useSplitsStore.getState().reset();
    await saveAuthTokens({
      accessToken: "splits-access-token",
      refreshToken: "splits-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("calculates equal (deterministic remainder), custom, and percentage splits accurately", () => {
    const equalRes = buildSplitExpenseRecord({
      title: "Team Lunch",
      total: "1000",
      people: "A, B, C",
      values: "",
      mode: "equal",
      direction: "receive",
      editing: null,
    });
    expect(equalRes.ok).toBe(true);
    if (equalRes.ok) {
      expect(equalRes.record.shares.map((s) => s.amount)).toEqual([
        333.34, 333.33, 333.33,
      ]);
    }

    const pctRes = buildSplitExpenseRecord({
      title: "Cab",
      total: "500",
      people: "Rahul, Neha",
      values: "60, 40",
      mode: "percentage",
      direction: "receive",
      editing: null,
    });
    expect(pctRes.ok).toBe(true);
    if (pctRes.ok) {
      expect(pctRes.record.shares.map((s) => s.amount)).toEqual([300, 200]);
    }

    const badCustom = buildSplitExpenseRecord({
      title: "Cab",
      total: "500",
      people: "Rahul, Neha",
      values: "400, 200",
      mode: "custom",
      direction: "receive",
      editing: null,
    });
    expect(badCustom.ok).toBe(false);
  });

  it("integrates GET list, POST create, GET by id, PATCH update, PATCH settle, and DELETE", async () => {
    const sampleSplit = {
      _id: "split-1",
      userId: "u1",
      title: "Dinner",
      totalAmount: 1000,
      splitMode: "equal",
      expenseDate: "2026-12-16T00:00:00.000Z",
      isFullySettled: false,
      shares: [
        {
          _id: "share-1",
          sharedExpenseId: "split-1",
          participantName: "Rahul",
          amount: 500,
          direction: "receive",
          settled: false,
        },
      ],
    };

    const listResponse = {
      items: [sampleSplit],
      summary: {
        receiveTotal: 500,
        payableTotal: 0,
        netBalance: 500,
        unsettledCount: 1,
      },
      pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };

    const fetchMock = jest
      .fn()
      // fetchSplits
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: listResponse }),
      )
      // createSplit + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(201, { success: true, data: { split: sampleSplit } }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: listResponse }),
      )
      // fetchSplitById
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: { split: sampleSplit } }),
      )
      // updateSplit + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: { split: sampleSplit } }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: listResponse }),
      )
      // settleShare + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            share: { ...sampleSplit.shares[0], settled: true },
          },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, { success: true, data: listResponse }),
      )
      // deleteSplit + refresh
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { deletedId: "split-1" },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            ...listResponse,
            items: [],
            summary: {
              receiveTotal: 0,
              payableTotal: 0,
              netBalance: 0,
              unsettledCount: 0,
            },
          },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useSplitsStore.getState().fetchSplits();
    expect(useSplitsStore.getState().items).toHaveLength(1);
    expect(useSplitsStore.getState().summary.receiveTotal).toBe(500);

    await useSplitsStore.getState().createSplit({
      title: "Dinner",
      totalAmount: 1000,
      splitMode: "equal",
      shares: [{ participantName: "Rahul", direction: "receive" }],
    });

    const detail = await useSplitsStore.getState().fetchSplitById("split-1");
    expect(detail._id).toBe("split-1");

    await useSplitsStore.getState().updateSplit("split-1", { title: "Lunch" });
    await useSplitsStore.getState().settleShare("split-1", "share-1", true);
    await useSplitsStore.getState().deleteSplit("split-1");

    expect(useSplitsStore.getState().items).toHaveLength(0);
    expect(useSplitsStore.getState().summary.receiveTotal).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it("integrates split groups, expenses, simplified settlements, and settlement confirmation lifecycle", async () => {
    const sampleGroup = {
      _id: "grp-1",
      name: "Goa Trip",
      createdBy: "u1",
      currency: "INR",
      status: "active",
      createdAt: "2026-12-16T00:00:00.000Z",
      updatedAt: "2026-12-16T00:00:00.000Z",
    };

    const fetchMock = jest.fn().mockImplementation((url: string) => {
      if (url.endsWith("/splits/groups") || url.includes("/splits/groups?")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: {
              groups: [sampleGroup],
              pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
            },
          }),
        );
      }
      if (url.endsWith("/splits/groups/grp-1/balances")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: {
              totalGroupExpensesPaise: 100000,
              totalGroupExpenses: 1000,
              expenseCount: 1,
              totalConfirmedSettlementsPaise: 0,
              totalConfirmedSettlements: 0,
              totalPendingSettlementsPaise: 50000,
              totalPendingSettlements: 500,
              totalReceivablePaise: 50000,
              totalReceivable: 500,
              totalPayablePaise: 50000,
              totalPayable: 500,
              participantBalances: [],
            },
          }),
        );
      }
      if (url.endsWith("/splits/groups/grp-1/participants")) {
        return Promise.resolve(
          mockJsonResponse(200, { success: true, data: { participants: [] } }),
        );
      }
      if (url.includes("/splits/groups/grp-1/expenses")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: {
              expenses: [],
              expense: { _id: "exp-1", description: "Hotel", amount: 1000 },
              pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
            },
          }),
        );
      }
      if (url.includes("/splits/groups/grp-1/settlements")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: {
              settlements: [],
              settlement: { _id: "sett-1", amount: 500, status: "pending" },
              pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
            },
          }),
        );
      }
      if (url.endsWith("/splits/groups/grp-1/simplified-settlements")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: { groupId: "grp-1", currency: "INR", suggestedSettlements: [] },
          }),
        );
      }
      if (url.endsWith("/splits/groups/grp-1/reports")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: {
              groupId: "grp-1",
              currency: "INR",
              month: null,
              periodSummary: { totalExpensesPaise: 100000, totalExpenses: 1000, expenseCount: 1 },
              monthlyBreakdown: [],
              participantSummary: [],
              pendingDues: { totalReceivablePaise: 0, totalReceivable: 0, totalPayablePaise: 0, totalPayable: 0, pendingSettlements: [] },
            },
          }),
        );
      }
      if (url.includes("/splits/groups/grp-1/activity")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: { activities: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } },
          }),
        );
      }
      if (url.endsWith("/splits/settlements/sett-1/confirm")) {
        return Promise.resolve(
          mockJsonResponse(200, {
            success: true,
            data: { settlement: { _id: "sett-1", status: "confirmed" } },
          }),
        );
      }
      return Promise.resolve(
        mockJsonResponse(200, {
          success: true,
          data: { group: sampleGroup, balances: {}, recentExpenses: [], recentSettlements: [] },
        }),
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useSplitsStore.getState().fetchGroups();
    expect(useSplitsStore.getState().groups).toHaveLength(1);

    await useSplitsStore.getState().fetchGroupWorkspace("grp-1");
    expect(useSplitsStore.getState().selectedGroup?._id).toBe("grp-1");
    expect(useSplitsStore.getState().groupBalances?.totalGroupExpenses).toBe(1000);

    await useSplitsStore.getState().createSettlement("grp-1", {
      toUserId: "u2",
      amount: 500,
      idempotencyKey: "idem-1",
    });
    await useSplitsStore.getState().confirmSettlement("grp-1", "sett-1");

    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.some((u) => u.endsWith("/splits/groups/grp-1/settlements"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/splits/settlements/sett-1/confirm"))).toBe(true);
  });
});
