import { create } from "zustand";
import {
  cancelSubscriptionApi,
  createBillApi,
  deleteBillApi,
  getBillByIdApi,
  getBillHistoryApi,
  getBillsApi,
  getDeletedBillsApi,
  getOverdueBillsApi,
  getUpcomingBillsApi,
  pauseSubscriptionApi,
  payBillApi,
  restoreBillApi,
  resumeSubscriptionApi,
  snoozeBillApi,
  undoBillPaymentApi,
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
import { refreshFinanceData } from "../financeRefresh";

interface BillsStoreState {
  bills: BackendBill[];
  upcomingBills: BackendBill[];
  overdueBills: BackendBill[];
  paidHistory: BackendBill[];
  deletedBills: BackendBill[];
  summary: BillsSummary | null;
  billsPagination: BillPaginationMeta | null;
  historyPagination: BillPaginationMeta | null;
  deletedPagination: BillPaginationMeta | null;
  activeParams: ListBillsParams;

  selectedBillId: string | null;
  selectedBill: BackendBill | null;

  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMoreHistory: boolean;
  isLoadingDeleted: boolean;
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
  fetchDeletedBills: (page?: number) => Promise<void>;
  fetchBillById: (id: string) => Promise<BackendBill | null>;
  createBill: (payload: CreateBillPayload) => Promise<BackendBill>;
  updateBill: (id: string, payload: UpdateBillPayload) => Promise<BackendBill>;
  deleteBill: (id: string) => Promise<void>;
  payBill: (id: string, payload?: PayBillPayload) => Promise<PayBillResponse>;
  pauseSubscription: (id: string) => Promise<BackendBill>;
  resumeSubscription: (id: string) => Promise<BackendBill>;
  cancelSubscription: (id: string, reason?: string | null) => Promise<BackendBill>;
  restoreBill: (id: string) => Promise<BackendBill>;
  snoozeBill: (id: string, snoozeDays?: number) => Promise<BackendBill>;
  undoPayment: (id: string) => Promise<{ bill: BackendBill; undone: boolean }>;
  resetStore: () => void;
}

export const useBillsStore = create<BillsStoreState>((set, get) => ({
  bills: [],
  upcomingBills: [],
  overdueBills: [],
  paidHistory: [],
  deletedBills: [],
  summary: null,
  billsPagination: null,
  historyPagination: null,
  deletedPagination: null,
  activeParams: { page: 1, limit: 50 },

  selectedBillId: null,
  selectedBill: null,

  isLoading: false,
  isRefreshing: false,
  isLoadingMoreHistory: false,
  isLoadingDeleted: false,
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
      const [listRes, upcomingRes, overdueRes, historyRes, deletedRes] =
        await Promise.all([
          getBillsApi(merged),
          getUpcomingBillsApi(30),
          getOverdueBillsApi(),
          getBillHistoryApi({ page: 1, limit: 20 }),
          getDeletedBillsApi({ page: 1, limit: 50 }).catch(() => null),
        ]);
      set({
        bills: listRes.items,
        summary: listRes.summary,
        billsPagination: listRes.pagination,
        upcomingBills: upcomingRes.items,
        overdueBills: overdueRes.items,
        paidHistory: historyRes.items,
        historyPagination: historyRes.pagination,
        ...(deletedRes
          ? {
              deletedBills: deletedRes.items,
              deletedPagination: deletedRes.pagination,
            }
          : {}),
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
    set({ isLoadingMoreHistory: true, error: null });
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
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not load more history.",
      });
    } finally {
      set({ isLoadingMoreHistory: false });
    }
  },

  fetchDeletedBills: async (page = 1) => {
    set({ isLoadingDeleted: true, error: null });
    try {
      const res = await getDeletedBillsApi({ page, limit: 50 });
      set({
        deletedBills: res.items,
        deletedPagination: res.pagination,
      });
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Could not load deleted bills.",
      });
    } finally {
      set({ isLoadingDeleted: false });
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
      await refreshFinanceData();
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
      const tasks: Promise<unknown>[] = [refreshFinanceData()];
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
      await refreshFinanceData();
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
      const tasks: Promise<unknown>[] = [refreshFinanceData()];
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

  pauseSubscription: async (id) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await pauseSubscriptionApi(id);
      await Promise.all([
        refreshFinanceData(),
        ...(get().selectedBillId === id ? [get().fetchBillById(id)] : []),
      ]);
      return updated;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not pause subscription.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  resumeSubscription: async (id) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await resumeSubscriptionApi(id);
      await Promise.all([
        refreshFinanceData(),
        ...(get().selectedBillId === id ? [get().fetchBillById(id)] : []),
      ]);
      return updated;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not resume subscription.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  cancelSubscription: async (id, reason) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await cancelSubscriptionApi(id, reason);
      await Promise.all([
        refreshFinanceData(),
        ...(get().selectedBillId === id ? [get().fetchBillById(id)] : []),
      ]);
      return updated;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not cancel subscription.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  restoreBill: async (id) => {
    set({ isUpdating: true, error: null });
    try {
      const restored = await restoreBillApi(id);
      set((state) => ({
        deletedBills: state.deletedBills.filter((b) => b._id !== id),
      }));
      await refreshFinanceData();
      return restored;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not restore bill.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  snoozeBill: async (id, snoozeDays = 1) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await snoozeBillApi(id, snoozeDays);
      await Promise.all([
        refreshFinanceData(),
        ...(get().selectedBillId === id ? [get().fetchBillById(id)] : []),
      ]);
      return updated;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not snooze bill reminder.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  undoPayment: async (id) => {
    set({ isUpdating: true, error: null });
    try {
      const res = await undoBillPaymentApi(id);
      await Promise.all([
        refreshFinanceData(),
        ...(get().selectedBillId === id ? [get().fetchBillById(id)] : []),
      ]);
      return res;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not undo payment.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  resetStore: () =>
    set({
      bills: [],
      upcomingBills: [],
      overdueBills: [],
      paidHistory: [],
      deletedBills: [],
      summary: null,
      billsPagination: null,
      historyPagination: null,
      deletedPagination: null,
      selectedBillId: null,
      selectedBill: null,
      isLoading: false,
      isRefreshing: false,
      isLoadingMoreHistory: false,
      isLoadingDeleted: false,
      isLoadingDetails: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isPaying: false,
      error: null,
      detailsError: null,
    }),
}));
