import { useAttachmentStore } from "../../../store/attachments/attachments.store";
import type { BackendAttachment } from "../../../services/attachments/attachments.types";
import { clearAuthSession, saveAuthTokens } from "../../auth/services/authSession.service";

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

describe("TransactionReceiptsSection Zustand Snapshot Stability", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useAttachmentStore.getState().reset();
    await saveAuthTokens({ accessToken: "att-token", refreshToken: "att-refresh" });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("returns stable snapshot references for empty, populated, and switched transaction IDs", async () => {
    const EMPTY: BackendAttachment[] = [];
    const selectFor = (txId: string) =>
      useAttachmentStore.getState().byTransaction[txId] ?? EMPTY;

    // Repeated snapshot reads when empty must return the exact same reference
    const snap1 = selectFor("tx-missing");
    const snap2 = selectFor("tx-missing");
    expect(Object.is(snap1, snap2)).toBe(true);

    const att: BackendAttachment = {
      _id: "att-1",
      userId: "u1",
      transactionId: "tx-1",
      storageUri: "https://example.com/r1.jpg",
      mimeType: "image/jpeg",
      createdAt: "2026-12-01T10:00:00.000Z",
    };

    globalThis.fetch = jest.fn(async () =>
      mockJsonResponse(200, {
        success: true,
        data: { items: [att], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } },
      }),
    ) as unknown as typeof fetch;

    await useAttachmentStore.getState().fetchAttachments({ transactionId: "tx-1" });

    const populated1 = selectFor("tx-1");
    const populated2 = selectFor("tx-1");
    expect(Object.is(populated1, populated2)).toBe(true);
    expect(populated1).toHaveLength(1);

    // Switching to another transaction without receipts remains stable
    const other1 = selectFor("tx-2");
    const other2 = selectFor("tx-2");
    expect(Object.is(other1, other2)).toBe(true);
    expect(other1).toHaveLength(0);
  });

  it("sets error state and stops loading cleanly when fetchAttachments fails", async () => {
    globalThis.fetch = jest.fn(async () =>
      mockJsonResponse(500, { success: false, message: "Server error" }),
    ) as unknown as typeof fetch;

    const result = await useAttachmentStore
      .getState()
      .fetchAttachments({ transactionId: "tx-err" });

    expect(result).toEqual([]);
    expect(useAttachmentStore.getState().isLoading).toBe(false);
    expect(useAttachmentStore.getState().error).toBeTruthy();
  });
});
