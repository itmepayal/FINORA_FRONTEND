import { create } from "zustand";
import {
  createBillApi,
  deleteBillApi,
  getBillByIdApi,
  getBillHistoryApi,
  getBillsApi,
  getOverdueBillsApi,
  getUpcomingBillsApi,
  payBillApi,
  updateBillApi,
} from "../../services/bills/bills.api";
import type {
  BackendBill,
  BillPaginationMeta,
  BillsSummary,
  CreateBillPayload,
  ListBillsParams,
  PayBillPayload,
  PayBillResponse,
  UpdateBillPayload,
} from "../../services/bills/bills.types";
import { useAccountsStore } from "../accounts/accounts.store";
import { useDashboardStore } from "../dashboard/dashboard.store";
import { useTransactionStore } from "../transaction/transaction.store";

interface BillsStoreState {
  bills: BackendBill[];
  upcomingBills: BackendBill[];
  overdueBills: BackendBill[];
  paidHistory: BackendBill[];
  summary: BillsSummary | null;
  billsPagination: BillPaginationMeta | null;
  historyPagination: BillPaginationMeta | null;
  activeParams: ListBillsParams;

  selectedBillId: string | null;
  selectedBill: BackendBill | null;

  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMoreHistory: boolean;
  isLoadingDetails: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isPaying: boolean;
  error: string | null;
  detailsError: string | null;

  clearSelectedBill: () => void;
  clearError: () => void;
  fetchAllBillsData: (params?: ListBillsParams & { refresh?: boolean }) => Promise<void>;
  fetchMoreHistory: () => Promise<void>;
  fetchBillById: (id: string) => Promise<BackendBill | null>;
  createBill: (payload: CreateBillPayload) => Promise<BackendBill>;
  updateBill: (id: string, payload: UpdateBillPayload) => Promise<BackendBill>;
  deleteBill: (id: string) => Promise<void>;
  payBill: (id: string, payload?: PayBillPayload) => Promise<PayBillResponse>;
  resetStore: () => void;
}

export const useBillsStore = create<BillsStoreState>((set, get) => ({
  bills: [],
  upcomingBills: [],
  overdueBills: [],
  paidHistory: [],
  summary: null,
  billsPagination: null,
  historyPagination: null,
  activeParams: { page: 1, limit: 50 },

  selectedBillId: null,
  selectedBill: null,

  isLoading: false,
  isRefreshing: false,
  isLoadingMoreHistory: false,
  isLoadingDetails: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isPaying: false,
  error: null,
  detailsError: null,

  clearSelectedBill: () =>
    set({ selectedBillId: null, selectedBill: null, detailsError: null }),
  clearError: () => set({ error: null, detailsError: null }),

  fetchAllBillsData: async (params = {}) => {
    const { refresh, ...query } = params;
    const merged: ListBillsParams = {
      ...get().activeParams,
      ...query,
      page: query.page ?? 1,
    };
    set({
      activeParams: merged,
      isLoading: !refresh && get().bills.length === 0,
      isRefreshing: Boolean(refresh),
      error: null,
    });
    try {
      const [listRes, upcomingRes, overdueRes, historyRes] = await Promise.all([
        getBillsApi(merged),
        getUpcomingBillsApi(30),
        getOverdueBillsApi(),
        getBillHistoryApi({ page: 1, limit: 20 }),
      ]);
      set({
        bills: listRes.items,
        summary: listRes.summary,
        billsPagination: listRes.pagination,
        upcomingBills: upcomingRes.items,
        overdueBills: overdueRes.items,
        paidHistory: historyRes.items,
        historyPagination: historyRes.pagination,
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not load bills.",
      });
    } finally {
      set({ isLoading: false, isRefreshing: false });
    }
  },

  fetchMoreHistory: async () => {
    const { historyPagination, isLoadingMoreHistory } = get();
    if (isLoadingMoreHistory || !historyPagination?.hasNextPage) return;
    set({ isLoadingMoreHistory: true });
    try {
      const nextPage = historyPagination.page + 1;
      const res = await getBillHistoryApi({ page: nextPage, limit: 20 });
      set((state) => {
        const seen = new Set(state.paidHistory.map((b) => b._id));
        const uniqueNext = res.items.filter((b) => !seen.has(b._id));
        return {
          paidHistory: [...state.paidHistory, ...uniqueNext],
          historyPagination: res.pagination,
        };
      });
    } finally {
      set({ isLoadingMoreHistory: false });
    }
  },

  fetchBillById: async (id) => {
    set({
      selectedBillId: id,
      isLoadingDetails: true,
      detailsError: null,
    });
    try {
      const bill = await getBillByIdApi(id);
      if (get().selectedBillId !== id) return null;
      set({ selectedBill: bill });
      return bill;
    } catch (err) {
      if (get().selectedBillId !== id) return null;
      set({
        detailsError:
          err instanceof Error ? err.message : "Could not load bill details.",
      });
      return null;
    } finally {
      if (get().selectedBillId === id) {
        set({ isLoadingDetails: false });
      }
    }
  },

  createBill: async (payload) => {
    set({ isCreating: true, error: null });
    try {
      const created = await createBillApi(payload);
      await get().fetchAllBillsData();
      return created;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not create bill.",
      });
      throw err;
    } finally {
      set({ isCreating: false });
    }
  },

  updateBill: async (id, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await updateBillApi(id, payload);
      const tasks: Array<Promise<unknown>> = [get().fetchAllBillsData()];
      if (get().selectedBillId === id) {
        tasks.push(get().fetchBillById(id));
      }
      await Promise.all(tasks);
      return updated;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not update bill.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  deleteBill: async (id) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteBillApi(id);
      set((state) => ({
        bills: state.bills.filter((b) => b._id !== id),
        upcomingBills: state.upcomingBills.filter((b) => b._id !== id),
        overdueBills: state.overdueBills.filter((b) => b._id !== id),
        paidHistory: state.paidHistory.filter((b) => b._id !== id),
        ...(state.selectedBillId === id
          ? { selectedBillId: null, selectedBill: null }
          : {}),
      }));
      await get().fetchAllBillsData();
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not delete bill.",
      });
      throw err;
    } finally {
      set({ isDeleting: false });
    }
  },

  payBill: async (id, payload = {}) => {
    set({ isPaying: true, error: null });
    try {
      const res = await payBillApi(id, payload);
      const tasks: Array<Promise<unknown>> = [
        get().fetchAllBillsData(),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useAccountsStore.getState().fetchAccountsSummary().catch(() => undefined),
        useTransactionStore
          .getState()
          .fetchTransactions({ reset: true })
          .catch(() => undefined),
        useTransactionStore
          .getState()
          .fetchTransactionSummary()
          .catch(() => undefined),
      ];
      if (get().selectedBillId === id) {
        tasks.push(get().fetchBillById(id));
      }
      await Promise.all(tasks);
      return res;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not pay bill.",
      });
      throw err;
    } finally {
      set({ isPaying: false });
    }
  },

  resetStore: () =>
    set({
      bills: [],
      upcomingBills: [],
      overdueBills: [],
      paidHistory: [],
      summary: null,
      billsPagination: null,
      historyPagination: null,
      selectedBillId: null,
      selectedBill: null,
      isLoading: false,
      isRefreshing: false,
      isLoadingMoreHistory: false,
      isLoadingDetails: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isPaying: false,
      error: null,
      detailsError: null,
    }),
}));
