import { create } from "zustand";
import { useLanguageStore } from "../../i18n";
import {
  getAuditLogs as getAuditLogsApi,
  getPreferences as getPreferencesApi,
  updatePreferences as updatePreferencesApi,
} from "../../services/settings/settings.api";
import type {
  AuditLogEntry,
  AuditLogsPagination,
  AuditResourceType,
  BackendUserPreferences,
  UpdatePreferencesPayload,
} from "../../services/settings/settings.types";
import { useTransactions } from "../transactions";

interface SettingsStoreState {
  preferences: BackendUserPreferences | null;
  loadingPreferences: boolean;
  updatingPreferences: boolean;

  auditLogs: AuditLogEntry[];
  auditPagination: AuditLogsPagination | null;
  auditFilterType: AuditResourceType | undefined;
  loadingAuditLogs: boolean;
  refreshingAuditLogs: boolean;

  error: string | null;

  fetchPreferences: () => Promise<BackendUserPreferences | null>;
  updatePreferences: (
    payload: UpdatePreferencesPayload,
  ) => Promise<BackendUserPreferences>;
  fetchAuditLogs: (options?: {
    page?: number;
    limit?: number;
    resourceType?: AuditResourceType;
    refresh?: boolean;
  }) => Promise<void>;
  loadMoreAuditLogs: () => Promise<void>;
  refreshAuditLogs: () => Promise<void>;
  resetSettingsState: () => void;
}

function syncPreferencesToLocalStores(prefs: BackendUserPreferences): void {
  const txStore = useTransactions.getState();
  txStore.setPreference("notifications", Boolean(prefs.notifications));
  txStore.setPreference("upiTracking", Boolean(prefs.upiTracking));
  txStore.setPreference("appLock", Boolean(prefs.appLock));
  txStore.setPreference("hideBalance", Boolean(prefs.hideBalance));
  txStore.setPreference("cloudBackup", Boolean(prefs.cloudBackup));

  if (prefs.language === "en" || prefs.language === "hi") {
    const langStore = useLanguageStore.getState();
    if (langStore.language !== prefs.language) {
      void langStore.setLanguage(prefs.language).catch(() => {});
    }
  }
}

let inFlightPrefs: Promise<BackendUserPreferences | null> | null = null;

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  preferences: null,
  loadingPreferences: false,
  updatingPreferences: false,

  auditLogs: [],
  auditPagination: null,
  auditFilterType: undefined,
  loadingAuditLogs: false,
  refreshingAuditLogs: false,

  error: null,

  fetchPreferences: async () => {
    if (inFlightPrefs) return inFlightPrefs;

    set({ loadingPreferences: true, error: null });
    const task = (async () => {
      try {
        const res = await getPreferencesApi();
        const prefs = res.preferences;
        set({ preferences: prefs, loadingPreferences: false });
        if (prefs) syncPreferencesToLocalStores(prefs);
        return prefs;
      } catch (err) {
        set({
          loadingPreferences: false,
          error:
            err instanceof Error ? err.message : "Failed to load preferences",
        });
        return null;
      } finally {
        inFlightPrefs = null;
      }
    })();

    inFlightPrefs = task;
    return task;
  },

  updatePreferences: async (payload: UpdatePreferencesPayload) => {
    const prev = get().preferences;
    set({ updatingPreferences: true, error: null });

    if (prev) {
      const optimistic: BackendUserPreferences = { ...prev, ...payload };
      set({ preferences: optimistic });
      syncPreferencesToLocalStores(optimistic);
    }

    try {
      const res = await updatePreferencesApi(payload);
      const saved = res.preferences;
      set({ preferences: saved, updatingPreferences: false });
      if (saved) syncPreferencesToLocalStores(saved);
      return saved;
    } catch (err) {
      // Rollback optimistic update on failure
      if (prev) {
        set({ preferences: prev });
        syncPreferencesToLocalStores(prev);
      }
      set({
        updatingPreferences: false,
        error:
          err instanceof Error ? err.message : "Failed to update preferences",
      });
      throw err;
    }
  },

  fetchAuditLogs: async (options = {}) => {
    const {
      page = 1,
      limit = 20,
      resourceType = get().auditFilterType,
      refresh = false,
    } = options;

    set({
      auditFilterType: resourceType,
      loadingAuditLogs: !refresh && page === 1 && get().auditLogs.length === 0,
      refreshingAuditLogs: refresh,
      error: null,
    });

    try {
      const res = await getAuditLogsApi({ page, limit, resourceType });
      const incoming = res.items ?? [];
      set((state) => ({
        auditLogs:
          page > 1
            ? [
                ...state.auditLogs,
                ...incoming.filter(
                  (next) => !state.auditLogs.some((p) => p._id === next._id),
                ),
              ]
            : incoming,
        auditPagination: res.pagination ?? null,
        loadingAuditLogs: false,
        refreshingAuditLogs: false,
      }));
    } catch (err) {
      set({
        loadingAuditLogs: false,
        refreshingAuditLogs: false,
        error:
          err instanceof Error ? err.message : "Failed to load audit logs",
      });
    }
  },

  loadMoreAuditLogs: async () => {
    const pag = get().auditPagination;
    if (!pag?.hasNextPage || get().loadingAuditLogs) return;
    await get().fetchAuditLogs({
      page: (pag.page || 1) + 1,
      resourceType: get().auditFilterType,
    });
  },

  refreshAuditLogs: async () => {
    await get().fetchAuditLogs({
      page: 1,
      resourceType: get().auditFilterType,
      refresh: true,
    });
  },

  resetSettingsState: () => {
    inFlightPrefs = null;
    set({
      preferences: null,
      loadingPreferences: false,
      updatingPreferences: false,
      auditLogs: [],
      auditPagination: null,
      auditFilterType: undefined,
      loadingAuditLogs: false,
      refreshingAuditLogs: false,
      error: null,
    });
  },
}));
