import { create } from "zustand";
import {
  createGoalApi,
  createGoalContributionApi,
  deleteGoalApi,
  deleteGoalContributionApi,
  getGoalByIdApi,
  getGoalContributionsApi,
  getGoalProgressApi,
  getGoalsApi,
  updateGoalApi,
  updateGoalStatusApi,
} from "../../services/goals/goals.api";
import type {
  BackendGoal,
  ContributeGoalPayload,
  ContributeGoalResponse,
  CreateGoalPayload,
  GoalContribution,
  GoalDetailResponse,
  GoalPaginationMeta,
  GoalProgressResponse,
  GoalsSummary,
  ListGoalsParams,
  UpdateGoalPayload,
  UpdateGoalStatusPayload,
} from "../../services/goals/goals.types";
import { useAccountsStore } from "../accounts/accounts.store";
import { useDashboardStore } from "../dashboard/dashboard.store";

interface GoalsStoreState {
  goals: BackendGoal[];
  summary: GoalsSummary | null;
  pagination: GoalPaginationMeta | null;
  activeParams: ListGoalsParams;

  selectedGoalId: string | null;
  goalDetails: GoalDetailResponse | null;
  goalProgress: GoalProgressResponse | null;
  contributions: GoalContribution[];
  contributionsPagination: GoalPaginationMeta | null;

  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  isLoadingDetails: boolean;
  isLoadingMoreContributions: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isContributing: boolean;
  isUpdatingStatus: boolean;
  error: string | null;
  detailsError: string | null;

  clearSelectedGoal: () => void;
  clearError: () => void;
  fetchGoals: (
    params?: ListGoalsParams & { refresh?: boolean },
  ) => Promise<BackendGoal[]>;
  fetchMoreGoals: () => Promise<void>;
  fetchGoalDetailsBundle: (id: string) => Promise<void>;
  fetchMoreContributions: (id: string) => Promise<void>;
  createGoal: (payload: CreateGoalPayload) => Promise<BackendGoal>;
  updateGoal: (id: string, payload: UpdateGoalPayload) => Promise<BackendGoal>;
  deleteGoal: (id: string) => Promise<void>;
  contributeToGoal: (
    id: string,
    payload: ContributeGoalPayload,
  ) => Promise<ContributeGoalResponse>;
  deleteContribution: (goalId: string, contributionId: string) => Promise<void>;
  updateGoalStatus: (
    id: string,
    payload: UpdateGoalStatusPayload,
  ) => Promise<BackendGoal>;
  resetStore: () => void;
}

export const useGoalsStore = create<GoalsStoreState>((set, get) => ({
  goals: [],
  summary: null,
  pagination: null,
  activeParams: { page: 1, limit: 20 },

  selectedGoalId: null,
  goalDetails: null,
  goalProgress: null,
  contributions: [],
  contributionsPagination: null,

  isLoading: false,
  isRefreshing: false,
  isLoadingMore: false,
  isLoadingDetails: false,
  isLoadingMoreContributions: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isContributing: false,
  isUpdatingStatus: false,
  error: null,
  detailsError: null,

  clearSelectedGoal: () =>
    set({
      selectedGoalId: null,
      goalDetails: null,
      goalProgress: null,
      contributions: [],
      contributionsPagination: null,
      detailsError: null,
    }),

  clearError: () => set({ error: null, detailsError: null }),

  fetchGoals: async (params = {}) => {
    const { refresh, ...query } = params;
    const merged: ListGoalsParams = {
      ...get().activeParams,
      ...query,
      page: query.page ?? 1,
    };
    set({
      activeParams: merged,
      isLoading: !refresh && get().goals.length === 0,
      isRefreshing: Boolean(refresh),
      error: null,
    });
    try {
      const res = await getGoalsApi(merged);
      set({
        goals: res.items,
        summary: res.summary,
        pagination: res.pagination,
      });
      return res.items;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not load goals.",
      });
      return get().goals;
    } finally {
      set({ isLoading: false, isRefreshing: false });
    }
  },

  fetchMoreGoals: async () => {
    const { pagination, isLoadingMore, activeParams } = get();
    if (isLoadingMore || !pagination?.hasNextPage) return;
    set({ isLoadingMore: true });
    try {
      const nextPage = pagination.page + 1;
      const res = await getGoalsApi({ ...activeParams, page: nextPage });
      set((state) => {
        const seen = new Set(state.goals.map((g) => g._id));
        const uniqueNext = res.items.filter((g) => !seen.has(g._id));
        return {
          goals: [...state.goals, ...uniqueNext],
          summary: res.summary,
          pagination: res.pagination,
        };
      });
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Could not load more goals.",
      });
    } finally {
      set({ isLoadingMore: false });
    }
  },

  fetchGoalDetailsBundle: async (id) => {
    set({
      selectedGoalId: id,
      isLoadingDetails: true,
      detailsError: null,
    });
    try {
      const [details, progress, history] = await Promise.all([
        getGoalByIdApi(id),
        getGoalProgressApi(id),
        getGoalContributionsApi(id, { page: 1, limit: 15 }),
      ]);
      if (get().selectedGoalId !== id) return;
      set({
        goalDetails: details,
        goalProgress: progress,
        contributions: history.items,
        contributionsPagination: history.pagination,
      });
    } catch (err) {
      if (get().selectedGoalId !== id) return;
      set({
        detailsError:
          err instanceof Error ? err.message : "Could not load goal details.",
      });
    } finally {
      if (get().selectedGoalId === id) {
        set({ isLoadingDetails: false });
      }
    }
  },

  fetchMoreContributions: async (id) => {
    const {
      contributionsPagination,
      isLoadingMoreContributions,
      selectedGoalId,
    } = get();
    if (
      isLoadingMoreContributions ||
      !contributionsPagination?.hasNextPage ||
      selectedGoalId !== id
    ) {
      return;
    }
    set({ isLoadingMoreContributions: true });
    try {
      const nextPage = contributionsPagination.page + 1;
      const res = await getGoalContributionsApi(id, {
        page: nextPage,
        limit: 15,
      });
      if (get().selectedGoalId !== id) return;
      set((state) => {
        const seen = new Set(state.contributions.map((c) => c._id));
        const uniqueNext = res.items.filter((c) => !seen.has(c._id));
        return {
          contributions: [...state.contributions, ...uniqueNext],
          contributionsPagination: res.pagination,
        };
      });
    } finally {
      set({ isLoadingMoreContributions: false });
    }
  },

  createGoal: async (payload) => {
    set({ isCreating: true, error: null });
    try {
      const created = await createGoalApi(payload);
      await Promise.all([
        get().fetchGoals({ page: 1 }),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
      ]);
      return created;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not create goal.",
      });
      throw err;
    } finally {
      set({ isCreating: false });
    }
  },

  updateGoal: async (id, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await updateGoalApi(id, payload);
      const tasks: Array<Promise<unknown>> = [
        get().fetchGoals({ page: 1 }),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
      ];
      if (get().selectedGoalId === id) {
        tasks.push(get().fetchGoalDetailsBundle(id));
      }
      await Promise.all(tasks);
      return updated;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not update goal.",
      });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  deleteGoal: async (id) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteGoalApi(id);
      set((state) => ({
        goals: state.goals.filter((g) => g._id !== id),
        ...(state.selectedGoalId === id
          ? {
              selectedGoalId: null,
              goalDetails: null,
              goalProgress: null,
              contributions: [],
              contributionsPagination: null,
            }
          : {}),
      }));
      await Promise.all([
        get().fetchGoals({ page: 1 }),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
      ]);
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not delete goal.",
      });
      throw err;
    } finally {
      set({ isDeleting: false });
    }
  },

  contributeToGoal: async (id, payload) => {
    set({ isContributing: true, error: null });
    try {
      const res = await createGoalContributionApi(id, payload);
      const tasks: Array<Promise<unknown>> = [
        get().fetchGoals({ page: 1 }),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useAccountsStore.getState().fetchAccountsSummary().catch(() => undefined),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
      ];
      if (get().selectedGoalId === id) {
        tasks.push(get().fetchGoalDetailsBundle(id));
      }
      await Promise.all(tasks);
      return res;
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "Could not record goal contribution.",
      });
      throw err;
    } finally {
      set({ isContributing: false });
    }
  },

  deleteContribution: async (goalId, contributionId) => {
    set({ isContributing: true, error: null });
    try {
      await deleteGoalContributionApi(goalId, contributionId);
      const tasks: Promise<unknown>[] = [
        get().fetchGoals({ page: 1 }),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
      ];
      if (get().selectedGoalId === goalId) {
        tasks.push(get().fetchGoalDetailsBundle(goalId));
      }
      await Promise.all(tasks);
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Could not delete contribution.",
      });
      throw err;
    } finally {
      set({ isContributing: false });
    }
  },

  updateGoalStatus: async (id, payload) => {
    set({ isUpdatingStatus: true, error: null });
    try {
      const updated = await updateGoalStatusApi(id, payload);
      const tasks: Array<Promise<unknown>> = [
        get().fetchGoals({ page: 1 }),
        useAccountsStore.getState().fetchAccounts().catch(() => undefined),
        useDashboardStore.getState().fetchOverview().catch(() => undefined),
      ];
      if (get().selectedGoalId === id) {
        tasks.push(get().fetchGoalDetailsBundle(id));
      }
      await Promise.all(tasks);
      return updated;
    } catch (err) {
      set({
        error:
          err instanceof Error ? err.message : "Could not update goal status.",
      });
      throw err;
    } finally {
      set({ isUpdatingStatus: false });
    }
  },

  resetStore: () =>
    set({
      goals: [],
      summary: null,
      pagination: null,
      selectedGoalId: null,
      goalDetails: null,
      goalProgress: null,
      contributions: [],
      contributionsPagination: null,
      isLoading: false,
      isRefreshing: false,
      isLoadingMore: false,
      isLoadingDetails: false,
      isLoadingMoreContributions: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      isContributing: false,
      isUpdatingStatus: false,
      error: null,
      detailsError: null,
    }),
}));
