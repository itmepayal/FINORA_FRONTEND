import { create } from "zustand";
import {
  createInvestment,
  createWealthAsset,
  createWealthLiability,
  deleteInvestment,
  deleteWealthAsset,
  deleteWealthLiability,
  disposeWealthAsset,
  getInvestments,
  getWealthAssets,
  getWealthLiabilities,
  getWealthSummary,
  repayWealthLiability,
  sellInvestment,
  updateInvestment,
  updateWealthAsset,
  updateWealthLiability,
} from "../../services/wealth/wealth.api";
import { useAccountsStore } from "../accounts/accounts.store";
import { useDashboardStore } from "../dashboard/dashboard.store";
import { useTransactionStore } from "../transaction/transaction.store";
import type {
  CreateLiabilityPayload,
  DisposeAssetPayload,
  RepayLiabilityPayload,
  SellInvestmentPayload,
  UpdateLiabilityPayload,
  WealthItemPayload,
  WealthLiability,
  WealthRecord,
  WealthSummaryResponse,
} from "../../services/wealth/wealth.types";

interface WealthStoreState {
  summary: WealthSummaryResponse | null;
  investments: WealthRecord[];
  assets: WealthRecord[];
  liabilities: WealthLiability[];
  isLoading: boolean;
  isRefreshing: boolean;
  isMutating: boolean;
  error: string | null;

  fetchSummary: (refresh?: boolean) => Promise<void>;
  fetchInvestments: () => Promise<void>;
  fetchAssets: () => Promise<void>;
  fetchLiabilities: () => Promise<void>;

  addInvestment: (payload: WealthItemPayload) => Promise<WealthRecord>;
  editInvestment: (
    id: string,
    payload: Partial<WealthItemPayload>,
  ) => Promise<WealthRecord>;
  removeInvestment: (id: string) => Promise<void>;
  sellInvestment: (
    id: string,
    payload: SellInvestmentPayload,
  ) => Promise<WealthRecord>;

  addAsset: (payload: WealthItemPayload) => Promise<WealthRecord>;
  editAsset: (
    id: string,
    payload: Partial<WealthItemPayload>,
  ) => Promise<WealthRecord>;
  removeAsset: (id: string) => Promise<void>;
  disposeAsset: (
    id: string,
    payload?: DisposeAssetPayload,
  ) => Promise<WealthRecord>;

  addLiability: (payload: CreateLiabilityPayload) => Promise<WealthLiability>;
  editLiability: (
    id: string,
    payload: UpdateLiabilityPayload,
  ) => Promise<WealthLiability>;
  removeLiability: (id: string) => Promise<void>;
  repayLiability: (
    id: string,
    payload: RepayLiabilityPayload,
  ) => Promise<WealthLiability>;

  reset: () => void;
}

let inFlightSummary: Promise<void> | null = null;

async function syncLedgerConsumers() {
  await Promise.all([
    useAccountsStore.getState().fetchAccounts().catch(() => undefined),
    useAccountsStore.getState().fetchAccountsSummary().catch(() => undefined),
    useTransactionStore.getState().fetchTransactions({ reset: true }).catch(() => undefined),
    useTransactionStore.getState().fetchTransactionSummary().catch(() => undefined),
    useDashboardStore.getState().fetchOverview().catch(() => undefined),
  ]);
}

export const useWealthStore = create<WealthStoreState>((set, get) => ({
  summary: null,
  investments: [],
  assets: [],
  liabilities: [],
  isLoading: false,
  isRefreshing: false,
  isMutating: false,
  error: null,

  fetchSummary: async (refresh = false) => {
    if (inFlightSummary && !refresh) return inFlightSummary;

    set({
      isLoading: !refresh && get().summary === null,
      isRefreshing: refresh,
      error: null,
    });

    const task = (async () => {
      try {
        const summary = await getWealthSummary();
        set({
          summary,
          investments: summary.investments ?? [],
          assets: summary.assets ?? [],
          liabilities: summary.liabilities ?? [],
          isLoading: false,
          isRefreshing: false,
        });
      } catch (err) {
        set({
          isLoading: false,
          isRefreshing: false,
          error:
            err instanceof Error ? err.message : "Failed to load wealth summary",
        });
      } finally {
        inFlightSummary = null;
      }
    })();

    inFlightSummary = task;
    return task;
  },

  fetchInvestments: async () => {
    const res = await getInvestments();
    set({ investments: res.investments ?? [] });
  },

  fetchAssets: async () => {
    const res = await getWealthAssets();
    set({ assets: res.assets ?? [] });
  },

  fetchLiabilities: async () => {
    const res = await getWealthLiabilities();
    set({ liabilities: res.liabilities ?? [] });
  },

  addInvestment: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await createInvestment(payload);
      await Promise.all([
        get().fetchSummary(true),
        ...(payload.accountId ? [syncLedgerConsumers()] : []),
      ]);
      return res.investment;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to add investment",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  editInvestment: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await updateInvestment(id, payload);
      await get().fetchSummary(true);
      return res.investment;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to update investment",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  removeInvestment: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteInvestment(id);
      await get().fetchSummary(true);
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to remove investment",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  addAsset: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await createWealthAsset(payload);
      await Promise.all([
        get().fetchSummary(true),
        ...(payload.accountId ? [syncLedgerConsumers()] : []),
      ]);
      return res.asset;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to add asset",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  editAsset: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await updateWealthAsset(id, payload);
      await get().fetchSummary(true);
      return res.asset;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to update asset",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  removeAsset: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteWealthAsset(id);
      await get().fetchSummary(true);
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to remove asset",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  addLiability: async (payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await createWealthLiability(payload);
      await Promise.all([
        get().fetchSummary(true),
        ...(payload.disburseToAccountId ? [syncLedgerConsumers()] : []),
      ]);
      return res.liability;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to add liability",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  editLiability: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await updateWealthLiability(id, payload);
      await get().fetchSummary(true);
      return res.liability;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to update liability",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  removeLiability: async (id) => {
    set({ isMutating: true, error: null });
    try {
      await deleteWealthLiability(id);
      await get().fetchSummary(true);
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to remove liability",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  sellInvestment: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await sellInvestment(id, payload);
      await Promise.all([
        get().fetchSummary(true),
        syncLedgerConsumers(),
      ]);
      return res.investment;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to sell investment",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  disposeAsset: async (id, payload = {}) => {
    set({ isMutating: true, error: null });
    try {
      const res = await disposeWealthAsset(id, payload);
      await Promise.all([
        get().fetchSummary(true),
        syncLedgerConsumers(),
      ]);
      return res.asset;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to dispose asset",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  repayLiability: async (id, payload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await repayWealthLiability(id, payload);
      await Promise.all([
        get().fetchSummary(true),
        syncLedgerConsumers(),
      ]);
      return res.liability;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to record repayment",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  reset: () => {
    inFlightSummary = null;
    set({
      summary: null,
      investments: [],
      assets: [],
      liabilities: [],
      isLoading: false,
      isRefreshing: false,
      isMutating: false,
      error: null,
    });
  },
}));
