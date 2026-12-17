import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, Chip } from "../../../components/ui";
import {
  AccountPicker,
  Sheet,
  dateLabel,
  styles as shared,
} from "../../../components/shared/FeatureScreenShared";
import type { BackendBill } from "../../../services/bills/bills.types";
import type { FinanceAccount } from "../../../store/transactions";
import { buildPriceHistoryRows } from "../utils/billHelpers";
import { colors, radius, spacing, typography } from "../../../theme";

type Props = {
  visible: boolean;
  bill: BackendBill | null;
  accounts: FinanceAccount[];
  payAccountId: string;
  loading: boolean;
  paying: boolean;
  updatingLifecycle?: boolean;
  error: string | null;
  money: (amount: number) => string;
  onSelectPayAccount: (id: string) => void;
  onRetry: () => void;
  onPay: () => void;
  onPauseSubscription?: () => void;
  onResumeSubscription?: () => void;
  onCancelSubscription?: () => void;
  onUndoPayment?: () => void;
  onSnooze?: () => void;
  onRestore?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

function priorityColor(priority?: BackendBill["priority"]): string {
  if (priority === "high") return colors.expense;
  if (priority === "low") return colors.textSecondary;
  return colors.warning;
}

function formatRecurrenceLabel(bill: BackendBill): string {
  if (bill.recurrence === "once") return "One-time";
  if (bill.recurrence === "custom") {
    if (bill.intervalMonths && bill.intervalMonths > 0) {
      return `Every ${bill.intervalMonths} ${bill.intervalMonths === 1 ? "month" : "months"}`;
    }
    const days = bill.intervalDays && bill.intervalDays > 0 ? bill.intervalDays : 30;
    return `Every ${days} ${days === 1 ? "day" : "days"}`;
  }
  if (bill.recurrence === "biweekly") return "Every 2 weeks";
  if (bill.recurrence === "half_yearly") return "Every 6 months";
  return `Repeats ${bill.recurrence}`;
}

export function BillDetailsSheet({
  visible,
  bill,
  accounts,
  payAccountId,
  loading,
  paying,
  updatingLifecycle,
  error,
  money,
  onSelectPayAccount,
  onRetry,
  onPay,
  onPauseSubscription,
  onResumeSubscription,
  onCancelSubscription,
  onUndoPayment,
  onSnooze,
  onRestore,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const [nowMs] = useState(() => Date.now());
  const isDeleted = Boolean(bill?.deletedAt);
  const priceRows = bill
    ? buildPriceHistoryRows(bill.priceHistory, bill.amount)
    : [];
  const selectedAccountName = bill?.accountId
    ? accounts.find((a) => a.id === bill.accountId)?.name ?? "Linked account"
    : "No account linked";
  const snoozeActive =
    Boolean(bill?.snoozedUntil) &&
    new Date(bill?.snoozedUntil ?? 0).getTime() > nowMs;
  const trialExpired =
    Boolean(bill?.trialEndsAt) &&
    new Date(bill?.trialEndsAt ?? 0).getTime() < nowMs;

  return (
    <Sheet
      visible={visible}
      title={bill?.name ?? "Bill details"}
      onClose={onClose}
    >
      {loading && !bill ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : error && !bill ? (
        <View style={s.section}>
          <Text style={s.errorText}>{error}</Text>
          <Action title="Retry" secondary onPress={onRetry} />
        </View>
      ) : bill ? (
        <View style={s.container}>
          {/* 1. Bill Overview */}
          <Card style={s.section}>
            <View style={shared.rowBetween}>
              <Text style={shared.caption}>
                {bill.isSubscription
                  ? `Subscription · ${(bill.subscriptionStatus ?? "active").toUpperCase()}`
                  : "Bill"}
              </Text>
              <View
                style={[
                  s.statusPill,
                  {
                    borderColor:
                      bill.status === "paid"
                        ? colors.income
                        : bill.isOverdue
                          ? colors.expense
                          : colors.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    s.statusPillText,
                    {
                      color:
                        bill.status === "paid"
                          ? colors.income
                          : bill.isOverdue
                            ? colors.expense
                            : colors.primary,
                    },
                  ]}
                >
                  {isDeleted
                    ? "DELETED"
                    : bill.status === "paid"
                      ? "PAID"
                      : bill.isOverdue
                        ? "OVERDUE"
                        : "UPCOMING"}
                </Text>
              </View>
            </View>
            <Text style={shared.summaryAmount}>{money(bill.amount)}</Text>
            {bill.vendor ? (
              <Text style={shared.caption}>Payee: {bill.vendor}</Text>
            ) : null}
            {bill.notes ? (
              <Text style={shared.caption}>Note: {bill.notes}</Text>
            ) : null}
          </Card>

          {/* 2. Payment Information */}
          <Card style={s.section}>
            <Text style={s.sectionTitle}>Payment information</Text>
            <View style={shared.rowBetween}>
              <Text style={shared.caption}>
                {bill.status === "paid"
                  ? `Paid ${bill.paidAt ? dateLabel(bill.paidAt) : dateLabel(bill.dueDate)}`
                  : bill.isOverdue
                    ? `Overdue · Due ${dateLabel(bill.dueDate)}`
                    : `Due ${dateLabel(bill.dueDate)}`}
              </Text>
              <Text style={shared.caption}>
                Reminder: {bill.reminderDays}d before
              </Text>
            </View>
            <Text style={shared.caption}>Account: {selectedAccountName}</Text>
            {bill.paidTransactionId ? (
              <Text style={shared.caption}>
                Transaction ref: {bill.paidTransactionId}
              </Text>
            ) : null}
          </Card>

          {/* 3. Recurrence Details */}
          <Card style={s.section}>
            <Text style={s.sectionTitle}>Recurrence details</Text>
            <Text style={shared.caption}>{formatRecurrenceLabel(bill)}</Text>
            {bill.endOfMonth ? (
              <Text style={shared.caption}>
                End-of-month billing enabled (clamps to month end)
              </Text>
            ) : null}
            {bill.maxOccurrences ? (
              <Text style={shared.caption}>
                Occurrence {bill.occurrenceCount ?? 1} of {bill.maxOccurrences}
              </Text>
            ) : bill.recurrence !== "once" ? (
              <Text style={shared.caption}>
                Occurrence #{bill.occurrenceCount ?? 1}
              </Text>
            ) : null}
            {bill.endDate ? (
              <Text style={shared.caption}>
                Ends on {dateLabel(bill.endDate)}
              </Text>
            ) : null}
          </Card>

          {/* 4. Subscription Trial */}
          {bill.trialEndsAt ? (
            <Card style={s.section}>
              <Text style={s.sectionTitle}>Subscription trial</Text>
              <Text
                style={[
                  shared.caption,
                  { color: trialExpired ? colors.textMuted : colors.warning },
                ]}
              >
                {trialExpired
                  ? `Trial ended on ${dateLabel(bill.trialEndsAt)}`
                  : `Free trial ends on ${dateLabel(bill.trialEndsAt)}`}
              </Text>
              {!trialExpired ? (
                <Text style={shared.caption}>
                  Trial reminder active ({bill.reminderDays}d before trial end)
                </Text>
              ) : null}
            </Card>
          ) : null}

          {/* 5. Priority and Tags */}
          <Card style={s.section}>
            <Text style={s.sectionTitle}>Priority & tags</Text>
            <View style={shared.rowBetween}>
              <Text style={shared.caption}>Priority</Text>
              <Text
                style={[
                  s.priorityBadge,
                  { color: priorityColor(bill.priority) },
                ]}
              >
                {(bill.priority ?? "medium").toUpperCase()}
              </Text>
            </View>
            {bill.tags && bill.tags.length > 0 ? (
              <View style={shared.chipRow}>
                {bill.tags.map((tag) => (
                  <Chip key={tag} text={`#${tag}`} active={false} onPress={() => undefined} />
                ))}
              </View>
            ) : (
              <Text style={shared.caption}>No tags added</Text>
            )}
          </Card>

          {/* 6. Price History */}
          {priceRows.length > 0 ? (
            <Card style={s.section}>
              <Text style={s.sectionTitle}>Price history</Text>
              {priceRows.map((row, idx) => {
                const sign = row.deltaAmount >= 0 ? "+" : "-";
                return (
                  <View key={`${row.changedAt}-${idx}`} style={shared.rowBetween}>
                    <Text style={shared.caption}>
                      {dateLabel(row.changedAt)}: {money(row.previousAmount)} →{" "}
                      {money(row.newAmount)}
                    </Text>
                    <Text
                      style={[
                        shared.caption,
                        {
                          color:
                            row.deltaAmount > 0 ? colors.expense : colors.income,
                        },
                      ]}
                    >
                      {sign}
                      {money(Math.abs(row.deltaAmount))}
                    </Text>
                  </View>
                );
              })}
            </Card>
          ) : null}

          {/* 7. Snooze Information */}
          {bill.snoozedUntil ? (
            <Card style={s.section}>
              <Text style={s.sectionTitle}>Snooze information</Text>
              <Text
                style={[
                  shared.caption,
                  { color: snoozeActive ? colors.warning : colors.textMuted },
                ]}
              >
                {snoozeActive
                  ? `Reminders snoozed until ${dateLabel(bill.snoozedUntil)}`
                  : `Previous snooze ended ${dateLabel(bill.snoozedUntil)}`}
              </Text>
            </Card>
          ) : null}

          {/* 8. Cancellation Information */}
          {bill.subscriptionStatus === "cancelled" || bill.cancellationReason ? (
            <Card style={s.section}>
              <Text style={s.sectionTitle}>Cancellation information</Text>
              {bill.cancelledAt ? (
                <Text style={shared.caption}>
                  Cancelled on {dateLabel(bill.cancelledAt)}
                </Text>
              ) : null}
              <Text style={shared.caption}>
                Reason: {bill.cancellationReason ?? "No reason recorded"}
              </Text>
            </Card>
          ) : null}

          {/* 9. Available Actions */}
          {isDeleted ? (
            onRestore ? (
              <Action
                title="Restore bill"
                loading={Boolean(updatingLifecycle)}
                disabled={Boolean(updatingLifecycle)}
                onPress={onRestore}
              />
            ) : null
          ) : (
            <>
              {bill.status === "upcoming" ? (
                <>
                  <Text style={shared.fieldLabel}>Pay from account</Text>
                  <AccountPicker
                    accounts={accounts}
                    selectedId={payAccountId}
                    onSelect={onSelectPayAccount}
                  />
                  <Action
                    title="Mark as paid"
                    loading={paying}
                    disabled={paying || !payAccountId}
                    onPress={onPay}
                  />
                  {onSnooze ? (
                    <Action
                      title="Snooze reminder (1–30 days)"
                      secondary
                      disabled={Boolean(updatingLifecycle)}
                      onPress={onSnooze}
                    />
                  ) : null}
                </>
              ) : null}

              {bill.isSubscription && bill.subscriptionStatus !== "cancelled" ? (
                <View style={s.actions}>
                  {bill.subscriptionStatus === "paused" ? (
                    <Action
                      title="Resume"
                      secondary
                      disabled={Boolean(updatingLifecycle)}
                      onPress={() => onResumeSubscription?.()}
                      style={s.flex}
                    />
                  ) : (
                    <Action
                      title="Pause"
                      secondary
                      disabled={Boolean(updatingLifecycle)}
                      onPress={() => onPauseSubscription?.()}
                      style={s.flex}
                    />
                  )}
                  <Action
                    title="Cancel sub"
                    destructive
                    disabled={Boolean(updatingLifecycle)}
                    onPress={() => onCancelSubscription?.()}
                    style={s.flex}
                  />
                </View>
              ) : null}

              <View style={s.actions}>
                <Action
                  title={bill.status === "paid" ? "Edit note/reminder" : "Edit"}
                  secondary
                  onPress={onEdit}
                  style={s.flex}
                />
                {bill.status === "paid" ? (
                  <Action
                    title="Undo payment"
                    destructive
                    disabled={Boolean(updatingLifecycle)}
                    onPress={() => onUndoPayment?.()}
                    style={s.flex}
                  />
                ) : (
                  <Action
                    title="Delete"
                    destructive
                    onPress={onDelete}
                    style={s.flex}
                  />
                )}
              </View>
            </>
          )}
        </View>
      ) : null}
    </Sheet>
  );
}

const s = StyleSheet.create({
  container: { gap: spacing.sm },
  section: { gap: spacing.xs },
  sectionTitle: { color: colors.text, ...typography.bodyMedium },
  statusPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  statusPillText: { ...typography.caption, fontSize: 11 },
  priorityBadge: { ...typography.caption, fontWeight: "600" },
  errorText: { color: colors.expense, ...typography.caption },
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
