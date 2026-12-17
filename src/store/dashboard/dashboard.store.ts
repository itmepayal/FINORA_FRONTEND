import { create } from "zustand";
import {
  getDashboardCashflowApi,
  getDashboardOverviewApi,
} from "../../services/dashboard/dashboard.api";
import type {
  CashflowRange,
  DashboardCashflowResponse,
  DashboardOverviewParams,
  DashboardOverviewResponse,
} from "../../services/dashboard/dashboard.types";
import { onTransactionMutated } from "../../services/transaction/transactionEvents";

interface DashboardStoreState {
  overview: DashboardOverviewResponse | null;
  cashflow: DashboardCashflowResponse | null;
  cashflowRange: CashflowRange;
  isLoadingOverview: boolean;
  isRefreshing: boolean;
  isLoadingCashflow: boolean;
  overviewError: string | null;
  cashflowError: string | null;

  fetchOverview: (
    params?: DashboardOverviewParams & { refresh?: boolean },
  ) => Promise<DashboardOverviewResponse | null>;
  fetchCashflow: (
    range: CashflowRange,
    force?: boolean,
  ) => Promise<DashboardCashflowResponse | null>;
  refreshDashboard: (params?: DashboardOverviewParams) => Promise<void>;
  resetStore: () => void;
}

let overviewReqId = 0;
let cashflowReqId = 0;

export const useDashboardStore = create<DashboardStoreState>((set, get) => ({
  overview: null,
  cashflow: null,
  cashflowRange: "1M",
  isLoadingOverview: false,
  isRefreshing: false,
  isLoadingCashflow: false,
  overviewError: null,
  cashflowError: null,

  fetchOverview: async (params = {}) => {
    const { refresh, ...query } = params;
    const reqId = ++overviewReqId;
    set({
      isLoadingOverview: !refresh && !get().overview,
      isRefreshing: Boolean(refresh),
      overviewError: null,
    });
    try {
      const overview = await getDashboardOverviewApi(query);
      if (reqId !== overviewReqId) return get().overview;
      set({ overview });
      return overview;
    } catch (err) {
      if (reqId !== overviewReqId) return get().overview;
      set({
        overviewError:
          err instanceof Error
            ? err.message
            : "Could not load dashboard overview.",
      });
      return get().overview;
    } finally {
      if (reqId === overviewReqId) {
        set({ isLoadingOverview: false, isRefreshing: false });
      }
    }
  },

  fetchCashflow: async (range, force = false) => {
    if (
      !force &&
      get().cashflow?.range === range &&
      !get().cashflowError
    ) {
      return get().cashflow;
    }
    const reqId = ++cashflowReqId;
    set({
      cashflowRange: range,
      isLoadingCashflow: true,
      cashflowError: null,
    });
    try {
      const cashflow = await getDashboardCashflowApi({ range });
      if (reqId !== cashflowReqId) return get().cashflow;
      set({ cashflow });
      return cashflow;
    } catch (err) {
      if (reqId !== cashflowReqId) return get().cashflow;
      set({
        cashflowError:
          err instanceof Error ? err.message : "Could not load cashflow.",
      });
      return get().cashflow;
    } finally {
      if (reqId === cashflowReqId) {
        set({ isLoadingCashflow: false });
      }
    }
  },

  refreshDashboard: async (params = {}) => {
    const range = get().cashflowRange;
    await Promise.all([
      get().fetchOverview({ ...params, refresh: true }),
      get().fetchCashflow(range, true),
    ]);
  },

  resetStore: () => {
    overviewReqId += 1;
    cashflowReqId += 1;
    set({
      overview: null,
      cashflow: null,
      cashflowRange: "1M",
      isLoadingOverview: false,
      isRefreshing: false,
      isLoadingCashflow: false,
      overviewError: null,
      cashflowError: null,
    });
  },
}));

onTransactionMutated(async () => {
  const state = useDashboardStore.getState();
  if (state.overview || state.cashflow) {
    await state.refreshDashboard();
  }
});
