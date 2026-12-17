import { create } from "zustand";
import {
  createTransactionApi,
  deleteTransactionApi,
  getAccountsApi,
  getCategoriesApi,
  getTransactionByIdApi,
  getTransactionsApi,
  getTransactionSummaryApi,
  updateTransactionApi,
} from "../../services/transaction/transaction.api";
import { mapBackendTransactionToUi } from "../../services/transaction/transaction.service";
import { emitTransactionMutated } from "../../services/transaction/transactionEvents";
import type {
  BackendAccountRef,
  BackendCategoryRef,
  CreateTransactionPayload,
  HydratedTransaction,
  TransactionFilters,
  TransactionPagination,
  TransactionSummary,
  UpdateTransactionPayload,
} from "../../services/transaction/transaction.types";

interface TransactionApiStoreState {
  transactions: HydratedTransaction[];
  transactionDetails: HydratedTransaction | null;
  transactionSummary: TransactionSummary | null;
  pagination: TransactionPagination;
  filters: TransactionFilters;
  searchQuery: string;
  categories: BackendCategoryRef[];
  accounts: BackendAccountRef[];
  totalAccountBalance: number;
  isLoading: boolean;
  isLoadingMore: boolean;
  isLoadingDetails: boolean;
  isRefreshing: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;
  detailsError: string | null;

  setFilters: (filters: TransactionFilters) => void;
  setSearchQuery: (query: string) => void;
  clearError: () => void;
  addCategoryToCache: (category: BackendCategoryRef) => void;
  syncReferenceData: () => Promise<void>;
  fetchTransactions: (options?: { reset?: boolean; refresh?: boolean; limit?: number }) => Promise<void>;
  fetchMoreTransactions: () => Promise<void>;
  fetchTransactionSummary: (params?: { startDate?: string; endDate?: string }) => Promise<void>;
  fetchTransactionDetails: (id: string) => Promise<HydratedTransaction | null>;
  createTransaction: (payload: CreateTransactionPayload) => Promise<HydratedTransaction>;
  updateTransaction: (id: string, payload: UpdateTransactionPayload) => Promise<HydratedTransaction>;
  deleteTransaction: (id: string) => Promise<void>;
  resetStore: () => void;
}

const DEFAULT_PAGINATION: TransactionPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

function toLookupMaps(categories: BackendCategoryRef[], accounts: BackendAccountRef[]) {
  return {
    catMap: new Map(categories.map((c) => [c._id, c])),
    accMap: new Map(accounts.map((a) => [a._id, a])),
  };
}

export const useTransactionStore = create<TransactionApiStoreState>((set, get) => ({
  transactions: [],
  transactionDetails: null,
  transactionSummary: null,
  pagination: DEFAULT_PAGINATION,
  filters: { sortOrder: "desc" },
  searchQuery: "",
  categories: [],
  accounts: [],
  totalAccountBalance: 0,
  isLoading: false,
  isLoadingMore: false,
  isLoadingDetails: false,
  isRefreshing: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,
  detailsError: null,

  setFilters: (filters) => set({ filters }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  clearError: () => set({ error: null, detailsError: null }),
  addCategoryToCache: (category) =>
    set((state) => ({
      categories: state.categories.some((c) => c._id === category._id)
        ? state.categories
        : [...state.categories, category],
    })),

  syncReferenceData: async () => {
    const [categories, accountRes] = await Promise.all([
      getCategoriesApi(),
      getAccountsApi(),
    ]);
    set({
      categories,
      accounts: accountRes.accounts,
      totalAccountBalance: accountRes.totalBalance,
    });
  },

  fetchTransactions: async ({ reset = true, refresh = false, limit = 20 } = {}) => {
    const { filters, searchQuery, categories, accounts } = get();
    set({
      error: null,
      ...(refresh ? { isRefreshing: true } : reset ? { isLoading: true } : {}),
    });
    try {
      const { items, pagination } = await getTransactionsApi({
        page: 1,
        limit,
        search: searchQuery.trim() || undefined,
        ...filters,
      });
      const { catMap, accMap } = toLookupMaps(categories, accounts);
      const mapped = items.map((item) => mapBackendTransactionToUi(item, catMap, accMap));
      set({ transactions: mapped, pagination });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Could not load transactions." });
    } finally {
      set({ isLoading: false, isRefreshing: false });
    }
  },

  fetchMoreTransactions: async () => {
    const { pagination, isLoadingMore, isLoading, filters, searchQuery, categories, accounts } = get();
    if (isLoadingMore || isLoading || !pagination.hasNextPage) return;

    set({ isLoadingMore: true, error: null });
    try {
      const nextPage = pagination.page + 1;
      const { items, pagination: nextMeta } = await getTransactionsApi({
        page: nextPage,
        limit: pagination.limit,
        search: searchQuery.trim() || undefined,
        ...filters,
      });
      const { catMap, accMap } = toLookupMaps(categories, accounts);
      const mapped = items.map((item) => mapBackendTransactionToUi(item, catMap, accMap));
      set((state) => {
        const seen = new Set(state.transactions.map((t) => t.id));
        const deduped = mapped.filter((t) => !seen.has(t.id));
        return {
          transactions: [...state.transactions, ...deduped],
          pagination: nextMeta,
        };
      });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Could not load more transactions." });
    } finally {
      set({ isLoadingMore: false });
    }
  },

  fetchTransactionSummary: async (params) => {
    try {
      const summary = await getTransactionSummaryApi(params);
      set({ transactionSummary: summary });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Could not load summary." });
    }
  },

  fetchTransactionDetails: async (id) => {
    set({ isLoadingDetails: true, detailsError: null });
    try {
      const raw = await getTransactionByIdApi(id);
      const { categories, accounts } = get();
      const { catMap, accMap } = toLookupMaps(categories, accounts);
      const mapped = mapBackendTransactionToUi(raw, catMap, accMap);
      set({ transactionDetails: mapped });
      return mapped;
    } catch (err) {
      set({
        transactionDetails: null,
        detailsError: err instanceof Error ? err.message : "Could not load transaction.",
      });
      return null;
    } finally {
      set({ isLoadingDetails: false });
    }
  },

  createTransaction: async (payload) => {
    set({ isCreating: true, error: null });
    try {
      const created = await createTransactionApi(payload);
      const { categories, accounts } = get();
      const { catMap, accMap } = toLookupMaps(categories, accounts);
      const mapped = mapBackendTransactionToUi(created, catMap, accMap);
      await Promise.all([
        get().fetchTransactions({ reset: true }),
        get().fetchTransactionSummary(),
        get().syncReferenceData().catch(() => undefined),
        emitTransactionMutated(),
      ]);
      return mapped;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create transaction.";
      set({ error: message });
      throw err;
    } finally {
      set({ isCreating: false });
    }
  },

  updateTransaction: async (id, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await updateTransactionApi(id, payload);
      const { categories, accounts } = get();
      const { catMap, accMap } = toLookupMaps(categories, accounts);
      const mapped = mapBackendTransactionToUi(updated, catMap, accMap);
      set({ transactionDetails: mapped });
      await Promise.all([
        get().fetchTransactions({ reset: true }),
        get().fetchTransactionSummary(),
        get().syncReferenceData().catch(() => undefined),
        emitTransactionMutated(),
      ]);
      return mapped;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not update transaction.";
      set({ error: message });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  deleteTransaction: async (id) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteTransactionApi(id);
      set((state) => ({
        transactions: state.transactions.filter((t) => t.id !== id),
        transactionDetails: state.transactionDetails?.id === id ? null : state.transactionDetails,
      }));
      await Promise.all([
        get().fetchTransactions({ reset: true }),
        get().fetchTransactionSummary(),
        get().syncReferenceData().catch(() => undefined),
        emitTransactionMutated(),
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete transaction.";
      set({ error: message });
      throw err;
    } finally {
      set({ isDeleting: false });
    }
  },

  resetStore: () =>
    set({
      transactions: [],
      transactionDetails: null,
      transactionSummary: null,
      pagination: DEFAULT_PAGINATION,
      filters: { sortOrder: "desc" },
      searchQuery: "",
      categories: [],
      accounts: [],
      totalAccountBalance: 0,
      error: null,
      detailsError: null,
    }),
}));
