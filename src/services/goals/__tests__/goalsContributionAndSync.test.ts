import { useGoalsStore } from "../../../store/goals/goals.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import * as goalsApi from "../goals.api";
import type { BackendGoal } from "../goals.types";

describe("Goals Store — Idempotency & Delete Contribution Synchronization", () => {
  const sampleGoal: BackendGoal = {
    _id: "g1",
    userId: "u1",
    name: "Laptop",
    targetAmount: 10000,
    targetPaise: 1000000,
    savedAmount: 5000,
    savedPaise: 500000,
    remainingAmount: 5000,
    remainingPaise: 500000,
    progressPercent: 50,
    currency: "INR",
    monthlyContribution: null,
    monthlyRequired: 2500,
    monthlyRequiredPaise: 250000,
    isOverdue: false,
    estimatedMonthsLeft: null,
    targetDate: "2027-02-15T00:00:00.000Z",
    icon: "target",
    status: "active",
    completedAt: null,
    archivedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };

  beforeEach(() => {
    jest.restoreAllMocks();
    useGoalsStore.getState().resetStore();
  });

  it("deleteContribution voids contribution and refreshes goals, accounts, and dashboard", async () => {
    const deleteSpy = jest
      .spyOn(goalsApi, "deleteGoalContributionApi")
      .mockResolvedValue({ goal: sampleGoal, deletedContributionId: "c1" });
    const fetchGoalsSpy = jest
      .spyOn(goalsApi, "getGoalsApi")
      .mockResolvedValue({
        items: [sampleGoal],
        summary: {
          totalGoals: 1,
          activeCount: 1,
          completedCount: 0,
          archivedCount: 0,
          totalTargetAmount: 10000,
          totalTargetPaise: 1000000,
          totalSavedAmount: 5000,
          totalSavedPaise: 500000,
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
    const accSpy = jest
      .spyOn(useAccountsStore.getState(), "fetchAccounts")
      .mockResolvedValue([]);
    const dashSpy = jest
      .spyOn(useDashboardStore.getState(), "fetchOverview")
      .mockResolvedValue(null);

    await useGoalsStore.getState().deleteContribution("g1", "c1");

    expect(deleteSpy).toHaveBeenCalledWith("g1", "c1");
    expect(fetchGoalsSpy).toHaveBeenCalledTimes(1);
    expect(accSpy).toHaveBeenCalledTimes(1);
    expect(dashSpy).toHaveBeenCalledTimes(1);
  });
});
