import { create } from "zustand";
import {
  addGroupParticipants as addGroupParticipantsApi,
  archiveSplitGroup as archiveSplitGroupApi,
  cancelGroupSettlement as cancelGroupSettlementApi,
  confirmGroupSettlement as confirmGroupSettlementApi,
  createGroupExpense as createGroupExpenseApi,
  createGroupSettlement as createGroupSettlementApi,
  createSplit as createSplitApi,
  createSplitGroup as createSplitGroupApi,
  deleteSplit as deleteSplitApi,
  getGroupActivity as getGroupActivityApi,
  getGroupBalances as getGroupBalancesApi,
  getGroupExpenseById as getGroupExpenseByIdApi,
  getGroupExpenses as getGroupExpensesApi,
  getGroupParticipants as getGroupParticipantsApi,
  getGroupReports as getGroupReportsApi,
  getGroupSimplifiedSettlements as getGroupSimplifiedSettlementsApi,
  getGroupSettlements as getGroupSettlementsApi,
  getSettlementById as getSettlementByIdApi,
  getSplitById as getSplitByIdApi,
  getSplitGroupDetails as getSplitGroupDetailsApi,
  getSplitGroups as getSplitGroupsApi,
  getSplits as getSplitsApi,
  rejectGroupSettlement as rejectGroupSettlementApi,
  removeOrLeaveGroupParticipant as removeOrLeaveGroupParticipantApi,
  settleSplitShare as settleSplitShareApi,
  updateGroupExpense as updateGroupExpenseApi,
  updateSplit as updateSplitApi,
  updateSplitGroup as updateSplitGroupApi,
  voidGroupExpense as voidGroupExpenseApi,
} from "../../services/splits/splits.api";
import type {
  BackendGroupExpense,
  BackendGroupSettlement,
  BackendSharedExpense,
  BackendSplitActivity,
  BackendSplitGroup,
  CreateGroupExpensePayload,
  CreateGroupPayload,
  CreateGroupSettlementPayload,
  CreateSplitPayload,
  GroupLedgerBalances,
  GroupPagination,
  GroupParticipantBalance,
  GroupReportResponse,
  SplitDirection,
  SplitGroupStatus,
  SplitSettlementStatus,
  SplitsPagination,
  SplitsSummary,
  SuggestedSettlement,
  UpdateGroupExpensePayload,
  UpdateGroupPayload,
  UpdateSplitPayload,
} from "../../services/splits/splits.types";

interface SplitsStoreState {
  items: BackendSharedExpense[];
  selectedSplit: BackendSharedExpense | null;
  summary: SplitsSummary;
  pagination: SplitsPagination | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isMutating: boolean;
  error: string | null;

  fetchSplits: (options?: {
    page?: number;
    limit?: number;
    status?: "all" | "unsettled" | "settled";
    direction?: "all" | SplitDirection;
    refresh?: boolean;
  }) => Promise<void>;
  fetchSplitById: (id: string) => Promise<BackendSharedExpense>;
  createSplit: (payload: CreateSplitPayload) => Promise<BackendSharedExpense>;
  updateSplit: (
    id: string,
    payload: UpdateSplitPayload,
  ) => Promise<BackendSharedExpense>;
  deleteSplit: (id: string) => Promise<void>;
  settleShare: (
    id: string,
    shareId: string,
    settled?: boolean,
  ) => Promise<void>;

  groups: BackendSplitGroup[];
  groupsPagination: GroupPagination | null;
  selectedGroup: BackendSplitGroup | null;
  groupBalances: GroupLedgerBalances | null;
  groupParticipants: GroupParticipantBalance[];
  groupExpenses: BackendGroupExpense[];
  groupExpensesPagination: GroupPagination | null;
  selectedGroupExpense: BackendGroupExpense | null;
  simplifiedSettlements: SuggestedSettlement[];
  groupSettlements: BackendGroupSettlement[];
  groupSettlementsPagination: GroupPagination | null;
  selectedSettlement: BackendGroupSettlement | null;
  groupReport: GroupReportResponse | null;
  groupActivity: BackendSplitActivity[];
  groupActivityPagination: GroupPagination | null;
  isLoadingGroups: boolean;
  isLoadingGroupDetail: boolean;
  isMutatingGroup: boolean;
  groupError: string | null;

  fetchGroups: (options?: {
    page?: number;
    limit?: number;
    status?: SplitGroupStatus | "all";
    refresh?: boolean;
  }) => Promise<void>;
  createGroup: (payload: CreateGroupPayload) => Promise<BackendSplitGroup>;
  fetchGroupWorkspace: (groupId: string) => Promise<void>;
  updateGroup: (
    groupId: string,
    payload: UpdateGroupPayload,
  ) => Promise<BackendSplitGroup>;
  archiveGroup: (groupId: string) => Promise<void>;
  addParticipants: (
    groupId: string,
    payload: { userId?: string; userIds?: string[] },
  ) => Promise<void>;
  removeOrLeaveParticipant: (groupId: string, userId: string) => Promise<void>;
  fetchGroupExpenses: (
    groupId: string,
    options?: {
      page?: number;
      limit?: number;
      status?: "active" | "voided" | "all";
    },
  ) => Promise<void>;
  fetchGroupExpenseById: (expenseId: string) => Promise<BackendGroupExpense>;
  createGroupExpense: (
    groupId: string,
    payload: CreateGroupExpensePayload,
  ) => Promise<BackendGroupExpense>;
  updateGroupExpense: (
    groupId: string,
    expenseId: string,
    payload: UpdateGroupExpensePayload,
  ) => Promise<BackendGroupExpense>;
  voidGroupExpense: (groupId: string, expenseId: string) => Promise<void>;
  fetchGroupSettlements: (
    groupId: string,
    options?: {
      page?: number;
      limit?: number;
      status?: SplitSettlementStatus | "all";
    },
  ) => Promise<void>;
  fetchSettlementById: (
    settlementId: string,
  ) => Promise<BackendGroupSettlement>;
  createSettlement: (
    groupId: string,
    payload: CreateGroupSettlementPayload,
  ) => Promise<BackendGroupSettlement>;
  confirmSettlement: (groupId: string, settlementId: string) => Promise<void>;
  rejectSettlement: (
    groupId: string,
    settlementId: string,
    reason?: string,
  ) => Promise<void>;
  cancelSettlement: (groupId: string, settlementId: string) => Promise<void>;
  fetchGroupReport: (groupId: string, month?: string) => Promise<void>;
  fetchGroupActivity: (
    groupId: string,
    options?: { page?: number; limit?: number },
  ) => Promise<void>;
  clearSelectedGroup: () => void;

  reset: () => void;
}

const DEFAULT_SUMMARY: SplitsSummary = {
  receiveTotal: 0,
  payableTotal: 0,
  netBalance: 0,
  unsettledCount: 0,
};

let inFlightList: Promise<void> | null = null;

export const useSplitsStore = create<SplitsStoreState>((set, get) => ({
  items: [],
  selectedSplit: null,
  summary: DEFAULT_SUMMARY,
  pagination: null,
  isLoading: false,
  isRefreshing: false,
  isMutating: false,
  error: null,

  groups: [],
  groupsPagination: null,
  selectedGroup: null,
  groupBalances: null,
  groupParticipants: [],
  groupExpenses: [],
  groupExpensesPagination: null,
  selectedGroupExpense: null,
  simplifiedSettlements: [],
  groupSettlements: [],
  groupSettlementsPagination: null,
  selectedSettlement: null,
  groupReport: null,
  groupActivity: [],
  groupActivityPagination: null,
  isLoadingGroups: false,
  isLoadingGroupDetail: false,
  isMutatingGroup: false,
  groupError: null,

  fetchSplits: async (options = {}) => {
    const {
      page = 1,
      limit = 20,
      status = "all",
      direction = "all",
      refresh = false,
    } = options;

    if (inFlightList && !refresh && page === 1) return inFlightList;

    set({
      isLoading: !refresh && page === 1 && get().items.length === 0,
      isRefreshing: refresh,
      error: null,
    });

    const task = (async () => {
      try {
        const res = await getSplitsApi({ page, limit, status, direction });
        const incoming = res.items ?? [];
        set((state) => ({
          items:
            page > 1
              ? [
                  ...state.items,
                  ...incoming.filter(
                    (next) =>
                      !state.items.some((prev) => prev._id === next._id),
                  ),
                ]
              : incoming,
          summary: res.summary ?? DEFAULT_SUMMARY,
          pagination: res.pagination ?? null,
          isLoading: false,
          isRefreshing: false,
        }));
      } catch (err) {
        set({
          isLoading: false,
          isRefreshing: false,
          error:
            err instanceof Error
              ? err.message
              : "Failed to load shared expenses",
        });
      } finally {
        inFlightList = null;
      }
    })();

    if (page === 1) inFlightList = task;
    return task;
  },

  fetchSplitById: async (id: string) => {
    const res = await getSplitByIdApi(id);
    set({ selectedSplit: res.split });
    return res.split;
  },

  createSplit: async (payload: CreateSplitPayload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await createSplitApi(payload);
      await get().fetchSplits({ refresh: true });
      return res.split;
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "Failed to create shared expense",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  updateSplit: async (id: string, payload: UpdateSplitPayload) => {
    set({ isMutating: true, error: null });
    try {
      const res = await updateSplitApi(id, payload);
      set({ selectedSplit: res.split });
      await get().fetchSplits({ refresh: true });
      return res.split;
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "Failed to update shared expense",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  deleteSplit: async (id: string) => {
    set({ isMutating: true, error: null });
    try {
      await deleteSplitApi(id);
      if (get().selectedSplit?._id === id) {
        set({ selectedSplit: null });
      }
      await get().fetchSplits({ refresh: true });
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "Failed to delete shared expense",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  settleShare: async (id: string, shareId: string, settled = true) => {
    set({ isMutating: true, error: null });
    try {
      await settleSplitShareApi(id, shareId, { settled });
      await get().fetchSplits({ refresh: true });
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Failed to update settlement",
      });
      throw err;
    } finally {
      set({ isMutating: false });
    }
  },

  fetchGroups: async (options = {}) => {
    const {
      page = 1,
      limit = 20,
      status = "active",
      refresh = false,
    } = options;
    set({
      isLoadingGroups: !refresh && page === 1 && get().groups.length === 0,
      groupError: null,
    });
    try {
      const res = await getSplitGroupsApi({ page, limit, status });
      const incoming = res.groups ?? [];
      set((state) => ({
        groups:
          page > 1
            ? [
                ...state.groups,
                ...incoming.filter(
                  (next) => !state.groups.some((prev) => prev._id === next._id),
                ),
              ]
            : incoming,
        groupsPagination: res.pagination,
        isLoadingGroups: false,
      }));
    } catch (err) {
      set({
        isLoadingGroups: false,
        groupError:
          err instanceof Error ? err.message : "Failed to load split groups",
      });
    }
  },

  createGroup: async (payload) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      const res = await createSplitGroupApi(payload);
      await get().fetchGroups({ refresh: true });
      return res.group;
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to create split group",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  fetchGroupWorkspace: async (groupId) => {
    set({ isLoadingGroupDetail: true, groupError: null });
    try {
      const [
        details,
        balances,
        participants,
        expenses,
        settlements,
        simplified,
        report,
        activity,
      ] = await Promise.all([
        getSplitGroupDetailsApi(groupId),
        getGroupBalancesApi(groupId),
        getGroupParticipantsApi(groupId),
        getGroupExpensesApi(groupId, { page: 1, limit: 20, status: "active" }),
        getGroupSettlementsApi(groupId, { page: 1, limit: 20, status: "all" }),
        getGroupSimplifiedSettlementsApi(groupId),
        getGroupReportsApi(groupId),
        getGroupActivityApi(groupId, { page: 1, limit: 20 }),
      ]);
      set({
        selectedGroup: details.group,
        groupBalances: balances,
        groupParticipants: participants.participants ?? [],
        groupExpenses: expenses.expenses ?? [],
        groupExpensesPagination: expenses.pagination,
        groupSettlements: settlements.settlements ?? [],
        groupSettlementsPagination: settlements.pagination,
        simplifiedSettlements: simplified.suggestedSettlements ?? [],
        groupReport: report,
        groupActivity: activity.activities ?? [],
        groupActivityPagination: activity.pagination,
        isLoadingGroupDetail: false,
      });
    } catch (err) {
      set({
        isLoadingGroupDetail: false,
        groupError:
          err instanceof Error ? err.message : "Failed to load split group",
      });
    }
  },

  updateGroup: async (groupId, payload) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      const res = await updateSplitGroupApi(groupId, payload);
      await Promise.all([
        get().fetchGroupWorkspace(groupId),
        get().fetchGroups({ refresh: true }),
      ]);
      return res.group;
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to update group",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  archiveGroup: async (groupId) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await archiveSplitGroupApi(groupId);
      set({ selectedGroup: null });
      await get().fetchGroups({ refresh: true });
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to archive group",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  addParticipants: async (groupId, payload) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await addGroupParticipantsApi(groupId, payload);
      await get().fetchGroupWorkspace(groupId);
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to add participant",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  removeOrLeaveParticipant: async (groupId, userId) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await removeOrLeaveGroupParticipantApi(groupId, userId);
      await Promise.all([
        get().fetchGroupWorkspace(groupId),
        get().fetchGroups({ refresh: true }),
      ]);
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to update participant",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  fetchGroupExpenses: async (groupId, options = {}) => {
    const { page = 1, limit = 20, status = "active" } = options;
    const res = await getGroupExpensesApi(groupId, { page, limit, status });
    const incoming = res.expenses ?? [];
    set((state) => ({
      groupExpenses:
        page > 1
          ? [
              ...state.groupExpenses,
              ...incoming.filter(
                (n) => !state.groupExpenses.some((p) => p._id === n._id),
              ),
            ]
          : incoming,
      groupExpensesPagination: res.pagination,
    }));
  },

  fetchGroupExpenseById: async (expenseId) => {
    const res = await getGroupExpenseByIdApi(expenseId);
    set({ selectedGroupExpense: res.expense });
    return res.expense;
  },

  createGroupExpense: async (groupId, payload) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      const res = await createGroupExpenseApi(groupId, payload);
      await Promise.all([
        get().fetchGroupWorkspace(groupId),
        get().fetchGroups({ refresh: true }),
      ]);
      return res.expense;
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to create group expense",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  updateGroupExpense: async (groupId, expenseId, payload) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      const res = await updateGroupExpenseApi(expenseId, payload);
      await get().fetchGroupWorkspace(groupId);
      return res.expense;
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to update group expense",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  voidGroupExpense: async (groupId, expenseId) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await voidGroupExpenseApi(expenseId);
      await Promise.all([
        get().fetchGroupWorkspace(groupId),
        get().fetchGroups({ refresh: true }),
      ]);
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to void group expense",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  fetchGroupSettlements: async (groupId, options = {}) => {
    const { page = 1, limit = 20, status = "all" } = options;
    const res = await getGroupSettlementsApi(groupId, { page, limit, status });
    const incoming = res.settlements ?? [];
    set((state) => ({
      groupSettlements:
        page > 1
          ? [
              ...state.groupSettlements,
              ...incoming.filter(
                (n) => !state.groupSettlements.some((p) => p._id === n._id),
              ),
            ]
          : incoming,
      groupSettlementsPagination: res.pagination,
    }));
  },

  fetchSettlementById: async (settlementId) => {
    const res = await getSettlementByIdApi(settlementId);
    set({ selectedSettlement: res.settlement });
    return res.settlement;
  },

  createSettlement: async (groupId, payload) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      const res = await createGroupSettlementApi(groupId, payload);
      await get().fetchGroupWorkspace(groupId);
      return res.settlement;
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to create settlement",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  confirmSettlement: async (groupId, settlementId) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await confirmGroupSettlementApi(settlementId);
      await Promise.all([
        get().fetchGroupWorkspace(groupId),
        get().fetchGroups({ refresh: true }),
      ]);
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to confirm settlement",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  rejectSettlement: async (groupId, settlementId, reason) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await rejectGroupSettlementApi(settlementId, reason);
      await get().fetchGroupWorkspace(groupId);
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to reject settlement",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  cancelSettlement: async (groupId, settlementId) => {
    set({ isMutatingGroup: true, groupError: null });
    try {
      await cancelGroupSettlementApi(settlementId);
      await get().fetchGroupWorkspace(groupId);
    } catch (err) {
      set({
        groupError:
          err instanceof Error ? err.message : "Failed to cancel settlement",
      });
      throw err;
    } finally {
      set({ isMutatingGroup: false });
    }
  },

  fetchGroupReport: async (groupId, month) => {
    const report = await getGroupReportsApi(groupId, month);
    set({ groupReport: report });
  },

  fetchGroupActivity: async (groupId, options = {}) => {
    const { page = 1, limit = 20 } = options;
    const res = await getGroupActivityApi(groupId, { page, limit });
    set({
      groupActivity: res.activities ?? [],
      groupActivityPagination: res.pagination,
    });
  },

  clearSelectedGroup: () => {
    set({
      selectedGroup: null,
      groupBalances: null,
      groupParticipants: [],
      groupExpenses: [],
      groupExpensesPagination: null,
      selectedGroupExpense: null,
      simplifiedSettlements: [],
      groupSettlements: [],
      groupSettlementsPagination: null,
      selectedSettlement: null,
      groupReport: null,
      groupActivity: [],
      groupActivityPagination: null,
      groupError: null,
    });
  },

  reset: () => {
    inFlightList = null;
    set({
      items: [],
      selectedSplit: null,
      summary: DEFAULT_SUMMARY,
      pagination: null,
      isLoading: false,
      isRefreshing: false,
      isMutating: false,
      error: null,
      groups: [],
      groupsPagination: null,
      selectedGroup: null,
      groupBalances: null,
      groupParticipants: [],
      groupExpenses: [],
      groupExpensesPagination: null,
      selectedGroupExpense: null,
      simplifiedSettlements: [],
      groupSettlements: [],
      groupSettlementsPagination: null,
      selectedSettlement: null,
      groupReport: null,
      groupActivity: [],
      groupActivityPagination: null,
      isLoadingGroups: false,
      isLoadingGroupDetail: false,
      isMutatingGroup: false,
      groupError: null,
    });
  },
}));
