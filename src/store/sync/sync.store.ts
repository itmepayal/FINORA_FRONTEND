import { create } from "zustand";
import {
  exportBackup as exportBackupApi,
  getSyncDeviceId,
  getSyncStatus as getSyncStatusApi,
  pullSyncData as pullSyncDataApi,
  saveSyncCheckpoint as saveSyncCheckpointApi,
} from "../../services/sync/sync.api";
import { saveAndShareBackupJson } from "../../services/sync/sync.service";
import type {
  CloudSyncCounts,
  CloudSyncDevice,
  SyncPullResponse,
  SyncStatusResponse,
} from "../../services/sync/sync.types";
import { useAccountsStore } from "../accounts/accounts.store";
import { useBillsStore } from "../bills/bills.store";
import { useBudgetStore } from "../budgets/budget.store";
import { useDashboardStore } from "../dashboard/dashboard.store";
import { useGoalsStore } from "../goals/goals.store";
import { useSplitsStore } from "../splits/splits.store";
import { useTransactionStore } from "../transaction/transaction.store";
import { useWealthStore } from "../wealth/wealth.store";

export type SyncLifecycleStatus = "idle" | "syncing" | "synced" | "error";

interface SyncStoreState {
  status: SyncLifecycleStatus;
  deviceId: string | null;
  lastSyncedAt: string | null;
  devices: CloudSyncDevice[];
  counts: CloudSyncCounts | null;
  lastPull: SyncPullResponse | null;
  isLoadingStatus: boolean;
  isSyncing: boolean;
  isExporting: boolean;
  error: string | null;
  exportError: string | null;

  fetchSyncStatus: () => Promise<SyncStatusResponse | null>;
  pullSyncData: (options?: { full?: boolean }) => Promise<SyncPullResponse>;
  saveSyncCheckpoint: (syncedAt?: string) => Promise<void>;
  syncNow: (options?: { full?: boolean }) => Promise<SyncPullResponse>;
  exportBackup: () => Promise<{ filename: string }>;
  resetSyncState: () => void;
}

let inFlightSync: Promise<SyncPullResponse> | null = null;

async function refreshApplicationStores(): Promise<void> {
  await Promise.all([
    useDashboardStore.getState().fetchOverview().catch(() => undefined),
    useAccountsStore.getState().fetchAccounts().catch(() => undefined),
    useTransactionStore.getState().fetchTransactions({ reset: true }).catch(() => undefined),
    useBudgetStore.getState().fetchBudgets().catch(() => undefined),
    useGoalsStore.getState().fetchGoals().catch(() => undefined),
    useBillsStore.getState().fetchAllBillsData({ refresh: true }).catch(() => undefined),
    useWealthStore.getState().fetchSummary(true).catch(() => undefined),
    useSplitsStore.getState().fetchSplits({ refresh: true }).catch(() => undefined),
  ]);
}

export const useSyncStore = create<SyncStoreState>((set, get) => ({
  status: "idle",
  deviceId: null,
  lastSyncedAt: null,
  devices: [],
  counts: null,
  lastPull: null,
  isLoadingStatus: false,
  isSyncing: false,
  isExporting: false,
  error: null,
  exportError: null,

  fetchSyncStatus: async () => {
    set({ isLoadingStatus: true, error: null });
    try {
      const deviceId = get().deviceId ?? (await getSyncDeviceId());
      const res = await getSyncStatusApi(deviceId);
      set({
        deviceId,
        devices: res.devices ?? [],
        counts: res.counts ?? null,
        lastSyncedAt: res.currentDevice?.lastSyncedAt ?? get().lastSyncedAt,
        status: res.currentDevice?.lastSyncedAt ? "synced" : get().status,
        isLoadingStatus: false,
      });
      return res;
    } catch (err) {
      set({
        isLoadingStatus: false,
        error:
          err instanceof Error ? err.message : "Failed to load sync status",
      });
      return null;
    }
  },

  pullSyncData: async (options = {}) => {
    const deviceId = get().deviceId ?? (await getSyncDeviceId());
    const since =
      !options.full && get().lastSyncedAt
        ? (get().lastSyncedAt ?? undefined)
        : undefined;

    const pullRes = await pullSyncDataApi({
      deviceId,
      since,
      limit: 200,
    });

    if (!pullRes || !pullRes.data || typeof pullRes.syncedAt !== "string") {
      throw new Error("Invalid sync response received from server.");
    }

    set({ deviceId, lastPull: pullRes });
    return pullRes;
  },

  saveSyncCheckpoint: async (syncedAt?: string) => {
    const deviceId = get().deviceId ?? (await getSyncDeviceId());
    const res = await saveSyncCheckpointApi({ deviceId, syncedAt });
    set({
      deviceId,
      lastSyncedAt: res.syncState.lastSyncedAt ?? syncedAt ?? new Date().toISOString(),
      status: "synced",
    });
  },

  syncNow: async (options = {}) => {
    if (inFlightSync) return inFlightSync;

    set({ status: "syncing", isSyncing: true, error: null });

    const task = (async () => {
      try {
        // 1. Ensure device ID & status are initialized
        if (!get().deviceId) {
          const id = await getSyncDeviceId();
          set({ deviceId: id });
        }

        // 2. Pull incremental (or full) data snapshot
        const pullRes = await get().pullSyncData(options);

        // 3. Refresh local Zustand stores before advancing checkpoint
        await refreshApplicationStores();

        // 4. Advance checkpoint only after local processing succeeds
        await get().saveSyncCheckpoint(pullRes.syncedAt);

        // 5. Refresh sync status
        await get().fetchSyncStatus();

        set({ status: "synced", isSyncing: false });
        return pullRes;
      } catch (err) {
        set({
          status: "error",
          isSyncing: false,
          error:
            err instanceof Error
              ? err.message
              : "Cloud synchronization failed",
        });
        throw err;
      } finally {
        inFlightSync = null;
      }
    })();

    inFlightSync = task;
    return task;
  },

  exportBackup: async () => {
    if (get().isExporting) {
      throw new Error("Backup export already in progress.");
    }
    set({ isExporting: true, exportError: null });
    try {
      const backup = await exportBackupApi();
      const result = await saveAndShareBackupJson(backup);
      set({ isExporting: false });
      return result;
    } catch (err) {
      set({
        isExporting: false,
        exportError:
          err instanceof Error ? err.message : "Backup export failed",
      });
      throw err;
    }
  },

  resetSyncState: () => {
    inFlightSync = null;
    set({
      status: "idle",
      deviceId: null,
      lastSyncedAt: null,
      devices: [],
      counts: null,
      lastPull: null,
      isLoadingStatus: false,
      isSyncing: false,
      isExporting: false,
      error: null,
      exportError: null,
    });
  },
}));
