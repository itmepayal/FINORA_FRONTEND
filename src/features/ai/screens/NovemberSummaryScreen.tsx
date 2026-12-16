import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { TrendingDown, TrendingUp } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  Chip,
  EmptyState,
  HeroCard,
  Progress,
  RowLink,
  Screen,
} from "../../../components/ui";
import { fromPaise, useTransactions } from "../../../store/transactions";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors } from "../../../theme";
import {
  absAmount,
  Header,
  isExpense,
  monthKey,
  open,
  Pill,
  SectionHeader,
  useMoney,
} from "../aiShared";
import { styles } from "../aiStyles";

function formatYearMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function shiftYearMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return formatYearMonth(d);
}

export function NovemberSummaryScreen() {
  const money = useMoney();
  const transactions = useTransactions((state) => state.transactions);

  const monthlyReport = useAnalyticsStore((s) => s.monthlyReport);
  const loadingReport = useAnalyticsStore((s) => s.loadingReport);
  const errorReport = useAnalyticsStore((s) => s.errorReport);
  const fetchMonthlyReport = useAnalyticsStore((s) => s.fetchMonthlyReport);

  const currentYearMonth = formatYearMonth(new Date());
  const [selectedMonth, setSelectedMonth] = useState<string>(currentYearMonth);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadReport = useCallback(async () => {
    const session = await getAuthSession().catch(() => ({
      status: "unauthenticated" as const,
    }));
    const authed = session.status === "authenticated";
    setIsAuthenticated(authed);
    if (authed) {
      await fetchMonthlyReport(selectedMonth);
    }
  }, [fetchMonthlyReport, selectedMonth]);

  useFocusEffect(
    useCallback(() => {
      void loadReport();
    }, [loadReport]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadReport();
    } finally {
      setRefreshing(false);
    }
  };

  // Local fallback calculation
  const now = new Date();
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const comparisonMonth = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const entries = transactions.filter(
    (item) =>
      isExpense(item) && monthKey(new Date(item.date)) === monthKey(previousMonth),
  );
  const comparisonEntries = transactions.filter(
    (item) =>
      isExpense(item) &&
      monthKey(new Date(item.date)) === monthKey(comparisonMonth),
  );
  const localTotal = entries.reduce((sum, item) => sum + absAmount(item), 0);
  const localComparison = comparisonEntries.reduce(
    (sum, item) => sum + absAmount(item),
    0,
  );
  const localCategories = [...new Set(entries.map((item) => item.category))]
    .map((category) => ({
      category,
      amount: entries
        .filter((item) => item.category === category)
        .reduce((sum, item) => sum + absAmount(item), 0),
    }))
    .sort((a, b) => b.amount - a.amount);

  const total = isAuthenticated
    ? (monthlyReport?.summary.expense ?? 0)
    : localTotal;
  const comparison = isAuthenticated
    ? (monthlyReport?.comparison.prevExpense ?? 0)
    : localComparison;
  const categories = isAuthenticated
    ? (monthlyReport?.categoryBreakdown ?? []).map((c) => ({
        category: c.name,
        amount: c.total,
      }))
    : localCategories;

  const difference = total - comparison;
  const percent =
    comparison > 0 ? Math.round((Math.abs(difference) / comparison) * 100) : null;
  const label = isAuthenticated
    ? (monthlyReport?.label ?? "Monthly summary")
    : previousMonth.toLocaleDateString("en-IN", { month: "long" });
  const increased = difference >= 0;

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
      <Header title={`${label} summary`} />
      {isAuthenticated ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Chip
            text="Prev month"
            onPress={() => setSelectedMonth((m) => shiftYearMonth(m, -1))}
          />
          <Chip text={selectedMonth} active />
          {selectedMonth < currentYearMonth ? (
            <Chip
              text="Next month"
              onPress={() => setSelectedMonth((m) => shiftYearMonth(m, 1))}
            />
          ) : null}
        </View>
      ) : null}

      {isAuthenticated && errorReport && !monthlyReport ? (
        <Card style={styles.listCard}>
          <Text style={styles.cardTitle}>Unable to load monthly report</Text>
          <Text style={styles.muted}>{errorReport}</Text>
          <Action title="Retry" onPress={() => void loadReport()} />
        </Card>
      ) : isAuthenticated && loadingReport && !monthlyReport ? (
        <EmptyState
          title="Loading monthly report..."
          detail="Aggregating your monthly income, expenses, and category breakdown."
        />
      ) : (
        <>
          <HeroCard style={styles.hero}>
            <View style={styles.rowBetween}>
              <Text style={styles.muted}>Kul kharcha · {label}</Text>
              {comparison > 0 ? (
                <Pill
                  text={`${percent}% ${increased ? "zyada" : "kam"}`}
                  tone={increased ? "warning" : "primary"}
                />
              ) : null}
            </View>
            <Text style={styles.heroAmount}>{money(total)}</Text>
            {isAuthenticated && monthlyReport ? (
              <Text style={styles.muted}>
                Income: {money(monthlyReport.summary.income)} · Net savings:{" "}
                {money(monthlyReport.summary.netSavings)}
              </Text>
            ) : null}
            {comparison > 0 ? (
              <View style={styles.deltaRow}>
                {increased ? (
                  <TrendingUp size={16} color={colors.warning} />
                ) : (
                  <TrendingDown size={16} color={colors.primary} />
                )}
                <Text
                  style={[
                    styles.deltaText,
                    { color: increased ? colors.warning : colors.primary },
                  ]}
                >
                  {money(Math.abs(difference))} {increased ? "zyada" : "kam"} vs
                  previous month
                </Text>
              </View>
            ) : (
              <Text style={styles.muted}>
                Comparison needs previous-month records.
              </Text>
            )}
          </HeroCard>

          <SectionHeader title="Paisa kahan gaya" hint="Category wise" />
          {categories.length ? (
            categories.map((item, index) => {
              const share = total ? Math.round((item.amount / total) * 100) : 0;
              return (
                <Card key={item.category} style={styles.listCard}>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowStart}>
                      <View style={styles.rank}>
                        <Text style={styles.rankText}>{index + 1}</Text>
                      </View>
                      <Text style={styles.cardTitle}>{item.category}</Text>
                    </View>
                    <Text style={styles.value}>{money(item.amount)}</Text>
                  </View>
                  <Progress
                    value={total ? (item.amount / total) * 100 : 0}
                    color={colors.primary}
                  />
                  <Text style={styles.muted}>{share}% of monthly spend</Text>
                </Card>
              );
            })
          ) : (
            <EmptyState
              title="No expenses for this month"
              detail="Expenses recorded in this month will appear here."
              action={
                <Action
                  title="Open Analytics"
                  secondary
                  onPress={() => open("/(tabs)/insights")}
                />
              }
            />
          )}

          {isAuthenticated && monthlyReport ? (
            <>
              <SectionHeader title="Snapshot" hint={monthlyReport.month} />
              <Card style={styles.listCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    Accounts ({monthlyReport.accountsSnapshot.accountCount})
                  </Text>
                  <Text style={styles.value}>
                    {money(monthlyReport.accountsSnapshot.totalBalance)}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>Active budgets</Text>
                  <Text style={styles.value}>
                    {monthlyReport.activeBudgetsCount}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    Goals ({monthlyReport.goalsSummary.completedGoals}/
                    {monthlyReport.goalsSummary.totalGoals} done)
                  </Text>
                  <Text style={styles.positive}>
                    {money(fromPaise(monthlyReport.goalsSummary.totalSavedPaise))}
                  </Text>
                </View>
              </Card>

              {monthlyReport.topExpenses.length > 0 ? (
                <>
                  <SectionHeader title="Top expenses" hint="Tap to inspect" />
                  <Card style={styles.listCard}>
                    {monthlyReport.topExpenses.slice(0, 5).map((item, idx) => (
                      <RowLink
                        key={item.transactionId}
                        title={item.name}
                        subtitle={`${item.categoryName} · ${new Date(item.occurredAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                        value={money(item.amount)}
                        last={
                          idx ===
                          Math.min(monthlyReport.topExpenses.length, 5) - 1
                        }
                        onPress={() =>
                          router.push(
                            `/screens/transaction/${item.transactionId}` as never,
                          )
                        }
                      />
                    ))}
                  </Card>
                </>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
