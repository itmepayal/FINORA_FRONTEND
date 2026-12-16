import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { useSettingsStore } from "../../../store/settings/settings.store";
import { useTransactions } from "../../../store/transactions";

jest.mock("expo-sqlite/kv-store", () => ({
  __esModule: true,
  default: {
    getItemSync: jest.fn(() => null),
    setItemSync: jest.fn(),
    removeItemSync: jest.fn(),
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
  },
}));

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: jest.fn(),
    getAllAsync: jest.fn(async () => []),
    getFirstAsync: jest.fn(async () => null),
    runAsync: jest.fn(),
    withTransactionAsync: jest.fn(async (fn: () => Promise<void>) => fn()),
  })),
}));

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

describe("Settings & Security Audit Logs API & Zustand Store (All 3 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useSettingsStore.getState().resetSettingsState();
    await saveAuthTokens({
      accessToken: "settings-access-token",
      refreshToken: "settings-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("loads preferences, applies partial PATCH updates, and rolls back on failure", async () => {
    const initialPrefs = {
      userId: "u1",
      notifications: true,
      upiTracking: false,
      appLock: true,
      hideBalance: false,
      cloudBackup: true,
      currency: "INR",
      language: "en" as const,
    };

    const updatedPrefs = {
      ...initialPrefs,
      hideBalance: true,
      language: "hi" as const,
    };

    const fetchMock = jest
      .fn()
      // GET /settings/preferences
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { preferences: initialPrefs },
        }),
      )
      // PATCH /settings/preferences (success)
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { preferences: updatedPrefs },
        }),
      )
      // PATCH /settings/preferences (failure -> rollback)
      .mockResolvedValueOnce(
        mockJsonResponse(500, {
          success: false,
          message: "Failed to save preference",
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const loaded = await useSettingsStore.getState().fetchPreferences();
    expect(loaded?.appLock).toBe(true);
    expect(useTransactions.getState().preferences.appLock).toBe(true);

    const saved = await useSettingsStore
      .getState()
      .updatePreferences({ hideBalance: true, language: "hi" });
    expect(saved.hideBalance).toBe(true);
    expect(useTransactions.getState().preferences.hideBalance).toBe(true);

    await expect(
      useSettingsStore.getState().updatePreferences({ hideBalance: false }),
    ).rejects.toThrow("Failed to save preference");
    // Rolled back to previous value
    expect(useSettingsStore.getState().preferences?.hideBalance).toBe(true);
    expect(useTransactions.getState().preferences.hideBalance).toBe(true);
  });

  it("fetches paginated audit logs and loads next page", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            items: [
              {
                _id: "log-1",
                userId: "u1",
                action: "TRANSFER_CREATED",
                resourceType: "transfer",
                createdAt: "2026-12-16T05:00:00.000Z",
              },
            ],
            pagination: {
              page: 1,
              limit: 20,
              total: 2,
              totalPages: 2,
              hasNextPage: true,
              hasPreviousPage: false,
            },
          },
        }),
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            items: [
              {
                _id: "log-2",
                userId: "u1",
                action: "BUDGET_CREATED",
                resourceType: "budget",
                createdAt: "2026-12-16T04:00:00.000Z",
              },
            ],
            pagination: {
              page: 2,
              limit: 20,
              total: 2,
              totalPages: 2,
              hasNextPage: false,
              hasPreviousPage: true,
            },
          },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await useSettingsStore.getState().fetchAuditLogs();
    expect(useSettingsStore.getState().auditLogs).toHaveLength(1);

    await useSettingsStore.getState().loadMoreAuditLogs();
    expect(useSettingsStore.getState().auditLogs).toHaveLength(2);
    expect(useSettingsStore.getState().auditPagination?.hasNextPage).toBe(
      false,
    );
  });
});
