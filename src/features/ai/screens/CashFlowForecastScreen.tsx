import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { CalendarClock } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  Chip,
  EmptyState,
  HeroCard,
  Screen,
} from "../../../components/ui";
import { fromPaise, useTransactions } from "../../../store/transactions";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors } from "../../../theme";
import {
  absAmount,
  Header,
  monthExpenses,
  open,
  SectionHeader,
  useMoney,
} from "../aiShared";
import { styles } from "../aiStyles";

export function CashFlowForecastScreen() {
  const money = useMoney();
  const accounts = useTransactions((state) => state.accounts);
  const bills = useTransactions((state) => state.bills);
  const transactions = useTransactions((state) => state.transactions);

  const cashflowForecast = useAnalyticsStore((s) => s.cashflowForecast);
  const loadingForecast = useAnalyticsStore((s) => s.loadingForecast);
  const errorForecast = useAnalyticsStore((s) => s.errorForecast);
  const fetchCashflowForecast = useAnalyticsStore(
    (s) => s.fetchCashflowForecast,
  );

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [days, setDays] = useState<number>(30);
  const [refreshing, setRefreshing] = useState(false);

  const loadForecast = useCallback(async () => {
    const session = await getAuthSession().catch(() => ({
      status: "unauthenticated" as const,
    }));
    const authed = session.status === "authenticated";
    setIsAuthenticated(authed);
    if (authed) {
      await fetchCashflowForecast(days);
    }
  }, [days, fetchCashflowForecast]);

  useFocusEffect(
    useCallback(() => {
      void loadForecast();
    }, [loadForecast]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadForecast();
    } finally {
      setRefreshing(false);
    }
  };

  // Local fallback calculation
  const now = new Date();
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const daysRemaining = Math.max(0, endOfMonth.getDate() - now.getDate());
  const localBalance = accounts.reduce(
    (sum, account) => sum + account.balance,
    0,
  );
  const futureBills = bills.filter(
    (bill) =>
      bill.status === "upcoming" &&
      new Date(`${bill.dueDate}T00:00:00`) >=
        new Date(now.getFullYear(), now.getMonth(), now.getDate()) &&
      new Date(`${bill.dueDate}T00:00:00`) <= endOfMonth,
  );
  const localBillsTotal = futureBills.reduce((sum, bill) => sum + bill.amount, 0);
  const elapsedExpenses = monthExpenses(transactions, now).reduce(
    (sum, item) => sum + absAmount(item),
    0,
  );
  const dailySpend = now.getDate() > 0 ? elapsedExpenses / now.getDate() : 0;
  const futureSpending = dailySpend * daysRemaining;
  const localForecast = localBalance - localBillsTotal - futureSpending;

  const balance = isAuthenticated
    ? (cashflowForecast?.currentBalance ?? 0)
    : localBalance;
  const billsTotal = isAuthenticated
    ? (cashflowForecast?.upcomingBillsTotal ?? 0)
    : localBillsTotal;
  const forecast = isAuthenticated
    ? (cashflowForecast?.projectedEndBalance ?? 0)
    : localForecast;
  const safeDaily = isAuthenticated
    ? (cashflowForecast?.safeDailySpend ?? 0)
    : Math.max(0, (localBalance - localBillsTotal) / Math.max(1, daysRemaining));

  const hasContent = isAuthenticated ? Boolean(cashflowForecast) : accounts.length > 0;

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
      <Header title="Cash flow forecast" />
      {isAuthenticated ? (
        <View style={{ flexDirection: "row", gap: 8 }}>
          {([14, 30, 60, 90] as const).map((horizon) => (
            <Chip
              key={horizon}
              text={`${horizon}D`}
              active={days === horizon}
              onPress={() => setDays(horizon)}
            />
          ))}
        </View>
      ) : null}

      {isAuthenticated && errorForecast && !cashflowForecast ? (
        <Card style={styles.listCard}>
          <Text style={styles.cardTitle}>Unable to load forecast</Text>
          <Text style={styles.muted}>{errorForecast}</Text>
          <Action title="Retry" onPress={() => void loadForecast()} />
        </Card>
      ) : null}

      {isAuthenticated && loadingForecast && !cashflowForecast ? (
        <EmptyState
          title="Calculating forecast..."
          detail="Analyzing your balances, scheduled bills, and 90-day cashflow trend."
        />
      ) : hasContent ? (
        <>
          <HeroCard style={styles.hero}>
            <View style={styles.rowStart}>
              <CalendarClock size={16} color={colors.primary} />
              <Text style={styles.muted}>
                {isAuthenticated
                  ? `Projected ${days}-day estimate · Risk: ${cashflowForecast?.riskLevel ?? "low"}`
                  : `Month end estimate · ${endOfMonth.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`}
              </Text>
            </View>
            <Text
              style={[
                styles.heroAmount,
                forecast < 0 ? { color: colors.expense } : null,
              ]}
            >
              {money(forecast)}
            </Text>
            <Text style={styles.body}>
              Estimate only (not guaranteed) based on current balances, upcoming
              bills, and historical daily cashflow.
            </Text>
          </HeroCard>

          <SectionHeader
            title="Hisaab kitaab"
            hint={
              isAuthenticated
                ? `${days} days horizon`
                : `${daysRemaining} din baaki`
            }
          />
          <Card style={styles.listCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Aaj ka balance</Text>
              <Text style={styles.value}>{money(balance)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Aane wale bills</Text>
              <Text style={styles.negative}>−{money(billsTotal)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Safe daily spend</Text>
              <Text style={styles.positive}>{money(safeDaily)}/day</Text>
            </View>
            {isAuthenticated && cashflowForecast ? (
              <>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>Expected daily income</Text>
                  <Text style={styles.positive}>
                    +{money(fromPaise(cashflowForecast.avgDailyIncomePaise))}/day
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>Expected daily spend</Text>
                  <Text style={styles.negative}>
                    −{money(fromPaise(cashflowForecast.avgDailyExpensePaise))}/day
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>Lowest projected balance</Text>
                  <Text
                    style={
                      cashflowForecast.lowestProjectedBalance < 0
                        ? styles.negative
                        : styles.value
                    }
                  >
                    {money(cashflowForecast.lowestProjectedBalance)}
                  </Text>
                </View>
              </>
            ) : null}
            {isAuthenticated && cashflowForecast?.runwayDays !== null && cashflowForecast?.runwayDays !== undefined ? (
              <>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>Estimated runway</Text>
                  <Text style={styles.value}>
                    {cashflowForecast.runwayDays} days
                  </Text>
                </View>
              </>
            ) : null}
          </Card>

          {isAuthenticated && cashflowForecast?.timeline?.length ? (
            <>
              <SectionHeader
                title="Projected timeline"
                hint="Estimate milestones"
              />
              <Card style={styles.listCard}>
                {cashflowForecast.timeline
                  .filter((_, idx, arr) => {
                    if (arr.length <= 5) return true;
                    const step = Math.max(1, Math.floor((arr.length - 1) / 4));
                    return idx === 0 || idx === arr.length - 1 || idx % step === 0;
                  })
                  .slice(0, 5)
                  .map((pt, idx, arr) => (
                    <View key={pt.date}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>
                          {new Date(pt.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                          {pt.scheduledBillsPaise > 0
                            ? ` · Bills ${money(fromPaise(pt.scheduledBillsPaise))}`
                            : ""}
                        </Text>
                        <Text
                          style={
                            pt.projectedBalance < 0
                              ? styles.negative
                              : styles.value
                          }
                        >
                          {money(pt.projectedBalance)}
                        </Text>
                      </View>
                      {idx < arr.length - 1 ? (
                        <View style={styles.divider} />
                      ) : null}
                    </View>
                  ))}
              </Card>
            </>
          ) : null}

          <Action
            title="View upcoming bills"
            secondary
            onPress={() => open("/(tabs)/bills")}
          />
        </>
      ) : (
        <EmptyState
          title="No accounts yet"
          detail="Add an account to project your end-of-period balance."
          action={
            <Action
              title="Add account"
              onPress={() => open("/(tabs)/accounts")}
            />
          }
        />
      )}
    </Screen>
  );
}
