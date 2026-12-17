import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  Bell,
  CalendarClock,
  ChevronRight,
  Info,
  PiggyBank,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { UserAvatar } from "../../../components/UserAvatar";
import { Action, Card, EmptyState, RowLink, Screen, SectionHeader } from "../../../components/ui/index";
import { Sheet } from "../../../components/shared/FeatureScreenShared";
import {
  getAuthSession,
  getCachedUser,
  subscribeCachedUserChange,
  type CachedAuthUser,
} from "../../auth/services/authSession.service";
import {
  formatCurrency,
  fromPaise,
  getFinancialTotals,
  getMonthTransactions,
  reconcileAccountsWithTotals,
  toPaise,
  useTransactions,
  type Transaction,
} from "../../../store/transactions";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useBudgetStore } from "../../../store/budgets/budget.store";
import { formatBudgetMetrics } from "../../budgets/utils/budgetHelpers";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import { colors, gradients } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import {
  dayLabel,
  getSpendingSeries,
  resolveDashboardRecentTransactions,
  sumExpenses,
  type Range,
} from "../dashboardUtils";
import { styles, SummaryCard } from "../dashboardParts";
import { RecentTransactionsCard } from "../components/RecentTransactionsCard";
import { SpendingChartCard } from "../components/SpendingChartCard";
import { DashboardStreakWidget } from "../../streak/components/DashboardStreakWidget";

export function HomeScreen() {
  const transactions = useTransactions((state) => state.transactions);
  const openingBalance = useTransactions((state) => state.openingBalance);
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const [range, setRange] = useState<Range>("1M");
  const [safeToSpendModalVisible, setSafeToSpendModalVisible] = useState(false);
  const [cachedUser, setCachedUser] = useState<CachedAuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const now = useMemo(() => new Date(), []);

  const apiTransactions = useTransactionStore((state) => state.transactions);
  const apiSummary = useTransactionStore((state) => state.transactionSummary);
  const isLoadingTx = useTransactionStore((state) => state.isLoading);
  const apiBalance = useTransactionStore((state) => state.totalAccountBalance);
  const apiAccounts = useTransactionStore((state) => state.accounts);
  const storeAccounts = useAccountsStore((state) => state.accounts);
  const storeTotalBalance = useAccountsStore((state) => state.totalBalance);
  const budgetSummary = useBudgetStore((state) => state.summary);
  const fetchBudgetSummary = useBudgetStore((state) => state.fetchBudgetSummary);
  const fetchBudgetAlerts = useBudgetStore((state) => state.fetchBudgetAlerts);
  const fetchAccounts = useAccountsStore((state) => state.fetchAccounts);

  const overview = useDashboardStore((state) => state.overview);
  const cashflow = useDashboardStore((state) => state.cashflow);
  const isLoadingOverview = useDashboardStore((state) => state.isLoadingOverview);
  const isRefreshingDashboard = useDashboardStore((state) => state.isRefreshing);
  const overviewError = useDashboardStore((state) => state.overviewError);
  const cashflowError = useDashboardStore((state) => state.cashflowError);
  const fetchOverview = useDashboardStore((state) => state.fetchOverview);
  const fetchCashflow = useDashboardStore((state) => state.fetchCashflow);
  const refreshDashboard = useDashboardStore((state) => state.refreshDashboard);
  const fetchTransactions = useTransactionStore((state) => state.fetchTransactions);
  const fetchTransactionSummary = useTransactionStore((state) => state.fetchTransactionSummary);
  const syncReferenceData = useTransactionStore((state) => state.syncReferenceData);

  useEffect(() => {
    void getCachedUser().then((u) => {
      if (u) setCachedUser(u);
    });
    return subscribeCachedUserChange((u) => setCachedUser(u));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const session = await getAuthSession();
        if (!active) return;
        const authed = session.status === "authenticated";
        setIsAuthenticated(authed);
        if (authed) {
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).toISOString();
          const monthEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();
          await Promise.all([
            fetchOverview({ recentLimit: 4, upcomingDays: 7 }).catch(() => undefined),
            fetchCashflow(range).catch(() => undefined),
            fetchAccounts().catch(() => undefined),
            syncReferenceData().catch(() => undefined),
            fetchTransactionSummary({ startDate: monthStart, endDate: monthEnd }),
            fetchTransactions({ reset: true, limit: 20 }),
            fetchBudgetSummary().catch(() => undefined),
            fetchBudgetAlerts().catch(() => undefined),
          ]);
        }
      })();
      return () => {
        active = false;
      };
    }, [fetchAccounts, fetchBudgetAlerts, fetchBudgetSummary, fetchCashflow, fetchOverview, fetchTransactionSummary, fetchTransactions, now, range, syncReferenceData]),
  );

  const activeTransactions = isAuthenticated ? apiTransactions : transactions;
  const effectiveOpeningBalance = useMemo(() => {
    if (!isAuthenticated) return openingBalance;
    return fromPaise(
      storeAccounts.reduce(
        (sum, acc) => sum + toPaise(acc.openingBalance ?? 0),
        0,
      ),
    );
  }, [isAuthenticated, openingBalance, storeAccounts]);

  const totals = useMemo(() => {
    const computed = getFinancialTotals(activeTransactions, effectiveOpeningBalance, now);
    const actualIncome =
      isAuthenticated && overview
        ? overview.cashflow.totalIncome
        : isAuthenticated && apiSummary
          ? apiSummary.totalIncome
          : computed.income;
    const actualExpenses =
      isAuthenticated && overview
        ? overview.cashflow.totalExpense
        : isAuthenticated && apiSummary
          ? apiSummary.totalExpense
          : computed.expenses;
    const availableFunds = fromPaise(toPaise(effectiveOpeningBalance) + toPaise(actualIncome));

    if (isAuthenticated) {
      if (overview) {
        return {
          ...computed,
          balance: overview.accounts.totalBalance,
          income: actualIncome,
          availableFunds,
          expenses: actualExpenses,
        };
      }
      if (storeAccounts.length > 0) {
        reconcileAccountsWithTotals(storeAccounts, activeTransactions, effectiveOpeningBalance, now);
        return {
          ...computed,
          balance: storeTotalBalance,
          income: actualIncome,
          availableFunds,
          expenses: actualExpenses,
        };
      }
      if (apiAccounts.length > 0) {
        return {
          ...computed,
          balance: apiBalance,
          income: actualIncome,
          availableFunds,
          expenses: actualExpenses,
        };
      }
      return {
        ...computed,
        income: actualIncome,
        availableFunds,
        expenses: actualExpenses,
      };
    }
    reconcileAccountsWithTotals(
      useTransactions.getState().accounts,
      transactions,
      openingBalance,
      now,
    );
    return computed;
  }, [
    activeTransactions,
    apiAccounts.length,
    apiBalance,
    apiSummary,
    effectiveOpeningBalance,
    isAuthenticated,
    now,
    openingBalance,
    overview,
    storeAccounts,
    storeTotalBalance,
    transactions,
  ]);
  const monthSpent = useMemo(() => sumExpenses(getMonthTransactions(activeTransactions, now), () => true), [activeTransactions, now]);

  const recent: Transaction[] = useMemo(
    () =>
      resolveDashboardRecentTransactions({
        isAuthenticated,
        overview,
        activeTransactions,
      }),
    [activeTransactions, isAuthenticated, overview],
  );

  const series = useMemo(() => {
    if (isAuthenticated && cashflow && cashflow.range === range) {
      const vals = cashflow.series.map((b) => b.expense);
      return {
        values: vals.length > 0 ? vals : [0],
        start: dayLabel(new Date(cashflow.startDate)),
        end: dayLabel(new Date(cashflow.endDate)),
      };
    }
    return getSpendingSeries(activeTransactions, range, now);
  }, [activeTransactions, cashflow, isAuthenticated, now, range]);

  const isInitialLoading =
    isAuthenticated &&
    !overview &&
    (isLoadingOverview || (isLoadingTx && apiTransactions.length === 0 && !apiSummary));
  const isOverviewUnavailable =
    isAuthenticated && Boolean(overviewError) && !overview;
  const showAmounts = !hideBalance;
  const money = (amount: number) =>
    isInitialLoading || isOverviewUnavailable
      ? "—"
      : formatFinancialAmount(amount, hideBalance, formatCurrency);

  const handleRangeChange = (nextRange: Range) => {
    setRange(nextRange);
    if (isAuthenticated) {
      void fetchCashflow(nextRange);
    }
  };
  const rangeTotal = series.values.reduce((sum, value) => sum + value, 0);
  const profileName = (cachedUser?.displayName || cachedUser?.name || "").trim();
  const greetingText = profileName ? `Hello, ${profileName}` : "Welcome to Finora";
  const safeToSpendToday =
    isAuthenticated && overview
      ? overview.cashflow.safeToSpendToday
      : Math.max(0, fromPaise(toPaise(totals.balance) - toPaise(totals.expenses)));

  return (
    <Screen
      refreshControl={
        isAuthenticated ? (
          <RefreshControl
            refreshing={isRefreshingDashboard}
            onRefresh={() =>
              void refreshDashboard({ recentLimit: 4, upcomingDays: 7 })
            }
            tintColor={colors.primary}
          />
        ) : undefined
      }
    >
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open profile" hitSlop={8} onPress={() => router.push("/screens/profile" as never)} style={({ pressed }) => [pressed && styles.pressed]}>
          <UserAvatar
            uri={cachedUser?.avatarUrl}
            name={profileName || "Finora"}
            size={44}
            textStyle={{ fontSize: 14 }}
          />
        </Pressable>
        <View style={styles.flex}>
          <Text numberOfLines={1} style={styles.greeting}>{greetingText}</Text>
          <Text style={styles.subtle}>{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Notifications" hitSlop={8} onPress={() => router.push("/screens/notifications" as never)} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
          <Bell size={20} color={colors.text} />
          {isAuthenticated && (overview?.unreadNotificationsCount ?? 0) > 0 ? (
            <View
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: colors.expense,
              }}
            />
          ) : null}
        </Pressable>
      </View>

      <Card gradient={gradients.balanceCard} style={styles.balanceCard}>
        <Text style={styles.label}>Total balance</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.balance}>{money(totals.balance)}</Text>
        {isAuthenticated &&
        overview &&
        (overview.accounts.totalReservedPaise ?? 0) > 0 ? (
          <Text style={styles.label}>
            Available {money(overview.accounts.totalAvailableBalance ?? overview.accounts.totalBalance)} · Goal reserved {money(overview.accounts.totalReserved ?? 0)}
          </Text>
        ) : null}
        {isAuthenticated &&
        overview?.accounts.balancesByCurrency &&
        overview.accounts.balancesByCurrency.length > 1 ? (
          <Text style={styles.label}>
            {overview.accounts.balancesByCurrency
              .map((entry) => `${entry.currency} ${entry.totalBalance.toLocaleString("en-IN")}`)
              .join(" · ")}
          </Text>
        ) : null}
        <View style={styles.divider} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="How is safe to spend today calculated"
          onPress={() => setSafeToSpendModalVisible(true)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={styles.label}>Safe to spend today</Text>
            <Info size={14} color="rgba(255,255,255,0.75)" />
          </View>
          <Text style={styles.safeAmount}>{money(safeToSpendToday)}</Text>
        </Pressable>
      </Card>

      {isOverviewUnavailable ? (
        <Card>
          <EmptyState
            title="Unable to load dashboard"
            detail={overviewError ?? "Please check your connection and try again."}
          />
          <Action
            title="Retry"
            onPress={() =>
              void refreshDashboard({ recentLimit: 4, upcomingDays: 7 })
            }
          />
        </Card>
      ) : null}

      {isAuthenticated && overview && overview.accounts.accountCount === 0 ? (
        <Card>
          <EmptyState
            title="Add your first account"
            detail="Set up a bank, wallet, or cash account with its current opening balance."
          />
          <Action
            title="Add account"
            onPress={() => router.push("/(tabs)/accounts" as never)}
          />
        </Card>
      ) : null}

      <View style={styles.summaryRow}>
        <SummaryCard label="Income" value={money(totals.income)} color={colors.income} icon={TrendingUp} />
        <SummaryCard label="Expenses" value={money(totals.expenses)} color={colors.expense} icon={TrendingDown} />
      </View>

      {isAuthenticated && cashflowError && !cashflow ? (
        <Card>
          <EmptyState
            title="Unable to load cashflow"
            detail={cashflowError}
          />
          <Action
            title="Retry"
            onPress={() => void fetchCashflow(range, true)}
          />
        </Card>
      ) : (
        <SpendingChartCard
          range={range}
          onRangeChange={handleRangeChange}
          series={series}
          rangeTotalFormatted={money(rangeTotal)}
        />
      )}

      <SectionHeader
        title="Recent transactions"
        actionLabel="See all"
        onActionPress={() => router.push("/screens/activity" as never)}
      />

      <RecentTransactionsCard
        recent={recent}
        showAmounts={showAmounts}
        formatMoney={money}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/screens/budget" as never)}
        style={({ pressed }) => [styles.budgetCard, pressed && styles.pressed]}
      >
        <View style={styles.budgetIcon}>
          <PiggyBank size={20} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.greeting}>Budget planner</Text>
          <Text style={styles.subtle}>
            {isAuthenticated && (budgetSummary || overview?.budgets) && (budgetSummary?.totalBudgets ?? overview?.budgets.totalBudgets ?? 0) > 0
              ? (() => {
                  const m = formatBudgetMetrics({
                    limitAmount: budgetSummary?.totalBudgetAmount ?? overview?.budgets.totalBudgetAmount ?? 0,
                    spentAmount: budgetSummary?.totalSpentAmount ?? overview?.budgets.totalSpentAmount ?? 0,
                    remainingAmount: budgetSummary?.totalRemainingAmount,
                    utilizationPercent: budgetSummary?.overallUtilizationPercent ?? overview?.budgets.overallUtilizationPercent,
                  });
                  const alertCount =
                    (budgetSummary?.approachingBudgets ?? overview?.budgets.approachingBudgets ?? 0) +
                    (budgetSummary?.exceededBudgets ?? overview?.budgets.exceededBudgets ?? 0);
                  return `${money(m.spent)} of ${money(m.limit)}${alertCount > 0 ? ` · ${alertCount} ${alertCount === 1 ? "alert" : "alerts"}` : ""}`;
                })()
              : `${money(monthSpent)} spent this month`}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.primary} />
      </Pressable>

      {isAuthenticated && overview ? (
        <Card>
          <RowLink
            title="Accounts"
            subtitle={
              overview.accounts.accountCount > 0
                ? `${overview.accounts.accountCount} linked · Net worth ${money(overview.accounts.netWorth)}`
                : "Add your first account"
            }
            value={money(overview.accounts.totalBalance)}
            icon={<TrendingUp size={18} color={colors.primary} />}
            onPress={() => router.push("/(tabs)/accounts" as never)}
          />
          <RowLink
            title="Savings goals"
            subtitle={
              overview.goals.totalGoals > 0
                ? `${overview.goals.activeCount} active · ${overview.goals.overallProgressPercent}% overall`
                : "Create your first savings goal"
            }
            value={money(overview.goals.totalSavedAmount)}
            icon={<Target size={18} color={colors.primary} />}
            onPress={() => router.push("/screens/savings-goals" as never)}
          />
          <RowLink
            title="Upcoming bills"
            subtitle={
              overview.upcomingBills.count > 0
                ? `${overview.upcomingBills.count} due soon${overview.upcomingBills.overdueCount > 0 ? ` · ${overview.upcomingBills.overdueCount} overdue` : ""}`
                : "No bills due in the next 7 days"
            }
            value={money(overview.upcomingBills.totalAmount)}
            icon={<CalendarClock size={18} color={colors.warning} />}
            last={overview.spendingBreakdown.length === 0}
            onPress={() => {
              const firstBillId = overview.upcomingBills.items[0]?._id;
              router.push(
                (firstBillId
                  ? `/screens/bills?tab=Upcoming&billId=${encodeURIComponent(firstBillId)}`
                  : "/screens/bills?tab=Upcoming") as never,
              );
            }}
          />
          {overview.spendingBreakdown.length > 0 ? (
            <RowLink
              title="Top spending"
              subtitle={overview.spendingBreakdown
                .slice(0, 2)
                .map((c) => `${c.name} (${c.percentage}%)`)
                .join(" · ")}
              value={money(overview.spendingBreakdown[0].amount)}
              icon={<TrendingDown size={18} color={colors.expense} />}
              last
              onPress={() => router.push("/(tabs)/insights" as never)}
            />
          ) : null}
        </Card>
      ) : null}

      <DashboardStreakWidget />

      <Sheet
        visible={safeToSpendModalVisible}
        title="How is Safe to Spend calculated?"
        onClose={() => setSafeToSpendModalVisible(false)}
      >
        {overview?.cashflow.safeToSpendBreakdown ? (
          <View style={{ gap: 10 }}>
            <View style={styles.row}>
              <Text style={styles.subtle}>Available balance</Text>
              <Text style={styles.sectionTitle}>
                {money(overview.cashflow.safeToSpendBreakdown.availableBalance)}
              </Text>
            </View>
            {(overview.cashflow.safeToSpendBreakdown.overdueUnpaidBills ?? 0) > 0 ? (
              <View style={styles.row}>
                <Text style={styles.subtle}>− Overdue unpaid bills</Text>
                <Text style={styles.sectionTitle}>
                  {money(overview.cashflow.safeToSpendBreakdown.overdueUnpaidBills ?? 0)}
                </Text>
              </View>
            ) : null}
            <View style={styles.row}>
              <Text style={styles.subtle}>− Upcoming bills this month</Text>
              <Text style={styles.sectionTitle}>
                {money(overview.cashflow.safeToSpendBreakdown.upcomingBillsDueThisMonth)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.subtle}>
                − Minimum buffer (
                {overview.cashflow.safeToSpendBreakdown.isCustomBuffer
                  ? "Custom"
                  : "10% of income"}
                )
              </Text>
              <Text style={styles.sectionTitle}>
                {money(overview.cashflow.safeToSpendBreakdown.minBuffer)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.subtle}>÷ Remaining days in month</Text>
              <Text style={styles.sectionTitle}>
                {overview.cashflow.safeToSpendBreakdown.remainingDaysInMonth} days
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.sectionTitle}>Safe to spend today</Text>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                {money(overview.cashflow.safeToSpendBreakdown.safeToSpendToday)}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={styles.subtle}>
            Calculated from your available balance minus upcoming monthly bills and your safety buffer, divided by the remaining days in the month.
          </Text>
        )}
        <Action title="Got it" onPress={() => setSafeToSpendModalVisible(false)} />
      </Sheet>
    </Screen>
  );
}
