export const MILESTONE_TARGETS = [3, 7, 14, 30, 60, 100] as const;

export interface StreakMilestone {
  days: number;
  achieved: boolean;
  progress: number;
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  todayCompleted: boolean;
  todayKey: string;
  todayActivityCount: number;
  totalActiveDays: number;
  activeDates: string[];
  nextMilestone: number;
  milestones: StreakMilestone[];
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToLocalKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return toLocalDateKey(dt);
}

export function computeStreakSummary(
  rawDates: string[],
  now: Date = new Date(),
  storedLongest = 0,
): StreakSummary {
  const todayKey = toLocalDateKey(now);
  const validDates = rawDates.filter(
    (k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k <= todayKey,
  );
  const todayActivityCount = validDates.filter((k) => k === todayKey).length;
  const uniqueSorted = Array.from(new Set(validDates)).sort();
  const dateSet = new Set(uniqueSorted);

  const todayCompleted = dateSet.has(todayKey);
  const yesterdayKey = addDaysToLocalKey(todayKey, -1);

  let currentStreak = 0;
  let cursor = todayCompleted
    ? todayKey
    : dateSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToLocalKey(cursor, -1);
  }

  let computedLongest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of uniqueSorted) {
    if (prev && addDaysToLocalKey(prev, 1) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > computedLongest) computedLongest = run;
    prev = key;
  }

  const longestStreak = Math.max(computedLongest, storedLongest, currentStreak);
  const nextMilestone =
    MILESTONE_TARGETS.find((t) => t > currentStreak) ??
    MILESTONE_TARGETS[MILESTONE_TARGETS.length - 1];

  const milestones: StreakMilestone[] = MILESTONE_TARGETS.map((days) => ({
    days,
    achieved: longestStreak >= days,
    progress: Math.min(1, currentStreak / days),
  }));

  return {
    currentStreak,
    longestStreak,
    todayCompleted,
    todayKey,
    todayActivityCount,
    totalActiveDays: uniqueSorted.length,
    activeDates: uniqueSorted,
    nextMilestone,
    milestones,
  };
}

export type CalendarDayStatus = "completed" | "pending" | "missed" | "future";

export function getCalendarDayStatus(
  dateKey: string,
  todayKey: string,
  activeSet: Set<string>,
): CalendarDayStatus {
  if (dateKey > todayKey) return "future";
  if (activeSet.has(dateKey)) return "completed";
  if (dateKey === todayKey) return "pending";
  return "missed";
}

export function getLast7Days(activeDates: string[], now: Date = new Date()) {
  const set = new Set(activeDates);
  const todayKey = toLocalDateKey(now);
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDaysToLocalKey(todayKey, i - 6);
    const [y, m, d] = key.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const status = getCalendarDayStatus(key, todayKey, set);
    return {
      key,
      label: dt.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2),
      dayNumber: d,
      active: status === "completed",
      status,
      isToday: key === todayKey,
    };
  });
}

export function getMonthCalendar(activeDates: string[], now: Date = new Date()) {
  const set = new Set(activeDates);
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toLocalDateKey(now);

  const cells: ({
    key: string;
    day: number;
    active: boolean;
    status: CalendarDayStatus;
    isToday: boolean;
  } | null)[] = [];

  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const status = getCalendarDayStatus(key, todayKey, set);
    cells.push({
      key,
      day,
      active: status === "completed",
      status,
      isToday: key === todayKey,
    });
  }
  return cells;
}
