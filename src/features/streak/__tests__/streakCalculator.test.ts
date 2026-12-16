import {
  computeStreakSummary,
  getLast7Days,
  getMonthCalendar,
  toLocalDateKey,
} from "../utils/streakCalculator";

describe("Finora Day Streak Calculator", () => {
  it("handles first activity and deduplicates multiple activities on the same day", () => {
    const now = new Date(2026, 11, 15, 14, 0, 0);
    const summary = computeStreakSummary(["2026-12-15", "2026-12-15", "2026-12-15"], now);
    expect(summary.currentStreak).toBe(1);
    expect(summary.longestStreak).toBe(1);
    expect(summary.todayCompleted).toBe(true);
    expect(summary.todayActivityCount).toBe(3);
    expect(summary.totalActiveDays).toBe(1);
  });

  it("calculates consecutive days across month boundary and preserves streak if yesterday active", () => {
    const now = new Date(2026, 11, 2, 10, 0, 0); // Dec 2
    const summary = computeStreakSummary(["2026-11-29", "2026-11-30", "2026-12-01"], now);
    expect(summary.currentStreak).toBe(3);
    expect(summary.todayCompleted).toBe(false);
    expect(summary.nextMilestone).toBe(7);
  });

  it("resets current streak after a missed day while keeping longestStreak", () => {
    const now = new Date(2026, 11, 15, 10, 0, 0);
    const summary = computeStreakSummary(
      ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-13"],
      now,
    );
    expect(summary.currentStreak).toBe(0);
    expect(summary.longestStreak).toBe(4);
    expect(summary.milestones.find((m) => m.days === 3)?.achieved).toBe(true);
  });

  it("builds 7-day strip and monthly calendar with completed, pending, missed, and future statuses", () => {
    const now = new Date(2026, 11, 15, 10, 0, 0);
    const last7 = getLast7Days(["2026-12-14"], now);
    expect(last7).toHaveLength(7);
    expect(last7[5].status).toBe("completed");
    expect(last7[6].isToday).toBe(true);
    expect(last7[6].status).toBe("pending");
    expect(last7[0].status).toBe("missed");

    const month = getMonthCalendar(["2026-12-14"], now);
    const completedCells = month.filter((c) => c && c.status === "completed");
    const pendingCells = month.filter((c) => c && c.status === "pending");
    const futureCells = month.filter((c) => c && c.status === "future");
    expect(completedCells).toHaveLength(1);
    expect(pendingCells).toHaveLength(1);
    expect(futureCells.length).toBeGreaterThan(0);
  });
});
