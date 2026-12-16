import { useCallback, useMemo, useState } from "react";
import { Platform, RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  AlertTriangle,
  CalendarClock,
  FileText,
  HeartPulse,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  Action,
  Card,
  Chip,
  DonutChart,
  EmptyState,
  RowLink,
  Screen,
  Title,
} from "../../../components/ui";
import {
  formatCurrency,
  isValidFinancialTransaction,
  transactionType,
  useTransactions,
} from "../../../store/transactions";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import type { AnalyticsPeriod } from "../../../services/analytics/analytics.types";
import { colors } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { exportExcelCompatibleCsv, exportPdf } from "../../../utils/report-export";
import { insightsStyles as styles } from "../styles/insights.styles";
import { makeBuckets, type Period } from "../utils/insightsBuckets";

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

function mapPeriodToApi(period: Period): AnalyticsPeriod {
  if (period === "Month") return "month";
  if (period === "Year") return "year";
  return "6m";
}

export function InsightsScreen() {
  const transactions = useTransactions((state) => state.transactions);
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) =>
    formatFinancialAmount(amount, hideBalance, formatCurrency);

  const overview = useAnalyticsStore((s) => s.overview);
  const loadingOverview = useAnalyticsStore((s) => s.loadingOverview);
  const errorOverview = useAnalyticsStore((s) => s.errorOverview);
  const fetchOverview = useAnalyticsStore((s) => s.fetchOverview);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState<Period>("6 months");
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);
  const { showMessage, toast } = useFeedback();
  const now = useMemo(() => new Date(), []);

  const loadAnalytics = useCallback(
    async (force = false) => {
      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (authed) {
        await fetchOverview({ period: mapPeriodToApi(period), force });
      }
    },
    [fetchOverview, period],
  );

  useFocusEffect(
    useCallback(() => {
      void loadAnalytics(false);
    }, [loadAnalytics]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAnalytics(true);
    } finally {
      setRefreshing(false);
    }
  };

  // Local fallback calculations (used only when unauthenticated)
  const periodTransactions = useMemo(
    () =>
      transactions.filter((item) => {
        if (!isValidFinancialTransaction(item)) return false;
        const date = new Date(item.date);
        if (date > now) return false;
        if (period === "Month") {
          return (
            date.getFullYear() === now.getFullYear() &&
            date.getMonth() === now.getMonth()
          );
        }
        if (period === "6 months") {
          const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
          return date >= start && date <= now;
        }
        return date.getFullYear() === now.getFullYear() && date <= now;
      }),
    [now, period, transactions],
  );

  const localBuckets = useMemo(
    () => makeBuckets(periodTransactions, period, now),
    [now, period, periodTransactions],
  );
  const localCategoryTotals = useMemo(() => {
    const values = new Map<string, number>();
    periodTransactions.forEach((item) => {
      if (transactionType(item) !== "expense") return;
      const name = item.category === "Bills" ? "Others" : item.category;
      values.set(name, (values.get(name) ?? 0) + Math.abs(item.amount));
    });
    return [...values.entries()].sort((a, b) => b[1] - a[1]);
  }, [periodTransactions]);

  const localIncome = periodTransactions.reduce(
    (sum, item) =>
      sum + (transactionType(item) === "income" ? Math.abs(item.amount) : 0),
    0,
  );
  const localExpenses = periodTransactions.reduce(
    (sum, item) =>
      sum + (transactionType(item) === "expense" ? Math.abs(item.amount) : 0),
    0,
  );

  const buckets = isAuthenticated
    ? (overview?.buckets ?? []).map((b) => ({
        label: b.label,
        income: b.income,
        expenses: b.expense,
      }))
    : localBuckets;

  const categoryTotals: [string, number][] = isAuthenticated
    ? (overview?.categoryBreakdown ?? []).map((c) => [c.name, c.total])
    : localCategoryTotals;

  const income = isAuthenticated ? (overview?.totals.income ?? 0) : localIncome;
  const expenses = isAuthenticated
    ? (overview?.totals.expense ?? 0)
    : localExpenses;
  const netSavings = isAuthenticated
    ? (overview?.totals.netSavings ?? 0)
    : income - expenses;
  const recordCount = isAuthenticated
    ? (overview?.totals.transactionCount ?? 0)
    : periodTransactions.length;
  const expenseTotal = categoryTotals.reduce((sum, [, amount]) => sum + amount, 0);
  const periodLabel = isAuthenticated
    ? (overview?.dateRange.label ?? period)
    : period === "Month"
      ? now.toLocaleDateString("en-IN", { month: "long", year: "numeric" })
      : period === "Year"
        ? String(now.getFullYear())
        : `Last 6 months · ${now.toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`;

  const exportReport = async (kind: "csv" | "pdf") => {
    if (exporting) return;
    if (!periodTransactions.length) {
      showMessage({
        title: "No report data",
        message: "There are no transactions in the selected period to export.",
        variant: "info",
      });
      return;
    }
    setExporting(kind);
    try {
      if (kind === "csv") await exportExcelCompatibleCsv(periodTransactions, periodLabel);
      else await exportPdf(periodTransactions, periodLabel);
      if (Platform.OS === "web" && kind === "pdf") {
        toast.info("PDF print window opened. Choose Save as PDF to download.");
      } else {
        toast.success(
          kind === "csv" ? "Excel-compatible CSV exported." : "PDF report exported.",
        );
      }
    } catch (error) {
      showMessage({
        title: "Export failed",
        message: error instanceof Error ? error.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setExporting(null);
    }
  };

  const maxValue = Math.max(
    1,
    ...buckets.flatMap((item) => [item.income, item.expenses]),
  );
  const colorsByCategory: Record<string, string> = {
    Food: colors.primary,
    Shopping: colors.chart[2],
    Transport: colors.info,
    Others: colors.warning,
    Health: colors.expense,
    Travel: colors.chart[1],
    Study: colors.chart[3],
  };
  const selectedColors = categoryTotals.map(([name], index) => {
    const apiColor = isAuthenticated
      ? overview?.categoryBreakdown[index]?.color
      : undefined;
    return apiColor || colorsByCategory[name] || colors.textMuted;
  });

  const hasChartData = isAuthenticated
    ? buckets.length > 0 || recordCount > 0
    : periodTransactions.length > 0;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <Title title="Analytics" subtitle={periodLabel} />
      <View style={styles.periods}>
        {(["Month", "6 months", "Year"] as const).map((item) => (
          <Chip
            key={item}
            text={item}
            active={period === item}
            onPress={() => setPeriod(item)}
          />
        ))}
      </View>

      {isAuthenticated && errorOverview && !overview ? (
        <Card style={styles.chartCard}>
          <EmptyState title="Unable to load analytics" detail={errorOverview} />
          <Action title="Retry" onPress={() => void loadAnalytics(true)} />
        </Card>
      ) : (
        <>
          <Card style={styles.chartCard}>
        <View style={styles.heading}>
          <Text style={styles.sectionTitle}>Income vs expenses</Text>
          <Text style={styles.muted}>₹</Text>
        </View>
        <View style={styles.legend}>
          <Legend color={colors.primary} label="Income" />
          <Legend color={colors.chart[2]} label="Expenses" />
        </View>
        {isAuthenticated && loadingOverview && !overview ? (
          <EmptyState title="Loading analytics..." detail="Fetching your income and expense trends." />
        ) : hasChartData ? (
          <View
            style={styles.barChart}
            accessibilityRole="image"
            accessibilityLabel="Income and expense bar chart"
          >
            <View style={styles.gridLines}>
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
              <View style={styles.gridLine} />
            </View>
            {buckets.map((item) => (
              <View key={item.label} style={styles.barGroup}>
                <View style={styles.bars}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: `${Math.max((item.income / maxValue) * 100, item.income ? 4 : 0)}%`,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bar,
                      {
                        height: `${Math.max((item.expenses / maxValue) * 100, item.expenses ? 4 : 0)}%`,
                        backgroundColor: colors.chart[2],
                      },
                    ]}
                  />
                </View>
                <Text style={styles.axisLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            title="No analytics yet"
            detail="Add some income or expenses to see your report."
          />
        )}
      </Card>

      <Card style={styles.donutCard}>
        <View style={styles.heading}>
          <Text style={styles.sectionTitle}>Expense categories</Text>
          <Text style={styles.muted}>{period}</Text>
        </View>
        {!expenseTotal ? (
          <EmptyState
            title="No expenses in this period"
            detail="Expense breakdown will appear once you add expenses."
          />
        ) : (
          <View style={styles.donutContent}>
            <View
              style={styles.donutWrap}
              accessibilityRole="image"
              accessibilityLabel={`Expense breakdown totaling ${money(expenseTotal)}`}
            >
              <DonutChart
                values={categoryTotals.map(([, amount]) => amount)}
                size={146}
                stroke={18}
              />
              <View style={styles.donutCenter}>
                <Text style={styles.donutTotal}>{money(expenseTotal)}</Text>
                <Text style={styles.muted}>spent</Text>
              </View>
            </View>
            <View style={styles.legendList}>
              {categoryTotals.map(([name, amount], index) => {
                const percent = Math.round((amount / expenseTotal) * 100);
                return (
                  <View key={name} style={styles.categoryRow}>
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: selectedColors[index] },
                      ]}
                    />
                    <Text numberOfLines={1} style={styles.categoryName}>
                      {name}
                    </Text>
                    <Text style={styles.categoryAmount}>{money(amount)}</Text>
                    <Text style={styles.percent}>{percent}%</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </Card>

      <Card style={styles.savedCard}>
        <View>
          <Text style={styles.muted}>Saved this period</Text>
          <Text style={styles.savedValue}>{money(netSavings)}</Text>
          {isAuthenticated && overview ? (
            <Text style={styles.savedNoteText}>
              Savings rate: {overview.totals.savingsRate}%
            </Text>
          ) : null}
        </View>
        <View style={styles.savedNote}>
          <Text style={styles.savedNoteText}>Income minus expenses</Text>
          <Text style={styles.savedNoteText}>{recordCount} records</Text>
          {isAuthenticated && overview?.comparison ? (
            <Text style={styles.savedNoteText}>
              {overview.comparison.incomeChangePct !== null
                ? `Inc ${overview.comparison.incomeChangePct >= 0 ? "+" : ""}${overview.comparison.incomeChangePct}%`
                : "Inc —"}
              {" · "}
              {overview.comparison.expenseChangePct !== null
                ? `Exp ${overview.comparison.expenseChangePct >= 0 ? "+" : ""}${overview.comparison.expenseChangePct}%`
                : "Exp —"}
            </Text>
          ) : null}
        </View>
      </Card>

      {isAuthenticated && overview?.topExpenses?.length ? (
        <Card style={styles.chartCard}>
          <View style={styles.heading}>
            <Text style={styles.sectionTitle}>Top expenses</Text>
            <Text style={styles.muted}>Tap to inspect</Text>
          </View>
          {overview.topExpenses.slice(0, 5).map((item, idx) => (
            <RowLink
              key={item.transactionId}
              title={item.name}
              subtitle={`${item.categoryName} · ${new Date(item.occurredAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
              value={money(item.amount)}
              last={idx === Math.min(overview.topExpenses.length, 5) - 1}
              onPress={() =>
                router.push(`/screens/transaction/${item.transactionId}` as never)
              }
            />
          ))}
        </Card>
      ) : null}

      <Card style={styles.chartCard}>
        <Text style={styles.sectionTitle}>Financial intelligence</Text>
        <RowLink
          title="Money health score"
          subtitle="Savings, budgets, runway, debt & bills"
          icon={<HeartPulse size={18} color={colors.primary} />}
          onPress={() => router.push("/screens/money-health" as never)}
        />
        <RowLink
          title="Cashflow forecast"
          subtitle="Projected balance & safe daily spend"
          icon={<CalendarClock size={18} color={colors.info} />}
          onPress={() => router.push("/screens/cash-flow-forecast" as never)}
        />
        <RowLink
          title="Unusual spending"
          subtitle="3-month baseline anomaly alerts"
          icon={<AlertTriangle size={18} color={colors.warning} />}
          onPress={() => router.push("/screens/unusual-spending" as never)}
        />
        <RowLink
          title="Monthly report"
          subtitle="Detailed income statement & breakdown"
          icon={<FileText size={18} color={colors.primary} />}
          last
          onPress={() => router.push("/screens/november-summary" as never)}
        />
      </Card>
      <View style={styles.exportRow}>
        <Action
          title="Export Excel"
          secondary
          style={styles.exportButton}
          onPress={() => void exportReport("csv")}
          disabled={!!exporting}
          loading={exporting === "csv"}
        />
        <Action
          title="Export PDF"
          style={styles.exportButton}
          onPress={() => void exportReport("pdf")}
          disabled={!!exporting}
          loading={exporting === "pdf"}
        />
      </View>
        </>
      )}
    </Screen>
  );
}
