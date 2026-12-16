import { Pressable, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import { formatCurrency, type Budget } from "../../../store/transactions";
import { colors } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { budgetPlannerStyles as styles } from "../styles/budgetPlannerStyles";

type Props = {
  budget: Budget;
  title?: string;
  budgetLimit: number;
  categorySpent: number;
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
  budgetLimit,
  categorySpent,
  usagePercent,
  alertStatus,
  hideBalance = false,
  editableInPeriod,
  onPressDetails,
  onEdit,
  onDelete,
}: Props) {
  const usage =
    typeof usagePercent === "number"
      ? Math.round(usagePercent)
      : budgetLimit > 0
        ? Math.round((categorySpent / budgetLimit) * 100)
        : 0;
  const left = Math.max(budgetLimit - categorySpent, 0);
  const money = (v: number) =>
    formatFinancialAmount(v, hideBalance, formatCurrency);

  const isExceeded = alertStatus === "exceeded" || usage >= 100;
  const isWarning = !isExceeded && (alertStatus === "warning" || usage >= 85);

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
          <Text style={styles.muted}>
            {money(categorySpent)} of {money(budgetLimit)}
          </Text>
        </View>
        <Text style={[styles.percent, isExceeded && { color: colors.expense }]}>
          {usage}%
        </Text>
      </Pressable>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.min(usage, 100)}%`,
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
        <Text style={styles.muted}>
          {isExceeded ? "Over budget" : `${money(left)} left`}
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
