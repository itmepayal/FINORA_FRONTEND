import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { useSyncStore } from "../../../store/sync/sync.store";
import { validateBackupExport } from "../sync.service";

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

const mockFileCreate = jest.fn();
const mockFileWrite = jest.fn(async () => undefined);
const mockFileDelete = jest.fn();
jest.mock("expo-file-system", () => ({
  Paths: { cache: "/tmp/finora-cache" },
  File: jest.fn().mockImplementation((_dir: string, name: string) => ({
    uri: `/tmp/finora-cache/${name}`,
    exists: true,
    create: mockFileCreate,
    write: mockFileWrite,
    delete: mockFileDelete,
  })),
}));

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("Cloud Sync API, Backup Export & Zustand Store (All 4 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    mockFileCreate.mockClear();
    mockFileWrite.mockClear();
    mockFileDelete.mockClear();
    await clearAuthSession();
    useSyncStore.getState().resetSyncState();
    await saveAuthTokens({
      accessToken: "sync-access-token",
      refreshToken: "sync-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("loads sync status, runs incremental sync + checkpoint, and exports backup JSON", async () => {
    const statusPayload = {
      currentDevice: {
        userId: "u1",
        deviceId: "android-test",
        lastSyncedAt: "2026-12-16T05:00:00.000Z",
      },
      devices: [
        {
          userId: "u1",
          deviceId: "android-test",
          lastSyncedAt: "2026-12-16T05:00:00.000Z",
        },
      ],
      counts: {
        accounts: 2,
        transactions: 10,
        budgets: 2,
        goals: 1,
        bills: 3,
        splits: 1,
        investments: 1,
        assets: 1,
        liabilities: 1,
      },
      serverTime: "2026-12-16T06:00:00.000Z",
    };

    const pullPayload = {
      syncState: statusPayload.currentDevice,
      since: null,
      syncedAt: "2026-12-16T06:00:00.000Z",
      data: {
        accounts: [],
        categories: [],
        transactions: [],
        budgets: [],
        goals: [],
        bills: [],
        splits: [],
        investments: [],
        assets: [],
        liabilities: [],
      },
    };

    const exportPayload = {
      exportedAt: "2026-12-16T06:01:00.000Z",
      version: 1,
      snapshot: pullPayload.data,
    };

    const fetchMock = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/sync/status")) {
        return mockJsonResponse(200, { success: true, data: statusPayload });
      }
      if (url.includes("/sync/pull")) {
        return mockJsonResponse(200, { success: true, data: pullPayload });
      }
      if (url.includes("/sync/checkpoint")) {
        statusPayload.currentDevice.lastSyncedAt = pullPayload.syncedAt;
        return mockJsonResponse(200, {
          success: true,
          data: { syncState: { ...statusPayload.currentDevice, lastSyncedAt: pullPayload.syncedAt } },
        });
      }
      if (url.includes("/sync/export")) {
        return mockJsonResponse(200, { success: true, data: exportPayload });
      }
      return mockJsonResponse(200, { success: true, data: {} });
    });

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const statusRes = await useSyncStore.getState().fetchSyncStatus();
    expect(statusRes?.counts.transactions).toBe(10);

    await useSyncStore.getState().syncNow();
    expect(useSyncStore.getState().status).toBe("synced");
    expect(useSyncStore.getState().lastSyncedAt).toBe("2026-12-16T06:00:00.000Z");

    const exported = await useSyncStore.getState().exportBackup();
    expect(exported.filename).toMatch(/^Finora_Backup_.*\.json$/);
    expect(mockFileWrite).toHaveBeenCalledTimes(1);
    expect(mockFileDelete).toHaveBeenCalledTimes(1);
  });

  it("does not advance checkpoint when pull fails and validates backup payload", async () => {
    globalThis.fetch = jest.fn().mockResolvedValueOnce(
      mockJsonResponse(500, { success: false, message: "Sync server error" }),
    ) as unknown as typeof fetch;

    await expect(useSyncStore.getState().syncNow()).rejects.toThrow(
      "Sync server error",
    );
    expect(useSyncStore.getState().status).toBe("error");
    expect(useSyncStore.getState().lastSyncedAt).toBeNull();

    expect(() => validateBackupExport(null)).toThrow("Invalid backup response");
  });
});
