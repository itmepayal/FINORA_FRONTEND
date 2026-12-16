import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Copy, TrendingUp } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Action, Card, EmptyState, Screen } from "../../../components/ui";
import { useTransactions, type Transaction } from "../../../store/transactions";
import { useAnalyticsStore } from "../../../store/analytics/analytics.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors, gradients } from "../../../theme";
import {
  absAmount,
  Header,
  IconBadge,
  isExpense,
  open,
  useMoney,
} from "../aiShared";
import { styles } from "../aiStyles";

type DuplicatePair = { key: string; items: Transaction[] };

export function UnusualSpendingScreen() {
  const money = useMoney();
  const transactions = useTransactions((state) => state.transactions);
  const remove = useTransactions((state) => state.remove);
  const { showConfirm } = useFeedback();

  const unusualSpending = useAnalyticsStore((s) => s.unusualSpending);
  const loadingUnusual = useAnalyticsStore((s) => s.loadingUnusual);
  const errorUnusual = useAnalyticsStore((s) => s.errorUnusual);
  const fetchUnusualSpending = useAnalyticsStore((s) => s.fetchUnusualSpending);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [ignored, setIgnored] = useState<string[]>([]);

  const loadUnusual = useCallback(async () => {
    const session = await getAuthSession().catch(() => ({
      status: "unauthenticated" as const,
    }));
    const authed = session.status === "authenticated";
    setIsAuthenticated(authed);
    if (authed) {
      await fetchUnusualSpending();
    }
  }, [fetchUnusualSpending]);

  useFocusEffect(
    useCallback(() => {
      void loadUnusual();
    }, [loadUnusual]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadUnusual();
    } finally {
      setRefreshing(false);
    }
  };

  // Local fallback detection
  const expenses = transactions.filter(isExpense);
  const duplicateMap = new Map<string, Transaction[]>();
  expenses.forEach((item) => {
    const key = `${item.name.trim().toLowerCase()}|${absAmount(item)}|${item.date.slice(0, 10)}`;
    duplicateMap.set(key, [...(duplicateMap.get(key) ?? []), item]);
  });
  const duplicates: DuplicatePair[] = [...duplicateMap.entries()]
    .filter(([key, items]) => items.length > 1 && !ignored.includes(key))
    .map(([key, items]) => ({ key, items }));

  const localUnusual = [
    ...new Set(expenses.map((item) => item.category)),
  ].flatMap((category) => {
    const categoryItems = expenses.filter((item) => item.category === category);
    if (categoryItems.length < 3) return [];
    const amounts = categoryItems.map(absAmount).sort((a, b) => a - b);
    const median = amounts[Math.floor(amounts.length / 2)];
    return categoryItems
      .filter((item) => absAmount(item) >= median * 2 && absAmount(item) > median)
      .map((item) => ({ item, median }));
  });

  const anomalies = unusualSpending?.anomalies ?? [];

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
      <Header title="Unusual spending" />

      {isAuthenticated && errorUnusual && !unusualSpending ? (
        <Card style={styles.listCard}>
          <Text style={styles.cardTitle}>Unable to load spending insights</Text>
          <Text style={styles.muted}>{errorUnusual}</Text>
          <Action title="Retry" onPress={() => void loadUnusual()} />
        </Card>
      ) : null}

      {isAuthenticated ? (
        loadingUnusual && !unusualSpending ? (
          <EmptyState
            title="Scanning spending patterns..."
            detail="Comparing this month against your 3-month rolling baseline."
          />
        ) : anomalies.length > 0 ? (
          anomalies.map((anomaly, idx) => (
            <Card
              key={`${anomaly.kind}-${anomaly.categoryId}-${idx}`}
              gradient={
                anomaly.severity === "critical" ? gradients.danger : undefined
              }
              style={styles.listCard}
            >
              <View style={styles.rowStart}>
                <IconBadge
                  icon={
                    <TrendingUp
                      size={18}
                      color={
                        anomaly.severity === "critical"
                          ? colors.expense
                          : colors.warning
                      }
                    />
                  }
                  tone={anomaly.severity === "critical" ? "danger" : "warning"}
                  size={38}
                />
                <View style={styles.flex}>
                  <Text style={styles.cardTitle}>{anomaly.title}</Text>
                  <Text style={styles.muted}>{anomaly.description}</Text>
                </View>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.muted}>
                  Current: {money(anomaly.currentAmount)} · Baseline:{" "}
                  {money(anomaly.baselineAmount)}
                </Text>
                <Text style={styles.negative}>+{anomaly.deviationPct}%</Text>
              </View>
              {anomaly.transactionId ? (
                <Action
                  title="Inspect transaction"
                  secondary
                  onPress={() =>
                    open(`/screens/transaction/${anomaly.transactionId}`)
                  }
                />
              ) : null}
            </Card>
          ))
        ) : (
          <EmptyState
            title="No unusual spending detected"
            detail="Your spending is within normal range compared to your 3-month baseline."
          />
        )
      ) : (
        <>
          {duplicates.map(({ key, items }) => (
            <Card
              key={key}
              gradient={gradients.danger}
              style={[styles.listCard, styles.duplicateCard]}
            >
              <View style={styles.rowStart}>
                <IconBadge
                  icon={<Copy size={18} color={colors.expense} />}
                  tone="danger"
                  size={38}
                />
                <Text style={styles.warningTitle}>
                  Double payment ho sakta hai
                </Text>
              </View>
              {items.map((item) => (
                <View key={item.id} style={styles.rowBetween}>
                  <Text style={[styles.body, styles.flex]}>
                    {item.name} ·{" "}
                    {new Date(item.date).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                  <Text style={styles.value}>{money(absAmount(item))}</Text>
                </View>
              ))}
              <View style={styles.actionRow}>
                <View style={styles.flex}>
                  <Action
                    title="Ek hata dein"
                    onPress={() =>
                      showConfirm({
                        title: "Remove duplicate?",
                        message: `Delete ${items[1].name} (${money(absAmount(items[1]))})?`,
                        destructive: true,
                        confirmText: "Delete",
                        onConfirm: () => remove(items[1].id),
                      })
                    }
                  />
                </View>
                <View style={styles.flex}>
                  <Action
                    title="Nahi, alag tha"
                    secondary
                    onPress={() => setIgnored((prev) => [...prev, key])}
                  />
                </View>
              </View>
            </Card>
          ))}
          {localUnusual.length > 0 ? (
            localUnusual.map(({ item, median }) => (
              <Card key={item.id} style={styles.listCard}>
                <View style={styles.rowStart}>
                  <IconBadge
                    icon={<TrendingUp size={18} color={colors.warning} />}
                    tone="warning"
                    size={38}
                  />
                  <View style={styles.flex}>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    <Text style={styles.muted}>
                      {item.category} · Typical {money(median)}
                    </Text>
                  </View>
                  <Text style={styles.negative}>{money(absAmount(item))}</Text>
                </View>
              </Card>
            ))
          ) : duplicates.length === 0 ? (
            <EmptyState
              title="No unusual spending detected"
              detail="Your local expenses look consistent."
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}
