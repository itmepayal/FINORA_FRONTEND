import { Pressable, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import { formatCurrency, type Budget } from "../../../store/transactions";
import { colors } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { budgetPlannerStyles as styles } from "../styles/budgetPlannerStyles";
import { formatBudgetMetrics } from "../utils/budgetHelpers";

type Props = {
  budget: Budget;
  title?: string;
  scopeLabel?: string;
  needsScopeSelection?: boolean;
  budgetLimit: number;
  categorySpent: number;
  remainingAmount?: number;
  usagePercent?: number;
  alertStatus?: "ok" | "warning" | "exceeded";
  hideBalance?: boolean;
  editableInPeriod: boolean;
  onPressDetails?: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function BudgetCategoryCard({
  budget,
  title,
  scopeLabel,
  needsScopeSelection = false,
  budgetLimit,
  categorySpent,
  remainingAmount,
  usagePercent,
  alertStatus,
  hideBalance = false,
  editableInPeriod,
  onPressDetails,
  onEdit,
  onDelete,
}: Props) {
  const metrics = formatBudgetMetrics({
    limitAmount: budgetLimit,
    spentAmount: categorySpent,
    remainingAmount,
    utilizationPercent: usagePercent,
  });
  const money = (v: number) =>
    formatFinancialAmount(v, hideBalance, formatCurrency);

  const isExceeded = alertStatus === "exceeded" || metrics.isOverBudget;
  const isWarning = !isExceeded && (alertStatus === "warning" || metrics.percent >= 85);

  return (
    <Card style={styles.categoryCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title ?? budget.category} budget. View details`}
        onPress={onPressDetails ?? onEdit}
        style={styles.cardHeading}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.categoryName} numberOfLines={1}>
            {title ?? budget.category}
          </Text>
          {scopeLabel ? (
            <Text style={styles.muted} numberOfLines={1}>
              {scopeLabel}
            </Text>
          ) : null}
          <Text style={styles.muted}>
            {money(metrics.spent)} of {money(metrics.limit)}
          </Text>
        </View>
        <Text style={[styles.percent, isExceeded && { color: colors.expense }]}>
          {metrics.percent}%
        </Text>
      </Pressable>
      {needsScopeSelection ? (
        <Pressable accessibilityRole="button" onPress={onEdit}>
          <Text style={{ color: colors.warning }}>
            Scope not set — tap to choose categories or All expenses
          </Text>
        </Pressable>
      ) : null}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${metrics.ringPercent}%`,
              backgroundColor: isExceeded
                ? colors.expense
                : isWarning
                  ? colors.warning
                  : colors.primary,
            },
          ]}
        />
      </View>
      <View style={styles.cardHeading}>
        <Text style={[styles.muted, isExceeded && { color: colors.expense }]}>
          {metrics.isOverBudget
            ? `${money(metrics.overspent)} over budget`
            : `${money(metrics.remaining)} left`}
        </Text>
        <View style={styles.inlineActions}>
          <Pressable accessibilityRole="button" onPress={onEdit} hitSlop={10}>
            <Text style={styles.edit}>Edit</Text>
          </Pressable>
          {editableInPeriod ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete ${title ?? budget.category} budget`}
              onPress={onDelete}
              hitSlop={10}
            >
              <Text style={styles.delete}>Delete</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Card>
  );
}
