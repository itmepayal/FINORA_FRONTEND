import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  EmptyState,
  HeroCard,
  Progress,
  Screen,
  SkeletonCard,
} from "../../../components/ui";
import { useTransactions } from "../../../store/transactions";
import { useBudgetStore } from "../../../store/budgets/budget.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors } from "../../../theme";
import {
  absAmount,
  Header,
  monthExpenses,
  open,
  StatTile,
  useMoney,
} from "../aiShared";
import { styles } from "../aiStyles";

export function BudgetAlertScreen() {
  const money = useMoney();
  const transactions = useTransactions((state) => state.transactions);
  const localBudgets = useTransactions((state) => state.budgets);

  const backendAlerts = useBudgetStore((s) => s.alerts);
  const isLoading = useBudgetStore((s) => s.isLoading);
  const error = useBudgetStore((s) => s.error);
  const fetchBudgetAlerts = useBudgetStore((s) => s.fetchBudgetAlerts);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadAlerts = useCallback(async () => {
    try {
      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (authed) {
        await fetchBudgetAlerts();
      }
    } finally {
      setSessionChecked(true);
    }
  }, [fetchBudgetAlerts]);

  useFocusEffect(
    useCallback(() => {
      void loadAlerts();
    }, [loadAlerts]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadAlerts();
    } finally {
      setRefreshing(false);
    }
  };

  const now = new Date();
  const elapsedDays = now.getDate();
  const daysRemaining = Math.max(
    0,
    new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - elapsedDays,
  );

  // Local fallback when unauthenticated
  const localAlerts = localBudgets
    .filter((budget) => budget.period === "monthly")
    .map((budget) => {
      const spent = monthExpenses(transactions, now)
        .filter((item) => item.category.toLowerCase() === budget.category.toLowerCase())
        .reduce((sum, item) => sum + absAmount(item), 0);
      const projected =
        elapsedDays > 0 ? (spent / elapsedDays) * (elapsedDays + daysRemaining) : spent;
      return {
        budget,
        spent,
        projected,
        remaining: Math.max(0, budget.limit - spent),
      };
    })
    .filter((item) => item.projected > item.budget.limit)
    .sort((a, b) => b.projected / b.budget.limit - a.projected / a.budget.limit);
  const localTop = localAlerts[0];
  const localDailyLimit =
    localTop && daysRemaining > 0 ? localTop.remaining / daysRemaining : 0;

  const sortedBackendAlerts = [...backendAlerts].sort(
    (a, b) => b.utilizationPercent - a.utilizationPercent,
  );
  const topBackend = sortedBackendAlerts[0];
  const backendDailyLimit =
    topBackend && daysRemaining > 0
      ? Math.max(0, topBackend.remainingAmount) / daysRemaining
      : 0;

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
      }
    >
      <Header title="Budget alert" />
      {(!sessionChecked || (isAuthenticated && isLoading && sortedBackendAlerts.length === 0)) ? (
        <SkeletonCard />
      ) : isAuthenticated && error && sortedBackendAlerts.length === 0 ? (
        <EmptyState
          title="Couldn’t load budget alerts"
          detail={error}
          action={<Action title="Retry" onPress={() => void loadAlerts()} />}
        />
      ) : isAuthenticated ? (
        sortedBackendAlerts.length > 0 && topBackend ? (
          <>
            <View style={styles.centerBlock}>
              <View style={styles.alertHalo}>
                <View style={styles.alertCore}>
                  <AlertTriangle size={30} color={colors.background} />
                </View>
              </View>
              <Text style={styles.alertTitle}>
                {topBackend.name || topBackend.category?.name || "Overall"} budget{" "}
                {topBackend.alertStatus === "exceeded"
                  ? "has exceeded its limit"
                  : `reached ${Math.round(topBackend.utilizationPercent)}%`}
              </Text>
              <Text style={styles.mutedCenter}>
                Based on your posted expenses in the current budget period
              </Text>
            </View>
            {sortedBackendAlerts.map((item) => {
              const label = item.name || item.category?.name || "Overall budget";
              const isExceeded = item.alertStatus === "exceeded";
              const barColor = isExceeded ? colors.expense : colors.warning;
              const thresholdLabel =
                item.crossedThresholds.length > 0
                  ? `${Math.max(...item.crossedThresholds)}% threshold`
                  : `${item.alertThresholdPercent}% threshold`;
              return (
                <Card key={item._id} style={styles.listCard}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{label}</Text>
                    <Text style={styles.muted}>{thresholdLabel}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{money(item.spentAmount)} spent</Text>
                    <Text style={styles.muted}>of {money(item.limitAmount)}</Text>
                  </View>
                  <Progress
                    value={Math.min(item.utilizationPercent, 100)}
                    color={barColor}
                  />
                  <View style={styles.statRow}>
                    <StatTile
                      label={isExceeded ? "Overspent" : "Remaining"}
                      value={money(
                        isExceeded ? item.overspentAmount : Math.max(0, item.remainingAmount),
                      )}
                      tone={isExceeded ? "warning" : undefined}
                    />
                    <StatTile
                      label="Used"
                      value={`${Math.round(item.utilizationPercent)}%`}
                      tone="warning"
                    />
                    <StatTile label="Days left" value={`${daysRemaining}`} />
                  </View>
                </Card>
              );
            })}
            <HeroCard style={styles.hero}>
              <Text style={styles.muted}>Suggested daily pace for remaining days</Text>
              <Text style={styles.heroAmount}>{money(backendDailyLimit)} / day</Text>
            </HeroCard>
          </>
        ) : (
          <EmptyState
            title="No budget alerts"
            detail="None of your active budgets have crossed their alert thresholds."
          />
        )
      ) : localTop ? (
        <>
          <View style={styles.centerBlock}>
            <View style={styles.alertHalo}>
              <View style={styles.alertCore}>
                <AlertTriangle size={30} color={colors.background} />
              </View>
            </View>
            <Text style={styles.alertTitle}>
              {localTop.budget.category} budget may run out before month end
            </Text>
            <Text style={styles.mutedCenter}>
              Based on the spending pace in your saved transactions
            </Text>
          </View>
          <Card style={styles.listCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{money(localTop.spent)} spent</Text>
              <Text style={styles.muted}>of {money(localTop.budget.limit)}</Text>
            </View>
            <Progress
              value={Math.min((localTop.spent / localTop.budget.limit) * 100, 100)}
              color={colors.warning}
            />
            <View style={styles.statRow}>
              <StatTile label="Remaining" value={money(localTop.remaining)} />
              <StatTile label="Days left" value={`${daysRemaining}`} />
              <StatTile label="Projected" value={money(localTop.projected)} tone="warning" />
            </View>
          </Card>
          <HeroCard style={styles.hero}>
            <Text style={styles.muted}>Suggested daily pace</Text>
            <Text style={styles.heroAmount}>{money(localDailyLimit)} / day</Text>
          </HeroCard>
        </>
      ) : (
        <EmptyState
          title="No budget alerts"
          detail="Your saved monthly budgets are not projected to exceed their limits at the current spending pace."
        />
      )}
      <Action title="Open Budget Planner" onPress={() => open("/screens/budget-planner")} />
    </Screen>
  );
}
