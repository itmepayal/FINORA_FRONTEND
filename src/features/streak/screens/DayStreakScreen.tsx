import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Flame,
  Plus,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  ProgressBar,
  Screen,
  Title,
} from "../../../components/ui";
import { SectionHeader } from "../../../components/ui/index";
import { useTransactions } from "../../../store/transactions";
import { getAuthSession } from "../../auth/services/authSession.service";
import { fetchMyStreak } from "../../../services/streakApi.service";
import {
  colors,
  fontFamily,
  gradients,
  radius,
  spacing,
  typography,
} from "../../../theme";
import {
  styles as dashStyles,
  SummaryCard,
} from "../../dashboard/dashboardParts";
import { styles as sharedStyles } from "../../../components/shared/ManagementScreenShared";
import { DayStreakSkeleton } from "../components/DayStreakSkeleton";
import {
  computeStreakSummary,
  getLast7Days,
  getMonthCalendar,
  toLocalDateKey,
  type CalendarDayStatus,
} from "../utils/streakCalculator";

const WEEK_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function statusCellStyle(status: CalendarDayStatus) {
  if (status === "completed") return localStyles.weekCellCompleted;
  if (status === "pending") return localStyles.weekCellPending;
  if (status === "missed") return localStyles.weekCellMissed;
  return localStyles.weekCellFuture;
}

export function DayStreakScreen() {
  const transactions = useTransactions((state) => state.transactions);
  const insets = useSafeAreaInsets();
  const mountedRef = useRef(true);

  const [viewMode, setViewMode] = useState<"7D" | "MONTH">("7D");
  const [todayDate, setTodayDate] = useState(() => new Date());
  const [serverDates, setServerDates] = useState<string[]>([]);
  const [serverLongest, setServerLongest] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadRemoteStreak = useCallback(async (isRefresh = false) => {
    setLoadError(null);
    const session = await getAuthSession();
    if (session.status !== "authenticated") {
      if (mountedRef.current) {
        setInitialLoading(false);
        setRefreshing(false);
      }
      return;
    }
    if (mountedRef.current) {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
    }
    try {
      const remote = await fetchMyStreak();
      if (mountedRef.current) {
        setServerDates(remote.activeDates || []);
        setServerLongest(remote.longestStreak || 0);
      }
    } catch (err) {
      if (mountedRef.current && !isRefresh && transactions.length === 0 && serverDates.length === 0) {
        setLoadError(
          err instanceof Error ? err.message : "Could not load your streak data.",
        );
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
        setInitialLoading(false);
      }
    }
  }, [serverDates.length, transactions.length]);

  useEffect(() => {
    mountedRef.current = true;
    void loadRemoteStreak(false);

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setTodayDate(new Date());
        void loadRemoteStreak(true);
      }
    });

    return () => {
      mountedRef.current = false;
      sub.remove();
    };
  }, [loadRemoteStreak]);

  const summary = useMemo(() => {
    const localDates = transactions.map((tx) =>
      toLocalDateKey(new Date(tx.date)),
    );
    return computeStreakSummary(
      [...localDates, ...serverDates],
      todayDate,
      serverLongest,
    );
  }, [transactions, serverDates, todayDate, serverLongest]);

  const last7Days = useMemo(
    () => getLast7Days(summary.activeDates, todayDate),
    [summary.activeDates, todayDate],
  );

  const monthWeeks = useMemo(() => {
    const cells = getMonthCalendar(summary.activeDates, todayDate);
    const weeks: (typeof cells)[] = [];
    for (let i = 0; i < cells.length; i += 7) {
      const slice = cells.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      weeks.push(slice);
    }
    return weeks;
  }, [summary.activeDates, todayDate]);

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadRemoteStreak(true)}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Title title="Day streak" back fallback="/(tabs)" />

      {initialLoading ? (
        <DayStreakSkeleton />
      ) : loadError ? (
        <Card style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl }}>
          <Text style={dashStyles.sectionTitle}>Streak unavailable</Text>
          <Text style={[dashStyles.subtle, { textAlign: "center" }]}>{loadError}</Text>
          <View style={{ width: "100%", marginTop: spacing.xs }}>
            <Action title="Retry" onPress={() => void loadRemoteStreak(false)} />
          </View>
        </Card>
      ) : (
        <>

      <Card gradient={gradients.balanceCard} style={dashStyles.balanceCard}>
        <View style={dashStyles.row}>
          <Text style={dashStyles.label}>Current streak</Text>
          <View style={localStyles.statusRow}>
            <CheckCircle2
              size={14}
              color={summary.todayCompleted ? colors.primary : colors.warning}
            />
            <Text style={localStyles.statusLabel}>
              {loading
                ? "Syncing…"
                : summary.todayCompleted
                  ? "Completed today"
                  : "Pending today"}
            </Text>
          </View>
        </View>

        <Text numberOfLines={1} adjustsFontSizeToFit style={dashStyles.balance}>
          {summary.currentStreak} {summary.currentStreak === 1 ? "Day" : "Days"}
        </Text>

        <View style={dashStyles.divider} />

        <View style={dashStyles.row}>
          <Text style={dashStyles.label}>Next milestone</Text>
          <Text style={dashStyles.safeAmount}>
            {summary.nextMilestone} days
          </Text>
        </View>
      </Card>

      <View style={dashStyles.summaryRow}>
        <SummaryCard
          label="Longest streak"
          value={`${summary.longestStreak}d`}
          color={colors.primary}
          icon={Flame}
        />
        <SummaryCard
          label="Active days"
          value={`${summary.totalActiveDays}d`}
          color={colors.text}
          icon={CalendarDays}
        />
      </View>

      <Card style={dashStyles.chartCard}>
        <View style={dashStyles.row}>
          <View style={dashStyles.flex}>
            <Text style={dashStyles.sectionTitle}>Activity calendar</Text>
            <Text style={dashStyles.subtle}>
              {todayDate.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </Text>
          </View>
        </View>

        {viewMode === "7D" ? (
          <View style={localStyles.weekRow}>
            {last7Days.map((day) => (
              <View key={day.key} style={localStyles.weekCol}>
                <Text style={dashStyles.axisLabel}>{day.label}</Text>
                <View
                  style={[localStyles.weekCell, statusCellStyle(day.status)]}
                >
                  <Text
                    style={[
                      localStyles.weekNum,
                      day.status === "completed" && {
                        color: colors.onPrimary,
                        fontFamily: fontFamily.semiBold,
                      },
                      day.status === "future" && { opacity: 0.45 },
                    ]}
                  >
                    {day.dayNumber}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={localStyles.monthGrid}>
            <View style={localStyles.monthRow}>
              {WEEK_HEADERS.map((w) => (
                <View key={w} style={localStyles.monthCell}>
                  <Text style={dashStyles.axisLabel}>{w}</Text>
                </View>
              ))}
            </View>
            {monthWeeks.map((week, wIdx) => (
              <View key={`week-${wIdx}`} style={localStyles.monthRow}>
                {week.map((cell, cIdx) =>
                  cell ? (
                    <View key={cell.key} style={localStyles.monthCell}>
                      <View
                        style={[
                          localStyles.monthDot,
                          statusCellStyle(cell.status),
                        ]}
                      >
                        <Text
                          style={[
                            sharedStyles.dayText,
                            cell.status === "completed" && {
                              color: colors.onPrimary,
                              fontFamily: fontFamily.semiBold,
                            },
                            cell.status === "future" && { opacity: 0.45 },
                          ]}
                        >
                          {cell.day}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View
                      key={`empty-${wIdx}-${cIdx}`}
                      style={localStyles.monthCell}
                    />
                  ),
                )}
              </View>
            ))}
          </View>
        )}

        <View style={localStyles.legendRow}>
          <View style={localStyles.legendItem}>
            <View
              style={[
                localStyles.legendDot,
                { backgroundColor: colors.primary },
              ]}
            />
            <Text style={dashStyles.axisLabel}>Completed</Text>
          </View>
          <View style={localStyles.legendItem}>
            <View
              style={[
                localStyles.legendDot,
                {
                  borderWidth: 1.5,
                  borderColor: colors.primary,
                  backgroundColor: "transparent",
                },
              ]}
            />
            <Text style={dashStyles.axisLabel}>Pending</Text>
          </View>
          <View style={localStyles.legendItem}>
            <View
              style={[
                localStyles.legendDot,
                { backgroundColor: colors.expenseCard },
              ]}
            />
            <Text style={dashStyles.axisLabel}>Missed</Text>
          </View>
        </View>

        <View style={dashStyles.segment}>
          {(["7D", "MONTH"] as const).map((item) => {
            const active = viewMode === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setViewMode(item)}
                style={[
                  dashStyles.segmentItem,
                  active && dashStyles.segmentActive,
                ]}
              >
                <Text
                  style={[
                    dashStyles.segmentText,
                    active && dashStyles.segmentTextActive,
                  ]}
                >
                  {item === "7D" ? "Last 7 days" : "This month"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionHeader title="Milestones" />

      <Card style={localStyles.milestoneCard}>
        {summary.milestones.map((m, idx) => (
          <View
            key={m.days}
            style={[
              localStyles.milestoneRow,
              idx === summary.milestones.length - 1 && {
                borderBottomWidth: 0,
                paddingBottom: 0,
              },
            ]}
          >
            <View style={dashStyles.row}>
              <View style={localStyles.milestoneLabelRow}>
                <Award
                  size={16}
                  color={m.achieved ? colors.primary : colors.textMuted}
                />
                <Text style={dashStyles.greeting}>{m.days}-day streak</Text>
              </View>
              <Text style={m.achieved ? dashStyles.link : dashStyles.subtle}>
                {m.achieved
                  ? "Achieved"
                  : `${Math.min(summary.currentStreak, m.days)}/${m.days}`}
              </Text>
            </View>
            <ProgressBar value={m.progress} />
          </View>
        ))}
      </Card>

      <View style={{ paddingBottom: Math.max(insets.bottom, spacing.md) }}>
        <Action
          title="Add transaction"
          icon={<Plus size={18} color={colors.onPrimary} />}
          onPress={() => router.push("/screens/quick-add" as never)}
        />
      </View>
        </>
      )}
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusLabel: {
    color: colors.onboarding.text,
    ...typography.caption,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  weekCol: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  weekCell: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  weekCellCompleted: {
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  weekCellPending: {
    backgroundColor: colors.cardElevated,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  weekCellMissed: {
    backgroundColor: colors.expenseCard,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  weekCellFuture: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  weekNum: {
    color: colors.textSecondary,
    ...typography.caption,
  },
  monthGrid: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  monthCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  monthDot: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    paddingTop: spacing.xs,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  milestoneCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  milestoneRow: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  milestoneLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
});
