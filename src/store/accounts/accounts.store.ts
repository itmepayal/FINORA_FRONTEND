import { create } from "zustand";
import {
  createAccountApi,
  deleteAccountApi,
  getAccountsApi,
  getAccountsSummaryApi,
  transferFundsApi,
  updateAccountApi,
} from "../../services/accounts/accounts.api";
import type {
  AccountsSummaryResponse,
  BackendAccount,
  CreateAccountPayload,
  TransferFundsPayload,
  TransferFundsResponse,
  UpdateAccountPayload,
} from "../../services/accounts/accounts.types";
import { useTransactionStore } from "../transaction/transaction.store";
import { onTransactionMutated } from "../../services/transaction/transactionEvents";

interface AccountsStoreState {
  accounts: BackendAccount[];
  totalBalance: number;
  summary: AccountsSummaryResponse | null;
  selectedAccount: BackendAccount | null;
  isLoading: boolean;
  accountsChecked: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isTransferring: boolean;
  error: string | null;

  selectAccount: (account: BackendAccount | null) => void;
  clearError: () => void;
  fetchAccounts: (includeArchived?: boolean) => Promise<BackendAccount[]>;
  fetchAccountsSummary: (includeArchived?: boolean) => Promise<AccountsSummaryResponse | null>;
  createAccount: (payload: CreateAccountPayload) => Promise<BackendAccount>;
  updateAccount: (id: string, payload: UpdateAccountPayload) => Promise<BackendAccount>;
  setPrimaryAccount: (id: string) => Promise<BackendAccount>;
  deleteAccount: (id: string) => Promise<void>;
  transferFunds: (payload: TransferFundsPayload) => Promise<TransferFundsResponse>;
  resetStore: () => void;
}

export const useAccountsStore = create<AccountsStoreState>((set, get) => ({
  accounts: [],
  totalBalance: 0,
  summary: null,
  selectedAccount: null,
  isLoading: false,
  accountsChecked: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isTransferring: false,
  error: null,

  selectAccount: (selectedAccount) => set({ selectedAccount }),
  clearError: () => set({ error: null }),

  fetchAccounts: async (includeArchived = false) => {
    set({ isLoading: true, error: null });
    try {
      const data = await getAccountsApi(includeArchived);
      set({
        accounts: data.accounts,
        totalBalance: data.totalBalance,
        accountsChecked: true,
      });
      return data.accounts;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not load accounts.";
      set({ error: message });
      return get().accounts;
    } finally {
      set({ isLoading: false });
    }
  },

  fetchAccountsSummary: async (includeArchived = false) => {
    try {
      const summary = await getAccountsSummaryApi(includeArchived);
      set({
        summary,
        ...(Array.isArray(summary?.accounts) ? { accounts: summary.accounts } : {}),
        ...(typeof summary?.totalBalance === "number"
          ? { totalBalance: summary.totalBalance }
          : {}),
      });
      return summary;
    } catch {
      return get().summary;
    }
  },

  createAccount: async (payload) => {
    set({ isCreating: true, error: null });
    try {
      const created = await createAccountApi(payload);
      await Promise.all([
        get().fetchAccounts(),
        useTransactionStore.getState().syncReferenceData().catch(() => undefined),
      ]);
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create account.";
      set({ error: message });
      throw err;
    } finally {
      set({ isCreating: false });
    }
  },

  updateAccount: async (id, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await updateAccountApi(id, payload);
      await Promise.all([
        get().fetchAccounts(),
        useTransactionStore.getState().syncReferenceData().catch(() => undefined),
      ]);
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not update account.";
      set({ error: message });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  setPrimaryAccount: async (id) => {
    return get().updateAccount(id, { isPrimary: true });
  },

  deleteAccount: async (id) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteAccountApi(id);
      set((state) => ({
        accounts: state.accounts.filter((a) => a._id !== id),
        selectedAccount: state.selectedAccount?._id === id ? null : state.selectedAccount,
      }));
      await Promise.all([
        get().fetchAccounts(),
        useTransactionStore.getState().syncReferenceData().catch(() => undefined),
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete account.";
      set({ error: message });
      throw err;
    } finally {
      set({ isDeleting: false });
    }
  },

  transferFunds: async (payload) => {
    set({ isTransferring: true, error: null });
    try {
      const result = await transferFundsApi(payload);
      await Promise.all([
        get().fetchAccounts(),
        useTransactionStore.getState().fetchTransactions({ reset: true }),
        useTransactionStore.getState().fetchTransactionSummary(),
        useTransactionStore.getState().syncReferenceData().catch(() => undefined),
      ]);
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Transfer failed.";
      set({ error: message });
      throw err;
    } finally {
      set({ isTransferring: false });
    }
  },

  resetStore: () =>
    set({
      accounts: [],
      totalBalance: 0,
      summary: null,
      selectedAccount: null,
      isLoading: false,
      accountsChecked: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isTransferring: false,
      error: null,
    }),
}));

onTransactionMutated(async () => {
  const state = useAccountsStore.getState();
  if (state.accountsChecked || state.accounts.length > 0) {
    await state.fetchAccounts();
  }
});
