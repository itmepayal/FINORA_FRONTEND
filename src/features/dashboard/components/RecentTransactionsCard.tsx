import { View } from "react-native";
import { router } from "expo-router";
import { ReceiptText } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card, RowLink } from "../../../components/ui/index";
import { CategoryIcon } from "../../../components/ui/CategoryIcon";
import { transactionType, type Transaction } from "../../../store/transactions";
import { colors } from "../../../theme";
import { transactionAmountColor } from "../../../utils/transaction-presentation";
import { dayLabel } from "../dashboardUtils";
import { styles } from "../dashboardParts";

interface RecentTransactionsCardProps {
  recent: Transaction[];
  showAmounts: boolean;
  formatMoney: (amount: number) => string;
}

export function RecentTransactionsCard({
  recent,
  showAmounts,
  formatMoney,
}: RecentTransactionsCardProps) {
  return (
    <Card style={styles.transactionCard}>
      {recent.length ? (
        recent.map((transaction, index) => {
          const type = transactionType(transaction);
          const ledgerType = transaction.ledgerType ?? (transaction.type as string);
          const isNeutral =
            type === "transfer" ||
            ledgerType === "opening_balance" ||
            ledgerType === "adjustment" ||
            ledgerType === "reversal" ||
            ledgerType === "liability_payment" ||
            ledgerType === "goal_transfer_in" ||
            ledgerType === "goal_transfer_out" ||
            ledgerType === "goal_allocation" ||
            ledgerType === "goal_release";
          const sign =
            !showAmounts || isNeutral
              ? ""
              : type === "income"
                ? "+"
                : "−";
          const amountColor = isNeutral
            ? colors.info
            : transactionAmountColor(type);
          const iconColor = isNeutral
            ? colors.info
            : type === "expense"
              ? colors.expense
              : colors.income;
          const date = new Date(transaction.date);
          const formattedTime = date
            .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
            .replace(/\s+(am|pm)/i, "\u00A0$1");
          return (
            <RowLink
              key={transaction.id}
              title={transaction.name}
              subtitle={`${transaction.category} · ${dayLabel(date)}, ${formattedTime}`}
              value={`${sign}${formatMoney(Math.abs(transaction.amount))}`}
              valueColor={amountColor}
              icon={
                <CategoryIcon
                  category={transaction.category}
                  color={iconColor}
                />
              }
              last={index === recent.length - 1}
              onPress={() =>
                router.push(`/screens/transaction/${transaction.id}` as never)
              }
            />
          );
        })
      ) : (
        <View style={styles.empty}>
          <ReceiptText size={26} color={colors.textMuted} />
          <Text style={styles.greeting}>No transactions yet</Text>
          <Text style={styles.subtle}>Tap + to add your first one.</Text>
        </View>
      )}
    </Card>
  );
}
