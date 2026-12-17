import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, Progress } from "../../../components/ui";
import {
  Sheet,
  dateLabel,
  styles as shared,
} from "../../../components/shared/FeatureScreenShared";
import type {
  GoalContribution,
  GoalDetailResponse,
  GoalPaginationMeta,
  GoalProgressResponse,
  GoalStatus,
} from "../../../services/goals/goals.types";
import { colors, spacing, typography } from "../../../theme";

type Props = {
  visible: boolean;
  details: GoalDetailResponse | null;
  progress: GoalProgressResponse | null;
  contributions: GoalContribution[];
  pagination: GoalPaginationMeta | null;
  loading: boolean;
  loadingMore: boolean;
  updatingStatus: boolean;
  error: string | null;
  money: (amount: number) => string;
  onRetry: () => void;
  onLoadMore: () => void;
  onChangeStatus: (status: GoalStatus) => void;
  onDeleteContribution?: (contribution: GoalContribution) => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

export function GoalDetailsSheet({
  visible,
  details,
  progress,
  contributions,
  pagination,
  loading,
  loadingMore,
  updatingStatus,
  error,
  money,
  onRetry,
  onLoadMore,
  onChangeStatus,
  onDeleteContribution,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const goal = details?.goal ?? null;
  const pct = progress?.progressPercent ?? goal?.progressPercent ?? 0;
  const remaining = progress?.remainingAmount ?? goal?.remainingAmount ?? 0;
  const monthsLeft =
    progress?.estimatedMonthsLeft ?? goal?.estimatedMonthsLeft ?? null;

  return (
    <Sheet
      visible={visible}
      title={goal?.name ?? "Goal details"}
      onClose={onClose}
    >
      {loading && !goal ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : error && !goal ? (
        <View style={s.section}>
          <Text style={s.errorText}>{error}</Text>
          <Action title="Retry" secondary onPress={onRetry} />
        </View>
      ) : goal ? (
        <>
          <Card style={s.section}>
            <View style={shared.rowBetween}>
              <Text style={shared.caption}>
                Status: {goal.status.toUpperCase()}
              </Text>
              <Text style={shared.percent}>{Math.round(pct)}%</Text>
            </View>
            <Text style={shared.summaryAmount}>
              {money(goal.savedAmount)} of {money(goal.targetAmount)}
            </Text>
            <Progress
              value={Math.min(100, Math.round(pct))}
              color={pct >= 100 ? colors.success : colors.primary}
            />
            <View style={shared.rowBetween}>
              <Text style={shared.caption}>
                {remaining <= 0
                  ? "Completed · ₹0/mo"
                  : `${money(remaining)} remaining`}
              </Text>
              {remaining > 0 && goal.isOverdue ? (
                <Text style={[shared.caption, { color: colors.expense }]}>
                  Overdue · {money(goal.monthlyRequired ?? remaining)}
                </Text>
              ) : remaining > 0 &&
                typeof goal.monthlyRequired === "number" &&
                goal.monthlyRequired > 0 ? (
                <Text style={shared.caption}>
                  {money(goal.monthlyRequired)}/mo required
                </Text>
              ) : monthsLeft !== null && remaining > 0 ? (
                <Text style={shared.caption}>~{monthsLeft} mo left</Text>
              ) : null}
            </View>
          </Card>

          <Text style={shared.sectionHeading}>Lifecycle actions</Text>
          <View style={s.actions}>
            {goal.status !== "completed" ? (
              <Action
                title="Mark complete"
                secondary
                disabled={updatingStatus}
                onPress={() => onChangeStatus("completed")}
                style={s.flex}
              />
            ) : (
              <Action
                title="Reactivate"
                secondary
                disabled={updatingStatus}
                onPress={() => onChangeStatus("active")}
                style={s.flex}
              />
            )}
            {goal.status !== "archived" ? (
              <Action
                title="Archive"
                secondary
                disabled={updatingStatus}
                onPress={() => onChangeStatus("archived")}
                style={s.flex}
              />
            ) : (
              <Action
                title="Restore"
                secondary
                disabled={updatingStatus}
                onPress={() => onChangeStatus("active")}
                style={s.flex}
              />
            )}
          </View>

          <Text style={shared.sectionHeading}>Contribution history</Text>
          {contributions.length === 0 ? (
            <Text style={shared.muted}>No contributions recorded yet.</Text>
          ) : (
            contributions.map((item) => (
              <View key={item._id} style={shared.rowBetween}>
                <View style={s.meta}>
                  <Text style={shared.cardTitle}>
                    {item.direction === "allocate" ? "Allocated" : "Released"}
                  </Text>
                  <Text style={shared.caption}>
                    {dateLabel(item.createdAt)}
                    {item.note ? ` · ${item.note}` : ""}
                  </Text>
                </View>
                <View style={s.contribRight}>
                  <Text
                    style={[
                      s.amount,
                      {
                        color:
                          item.direction === "allocate"
                            ? colors.income
                            : colors.expense,
                      },
                    ]}
                  >
                    {item.direction === "allocate" ? "+" : "−"}
                    {money(item.amount)}
                  </Text>
                  {onDeleteContribution ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete contribution"
                      hitSlop={8}
                      onPress={() => onDeleteContribution(item)}
                    >
                      <Trash2 size={16} color={colors.expense} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))
          )}

          {pagination?.hasNextPage ? (
            <Action
              title={loadingMore ? "Loading..." : "Load more"}
              secondary
              disabled={loadingMore}
              onPress={onLoadMore}
            />
          ) : null}

          <View style={s.actions}>
            {goal.status === "active" ? (
              <Action
                title="Edit goal"
                secondary
                onPress={onEdit}
                style={s.flex}
              />
            ) : null}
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
  meta: { flex: 1, minWidth: 0 },
  contribRight: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  amount: { ...typography.numeric },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
