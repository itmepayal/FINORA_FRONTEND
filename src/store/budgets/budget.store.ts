import { create } from "zustand";
import {
  createBudgetApi,
  deleteBudgetApi,
  getBudgetAlertsApi,
  getBudgetByIdApi,
  getBudgetProgressApi,
  getBudgetsApi,
  getBudgetSummaryApi,
  getBudgetTransactionsApi,
  updateBudgetApi,
} from "../../services/budgets/budgets.api";
import type {
  BackendBudget,
  BudgetDetailResponse,
  BudgetPaginationMeta,
  BudgetProgressResponse,
  BudgetRecentTransaction,
  BudgetStatusCounts,
  BudgetSummaryParams,
  BudgetSummaryResponse,
  BudgetTransactionsParams,
  CreateBudgetPayload,
  ListBudgetsParams,
  UpdateBudgetPayload,
} from "../../services/budgets/budgets.types";
import { onTransactionMutated } from "../../services/transaction/transactionEvents";

interface BudgetStoreState {
  budgets: BackendBudget[];
  pagination: BudgetPaginationMeta | null;
  summary: BudgetSummaryResponse | null;
  alerts: BackendBudget[];
  alertCounts: BudgetStatusCounts;
  selectedBudget: BackendBudget | null;
  budgetDetails: BudgetDetailResponse | null;
  budgetProgress: BudgetProgressResponse | null;
  budgetTransactions: BudgetRecentTransaction[];
  budgetTransactionsPagination: BudgetPaginationMeta | null;
  activeParams: ListBudgetsParams;

  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  isLoadingMoreTransactions: boolean;
  isLoadingDetails: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;
  detailsError: string | null;

  selectBudget: (budget: BackendBudget | null) => void;
  clearError: () => void;
  fetchBudgets: (
    params?: ListBudgetsParams & { refresh?: boolean },
  ) => Promise<BackendBudget[]>;
  fetchMoreBudgets: () => Promise<void>;
  fetchBudgetSummary: (
    params?: BudgetSummaryParams,
  ) => Promise<BudgetSummaryResponse | null>;
  fetchBudgetAlerts: () => Promise<BackendBudget[]>;
  fetchBudgetById: (id: string) => Promise<BudgetDetailResponse | null>;
  fetchBudgetProgress: (id: string) => Promise<BudgetProgressResponse | null>;
  fetchBudgetTransactions: (
    id: string,
    params?: BudgetTransactionsParams,
  ) => Promise<BudgetRecentTransaction[]>;
  createBudget: (payload: CreateBudgetPayload) => Promise<BackendBudget>;
  updateBudget: (
    id: string,
    payload: UpdateBudgetPayload,
  ) => Promise<BackendBudget>;
  deleteBudget: (id: string) => Promise<void>;
  resetStore: () => void;
}

const DEFAULT_COUNTS: BudgetStatusCounts = { ok: 0, warning: 0, exceeded: 0 };

export const useBudgetStore = create<BudgetStoreState>((set, get) => ({
  budgets: [],
  pagination: null,
  summary: null,
  alerts: [],
  alertCounts: DEFAULT_COUNTS,
  selectedBudget: null,
  budgetDetails: null,
  budgetProgress: null,
  budgetTransactions: [],
  budgetTransactionsPagination: null,
  activeParams: { page: 1, limit: 20 },

  isLoading: false,
  isRefreshing: false,
  isLoadingMore: false,
  isLoadingMoreTransactions: false,
  isLoadingDetails: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  detailsError: null,

  selectBudget: (selectedBudget) => set({ selectedBudget }),
  clearError: () => set({ error: null, detailsError: null }),

  fetchBudgets: async (params = {}) => {
    const { refresh, ...query } = params;
    const merged: ListBudgetsParams = {
      ...get().activeParams,
      ...query,
      page: query.page ?? 1,
    };
    set({
      activeParams: merged,
      isLoading: !refresh && get().budgets.length === 0,
      isRefreshing: Boolean(refresh),
      error: null,
    });
    try {
      const res = await getBudgetsApi(merged);
      set({ budgets: res.items, pagination: res.pagination });
      return res.items;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not load budgets.",
      });
      return get().budgets;
    } finally {
      set({ isLoading: false, isRefreshing: false });
    }
  },

  fetchMoreBudgets: async () => {
    const { pagination, isLoadingMore, activeParams } = get();
    if (isLoadingMore || !pagination?.hasNextPage) return;
    set({ isLoadingMore: true });
    try {
      const nextPage = pagination.page + 1;
      const res = await getBudgetsApi({ ...activeParams, page: nextPage });
      set((state) => ({
        budgets: [...state.budgets, ...res.items],
        pagination: res.pagination,
      }));
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Could not load more budgets.",
      });
    } finally {
      set({ isLoadingMore: false });
    }
  },

  fetchBudgetSummary: async (params = {}) => {
    try {
      const summary = await getBudgetSummaryApi(params);
      set({
        summary,
        alerts: summary.alerts,
        alertCounts: summary.statusCounts,
      });
      return summary;
    } catch {
      return get().summary;
    }
  },

  fetchBudgetAlerts: async () => {
    try {
      const res = await getBudgetAlertsApi();
      set({ alerts: res.alerts, alertCounts: res.counts });
      return res.alerts;
    } catch {
      return get().alerts;
    }
  },

  fetchBudgetById: async (id) => {
    set({ isLoadingDetails: true, detailsError: null });
    try {
      const details = await getBudgetByIdApi(id);
      set({ budgetDetails: details, selectedBudget: details.budget });
      return details;
    } catch (err) {
      set({
        detailsError:
          err instanceof Error ? err.message : "Could not load budget details.",
      });
      return null;
    } finally {
      set({ isLoadingDetails: false });
    }
  },

  createBudget: async (payload) => {
    set({ isCreating: true, error: null });
    try {
      const created = await createBudgetApi(payload);
      await Promise.all([
        get().fetchBudgets({ page: 1 }),
        get().fetchBudgetSummary({ period: get().activeParams.period }),
        get().fetchBudgetAlerts(),
      ]);
      return created;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not create budget.";
      set({ error: message });
      throw err;
    } finally {
      set({ isCreating: false });
    }
  },

  updateBudget: async (id, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await updateBudgetApi(id, payload);
      const refreshTasks: Array<Promise<unknown>> = [
        get().fetchBudgets({ page: 1 }),
        get().fetchBudgetSummary({ period: get().activeParams.period }),
        get().fetchBudgetAlerts(),
      ];
      if (get().budgetDetails?.budget._id === id) {
        refreshTasks.push(get().fetchBudgetById(id));
      }
      await Promise.all(refreshTasks);
      return updated;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not update budget.";
      set({ error: message });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  deleteBudget: async (id) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteBudgetApi(id);
      set((state) => ({
        budgets: state.budgets.filter((b) => b._id !== id),
        budgetDetails:
          state.budgetDetails?.budget._id === id ? null : state.budgetDetails,
      }));
      await Promise.all([
        get().fetchBudgets({ page: 1 }),
        get().fetchBudgetSummary({ period: get().activeParams.period }),
        get().fetchBudgetAlerts(),
      ]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not delete budget.";
      set({ error: message });
      throw err;
    } finally {
      set({ isDeleting: false });
    }
  },

  fetchBudgetProgress: async (id) => {
    try {
      const progress = await getBudgetProgressApi(id);
      set({ budgetProgress: progress });
      return progress;
    } catch {
      return null;
    }
  },

  fetchBudgetTransactions: async (id, params = {}) => {
    const page = params.page ?? 1;
    set({ isLoadingMoreTransactions: page > 1 });
    try {
      const res = await getBudgetTransactionsApi(id, { limit: 20, ...params, page });
      const incoming = res.items ?? [];
      set((state) => ({
        budgetTransactions:
          page > 1
            ? [
                ...state.budgetTransactions,
                ...incoming.filter(
                  (next) =>
                    !state.budgetTransactions.some((prev) => prev._id === next._id),
                ),
              ]
            : incoming,
        budgetTransactionsPagination: res.pagination,
        isLoadingMoreTransactions: false,
      }));
      return incoming;
    } catch {
      set({ isLoadingMoreTransactions: false });
      return [];
    }
  },

  resetStore: () =>
    set({
      budgets: [],
      pagination: null,
      summary: null,
      alerts: [],
      alertCounts: DEFAULT_COUNTS,
      selectedBudget: null,
      budgetDetails: null,
      budgetProgress: null,
      budgetTransactions: [],
      budgetTransactionsPagination: null,
      isLoading: false,
      isRefreshing: false,
      isLoadingMore: false,
      isLoadingMoreTransactions: false,
      isLoadingDetails: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      error: null,
      detailsError: null,
    }),
}));

onTransactionMutated(async () => {
  const state = useBudgetStore.getState();
  if (
    state.budgets.length > 0 ||
    state.summary !== null ||
    state.alerts.length > 0
  ) {
    await Promise.all([
      state.fetchBudgets({ ...state.activeParams, page: 1, refresh: true }),
      state.fetchBudgetSummary({ period: state.activeParams.period }),
      state.fetchBudgetAlerts(),
    ]);
  }
});
