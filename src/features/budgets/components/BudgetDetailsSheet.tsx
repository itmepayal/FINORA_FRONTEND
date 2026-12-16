import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card } from "../../../components/ui";
import {
  Sheet,
  dateLabel,
  styles as shared,
} from "../../../components/shared/FeatureScreenShared";
import type {
  BudgetDetailResponse,
  BudgetPaginationMeta,
  BudgetProgressResponse,
  BudgetRecentTransaction,
} from "../../../services/budgets/budgets.types";
import { colors, spacing, typography } from "../../../theme";

type Props = {
  visible: boolean;
  details: BudgetDetailResponse | null;
  progress?: BudgetProgressResponse | null;
  transactions?: BudgetRecentTransaction[];
  transactionsPagination?: BudgetPaginationMeta | null;
  loadingMoreTransactions?: boolean;
  loading: boolean;
  error: string | null;
  money: (amount: number) => string;
  onLoadMoreTransactions?: () => void;
  onRetry: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

export function BudgetDetailsSheet({
  visible,
  details,
  progress = null,
  transactions,
  transactionsPagination = null,
  loadingMoreTransactions = false,
  loading,
  error,
  money,
  onLoadMoreTransactions,
  onRetry,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const budget = details?.budget ?? null;
  const title =
    budget?.name || budget?.category?.name || "Budget details";

  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      {loading && !budget ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : error && !budget ? (
        <View style={s.section}>
          <Text style={s.errorText}>{error}</Text>
          <Action title="Retry" secondary onPress={onRetry} />
        </View>
      ) : budget ? (
        <>
          <Card style={s.section}>
            <Text style={shared.caption}>
              {budget.category?.name ?? "Overall"} · {budget.period}
            </Text>
            <Text style={shared.summaryAmount}>{money(budget.limitAmount)}</Text>
            <View style={shared.rowBetween}>
              <Text style={shared.caption}>
                Spent {money(budget.spentAmount)} ({budget.utilizationPercent}%)
              </Text>
              <Text
                style={[
                  shared.caption,
                  {
                    color:
                      budget.alertStatus === "exceeded"
                        ? colors.expense
                        : budget.alertStatus === "warning"
                          ? colors.warning
                          : colors.primary,
                  },
                ]}
              >
                {budget.alertStatus === "exceeded"
                  ? `${money(budget.overspentAmount)} over`
                  : `${money(budget.remainingAmount)} left`}
              </Text>
            </View>
            <Text style={shared.caption}>
              Alert threshold: {budget.alertThresholdPercent}% · Status:{" "}
              {budget.alertStatus.toUpperCase()}
            </Text>
            {progress ? (
              <Text style={shared.caption}>
                Daily avg {money(progress.dailyAverageSpending)}/day · Day{" "}
                {progress.budgetStatus.elapsedDays} of{" "}
                {progress.budgetStatus.totalDays}
                {progress.alertThresholdStatus.nextThreshold !== null
                  ? ` · Next alert ${progress.alertThresholdStatus.nextThreshold}%`
                  : ""}
              </Text>
            ) : null}
          </Card>

          <Text style={shared.sectionHeading}>Matching expenses</Text>
          {(transactions && transactions.length > 0
            ? transactions
            : details?.recentTransactions ?? []
          ).length ? (
            <>
              {(transactions && transactions.length > 0
                ? transactions
                : details?.recentTransactions ?? []
              ).map((tx) => (
                <View key={tx._id} style={shared.rowBetween}>
                  <View style={s.txMeta}>
                    <Text style={shared.cardTitle} numberOfLines={1}>
                      {tx.name}
                    </Text>
                    <Text style={shared.caption}>{dateLabel(tx.occurredAt)}</Text>
                  </View>
                  <Text style={s.txAmount}>−{money(tx.amount)}</Text>
                </View>
              ))}
              {transactionsPagination?.hasNextPage && onLoadMoreTransactions ? (
                <Action
                  title={
                    loadingMoreTransactions
                      ? "Loading..."
                      : "Load more expenses"
                  }
                  secondary
                  disabled={loadingMoreTransactions}
                  onPress={onLoadMoreTransactions}
                />
              ) : null}
            </>
          ) : (
            <Text style={shared.muted}>
              No expenses recorded in this budget window yet.
            </Text>
          )}

          <View style={s.actions}>
            <Action title="Edit budget" secondary onPress={onEdit} style={s.flex} />
            <Action
              title="Delete"
              destructive
              onPress={onDelete}
              style={s.flex}
            />
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

const s = StyleSheet.create({
  section: { gap: spacing.xs },
  errorText: { color: colors.expense, ...typography.caption },
  txMeta: { flex: 1, minWidth: 0 },
  txAmount: { color: colors.expense, ...typography.numeric },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  flex: { flex: 1 },
});
