import { useGoalsStore } from "../../../store/goals/goals.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import * as goalsApi from "../goals.api";
import type { BackendGoal } from "../goals.types";

const sampleGoal: BackendGoal = {
  _id: "g1",
  userId: "u1",
  name: "Emergency Fund",
  targetAmount: 50000,
  targetPaise: 5000000,
  savedAmount: 10000,
  savedPaise: 1000000,
  remainingAmount: 40000,
  remainingPaise: 4000000,
  progressPercent: 20,
  currency: "INR",
  monthlyContribution: 5000,
  estimatedMonthsLeft: 8,
  targetDate: null,
  icon: "target",
  status: "active",
  completedAt: null,
  archivedAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

describe("useGoalsStore — Financial Goals API Integration", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    useGoalsStore.getState().resetStore();
  });

  it("fetches goals, details bundle, contributions, and updates lifecycle status", async () => {
    jest.spyOn(goalsApi, "getGoalsApi").mockResolvedValue({
      items: [sampleGoal],
      summary: {
        totalGoals: 1,
        activeCount: 1,
        completedCount: 0,
        archivedCount: 0,
        totalTargetAmount: 50000,
        totalTargetPaise: 5000000,
        totalSavedAmount: 10000,
        totalSavedPaise: 1000000,
      },
      pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest.spyOn(goalsApi, "getGoalByIdApi").mockResolvedValue({
      goal: sampleGoal,
      recentContributions: [],
    });
    jest.spyOn(goalsApi, "getGoalProgressApi").mockResolvedValue({
      goalId: "g1",
      name: "Emergency Fund",
      targetAmount: 50000,
      targetPaise: 5000000,
      savedAmount: 10000,
      savedPaise: 1000000,
      remainingAmount: 40000,
      remainingPaise: 4000000,
      progressPercent: 20,
      monthlyContribution: 5000,
      estimatedMonthsLeft: 8,
      status: "active",
      allocationCount: 1,
    });
    jest.spyOn(goalsApi, "getGoalContributionsApi").mockResolvedValue({
      goalId: "g1",
      items: [
        {
          _id: "c1",
          goalId: "g1",
          accountId: "a1",
          direction: "allocate",
          amount: 10000,
          amountPaise: 1000000,
          createdAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      pagination: {
        page: 1,
        limit: 15,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    });
    jest.spyOn(goalsApi, "createGoalContributionApi").mockResolvedValue({
      goal: { ...sampleGoal, savedAmount: 15000, savedPaise: 1500000 },
      contribution: {
        _id: "c2",
        goalId: "g1",
        accountId: "a1",
        direction: "allocate",
        amount: 5000,
        amountPaise: 500000,
        createdAt: "2026-12-02T00:00:00.000Z",
      },
    });
    jest.spyOn(goalsApi, "updateGoalStatusApi").mockResolvedValue({
      ...sampleGoal,
      status: "completed",
    });
    jest.spyOn(goalsApi, "deleteGoalApi").mockResolvedValue(undefined);
    jest
      .spyOn(useAccountsStore.getState(), "fetchAccounts")
      .mockResolvedValue([]);
    jest
      .spyOn(useAccountsStore.getState(), "fetchAccountsSummary")
      .mockResolvedValue(null);

    await useGoalsStore.getState().fetchGoals();
    await useGoalsStore.getState().fetchGoalDetailsBundle("g1");
    await useGoalsStore.getState().contributeToGoal("g1", {
      accountId: "a1",
      amount: 5000,
      direction: "allocate",
    });
    await useGoalsStore
      .getState()
      .updateGoalStatus("g1", { status: "completed" });
    await useGoalsStore.getState().deleteGoal("g1");

    expect(useGoalsStore.getState().selectedGoalId).toBeNull();
  });
});
