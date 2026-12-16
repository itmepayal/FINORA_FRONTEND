import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { HeartPulse, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, HeroCard, Progress, Screen } from "../../../components/ui";
import { transactionType, useTransactions } from "../../../store/transactions";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors } from "../../../theme";
import {
  absAmount,
  currentMonth,
  Header,
  InfoNote,
  isExpense,
  open,
  Pill,
  SectionHeader,
} from "../aiShared";
import { styles } from "../aiStyles";

type HealthMetric = { label: string; value: string; score: number | null };

export function MoneyHealthScreen() {
  const transactions = useTransactions((state) => state.transactions);
  const budgets = useTransactions((state) => state.budgets);
  const bills = useTransactions((state) => state.bills);
  const goals = useTransactions((state) => state.goals);

  const moneyHealth = useAnalyticsStore((s) => s.moneyHealth);
  const loadingMoneyHealth = useAnalyticsStore((s) => s.loadingMoneyHealth);
  const errorMoneyHealth = useAnalyticsStore((s) => s.errorMoneyHealth);
  const fetchMoneyHealth = useAnalyticsStore((s) => s.fetchMoneyHealth);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadHealth = useCallback(async () => {
    const session = await getAuthSession().catch(() => ({
      status: "unauthenticated" as const,
    }));
    const authed = session.status === "authenticated";
    setIsAuthenticated(authed);
    if (authed) {
      await fetchMoneyHealth();
    }
  }, [fetchMoneyHealth]);

  useFocusEffect(
    useCallback(() => {
      void loadHealth();
    }, [loadHealth]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadHealth();
    } finally {
      setRefreshing(false);
    }
  };

  // Local fallback calculation
  const now = new Date();
  const monthItems = transactions.filter((item) =>
    currentMonth(new Date(item.date), now),
  );
  const income = monthItems
    .filter((item) => transactionType(item) === "income")
    .reduce((sum, item) => sum + absAmount(item), 0);
  const expenses = monthItems
    .filter(isExpense)
    .reduce((sum, item) => sum + absAmount(item), 0);
  const monthlyBudget = budgets
    .filter((budget) => budget.period === "monthly")
    .reduce((sum, budget) => sum + budget.limit, 0);
  const emergency = goals.find((goal) =>
    goal.name.toLowerCase().includes("emergency"),
  );
  const savingRatio =
    income > 0
      ? Math.max(0, Math.min(100, Math.round(((income - expenses) / income) * 100)))
      : null;
  const budgetControl =
    monthlyBudget > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round((1 - Math.max(0, expenses - monthlyBudget) / monthlyBudget) * 100),
          ),
        )
      : null;
  const emergencyProgress =
    emergency && emergency.target > 0
      ? Math.min(100, Math.round((emergency.saved / emergency.target) * 100))
      : null;
  const scoreParts = [savingRatio, budgetControl, emergencyProgress].filter(
    (item): item is number => item !== null,
  );
  const localScore =
    scoreParts.length >= 2
      ? Math.round(scoreParts.reduce((sum, item) => sum + item, 0) / scoreParts.length)
      : null;

  const score = isAuthenticated ? (moneyHealth?.score ?? null) : localScore;

  const metrics: HealthMetric[] = isAuthenticated && moneyHealth
    ? [
        {
          label: "Savings rate",
          value: `${moneyHealth.pillars.savingsRate.valuePct}% (${moneyHealth.pillars.savingsRate.score}/${moneyHealth.pillars.savingsRate.maxScore})`,
          score: Math.round(
            (moneyHealth.pillars.savingsRate.score /
              moneyHealth.pillars.savingsRate.maxScore) *
              100,
          ),
        },
        {
          label: "Budget adherence",
          value: `${moneyHealth.pillars.budgetAdherence.withinLimit}/${moneyHealth.pillars.budgetAdherence.totalBudgets} within limit`,
          score: Math.round(
            (moneyHealth.pillars.budgetAdherence.score /
              moneyHealth.pillars.budgetAdherence.maxScore) *
              100,
          ),
        },
        {
          label: "Emergency runway",
          value: `${moneyHealth.pillars.emergencyRunway.months} months`,
          score: Math.round(
            (moneyHealth.pillars.emergencyRunway.score /
              moneyHealth.pillars.emergencyRunway.maxScore) *
              100,
          ),
        },
        {
          label: "Debt to asset",
          value: `Ratio ${moneyHealth.pillars.debtToAsset.ratio}`,
          score: Math.round(
            (moneyHealth.pillars.debtToAsset.score /
              moneyHealth.pillars.debtToAsset.maxScore) *
              100,
          ),
        },
        {
          label: "Bill timeliness",
          value:
            moneyHealth.pillars.billTimeliness.overdueCount === 0
              ? "All bills on time"
              : `${moneyHealth.pillars.billTimeliness.overdueCount} overdue`,
          score: Math.round(
            (moneyHealth.pillars.billTimeliness.score /
              moneyHealth.pillars.billTimeliness.maxScore) *
              100,
          ),
        },
      ]
    : [
        {
          label: "Bachat",
          value:
            savingRatio === null
              ? "Income not recorded"
              : `${savingRatio}% savings rate`,
          score: savingRatio,
        },
        {
          label: "Budget control",
          value:
            budgetControl === null
              ? "Budget not set"
              : `${budgetControl}% within budget`,
          score: budgetControl,
        },
        {
          label: "Bills tracked",
          value: bills.length
            ? `${bills.filter((b) => b.status === "upcoming").length} upcoming`
            : "No bills tracked",
          score: null,
        },
        {
          label: "Emergency fund",
          value:
            emergencyProgress === null
              ? "Not tracked"
              : `${Math.min(emergencyProgress, 100)}% complete`,
          score: emergencyProgress,
        },
      ];

  const ringColor =
    score === null
      ? colors.borderSubtle
      : score >= 70
        ? colors.primary
        : colors.warning;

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
      <Header title="Money health" />
      {isAuthenticated && errorMoneyHealth && !moneyHealth ? (
        <Card style={styles.listCard}>
          <Text style={styles.cardTitle}>Unable to load money health</Text>
          <Text style={styles.muted}>{errorMoneyHealth}</Text>
          <Action title="Retry" onPress={() => void loadHealth()} />
        </Card>
      ) : (
        <>
          <HeroCard style={styles.healthHero}>
        <View style={[styles.scoreRing, { borderColor: ringColor }]}>
          <HeartPulse size={18} color={ringColor} />
          <Text style={styles.healthScore}>
            {isAuthenticated && loadingMoneyHealth && !moneyHealth
              ? "…"
              : score === null
                ? "—"
                : score}
          </Text>
          <Text style={styles.muted}>out of 100</Text>
        </View>
        <Pill
          text={
            isAuthenticated && moneyHealth
              ? moneyHealth.grade
              : score === null
                ? "More records needed"
                : score >= 70
                  ? "Achha hai"
                  : "Sudhar ki jagah hai"
          }
          tone={score !== null && score >= 70 ? "primary" : "warning"}
        />
        <Progress value={score ?? 0} color={ringColor} />
        <Text style={styles.muted}>
          {isAuthenticated ? `Finora Health · ${moneyHealth?.month ?? ""}` : "Local estimate"}
        </Text>
      </HeroCard>

      <SectionHeader
        title={
          score === null
            ? "Add more records for an estimate"
            : score >= 70
              ? "Achha hai, aur behtar ho sakta hai"
              : "Keep building your money habits"
        }
      />

      {metrics.map((metric) => (
        <Card key={metric.label} style={styles.listCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{metric.label}</Text>
            <Text
              style={
                metric.score !== null && metric.score >= 70
                  ? styles.positive
                  : styles.value
              }
            >
              {metric.value}
            </Text>
          </View>
          {metric.score !== null ? (
            <Progress
              value={metric.score}
              color={metric.score >= 70 ? colors.primary : colors.warning}
            />
          ) : null}
        </Card>
      ))}

      {isAuthenticated && moneyHealth?.recommendations?.length ? (
        moneyHealth.recommendations.map((rec, index) => (
          <InfoNote
            key={`${index}-${rec.slice(0, 20)}`}
            icon={<ShieldCheck size={16} color={colors.primary} />}
            text={rec}
          />
        ))
      ) : (
        <InfoNote
          icon={<ShieldCheck size={16} color={colors.primary} />}
          text="Track income, budgets, bills, and goals regularly to keep your financial health score accurate."
        />
      )}

      <Action
        title="Manage budgets"
        secondary
        onPress={() => open("/(tabs)/budgets")}
      />
        </>
      )}
    </Screen>
  );
}
