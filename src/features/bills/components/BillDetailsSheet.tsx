import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card } from "../../../components/ui";
import {
  AccountPicker,
  Sheet,
  dateLabel,
  styles as shared,
} from "../../../components/shared/FeatureScreenShared";
import type { BackendBill } from "../../../services/bills/bills.types";
import type { FinanceAccount } from "../../../store/transactions";
import { colors, spacing, typography } from "../../../theme";

type Props = {
  visible: boolean;
  bill: BackendBill | null;
  accounts: FinanceAccount[];
  payAccountId: string;
  loading: boolean;
  paying: boolean;
  error: string | null;
  money: (amount: number) => string;
  onSelectPayAccount: (id: string) => void;
  onRetry: () => void;
  onPay: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

export function BillDetailsSheet({
  visible,
  bill,
  accounts,
  payAccountId,
  loading,
  paying,
  error,
  money,
  onSelectPayAccount,
  onRetry,
  onPay,
  onEdit,
  onDelete,
  onClose,
}: Props) {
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
        <>
          <Card style={s.section}>
            <Text style={shared.caption}>
              {bill.isSubscription ? "Subscription" : "Bill"} ·{" "}
              {bill.recurrence === "once"
                ? "One-time"
                : `Repeats ${bill.recurrence}`}
            </Text>
            <Text style={shared.summaryAmount}>{money(bill.amount)}</Text>
            <View style={shared.rowBetween}>
              <Text
                style={[
                  shared.caption,
                  bill.isOverdue && { color: colors.expense },
                ]}
              >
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
            {bill.paidTransactionId ? (
              <Text style={shared.caption}>
                Transaction ref: {bill.paidTransactionId}
              </Text>
            ) : null}
          </Card>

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
            </>
          ) : null}

          <View style={s.actions}>
            {bill.status === "upcoming" ? (
              <Action
                title="Edit"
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
  actions: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
