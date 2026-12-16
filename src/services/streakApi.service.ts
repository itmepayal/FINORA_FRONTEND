import { apiRequest } from "./apiClient";
import type { StreakSummary } from "../features/streak/utils/streakCalculator";

export async function fetchMyStreak(): Promise<StreakSummary> {
  const timezoneOffsetMinutes = new Date().getTimezoneOffset();
  return apiRequest<StreakSummary>(
    `/streaks/me?timezoneOffsetMinutes=${encodeURIComponent(String(timezoneOffsetMinutes))}`,
    { method: "GET" },
  );
}

export async function recordDailyCheckIn(): Promise<StreakSummary> {
  const timezoneOffsetMinutes = new Date().getTimezoneOffset();
  return apiRequest<StreakSummary>("/streaks/check-in", {
    method: "POST",
    body: { timezoneOffsetMinutes },
  });
}
