import { Pressable, View } from "react-native";
import { HandCoins } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import { styles } from "../../../components/shared/ManagementScreenShared";
import type { SharedExpense } from "../../../store/transactions";
import { colors, spacing } from "../../../theme";

export function SplitExpenseCard({
  expense,
  money,
  onSettle,
  onEdit,
  onRemind,
  onDelete,
}: {
  expense: SharedExpense;
  money: (amount: number) => string;
  onSettle: (shareId: string) => void;
  onEdit: () => void;
  onRemind: () => void;
  onDelete: () => void;
}) {
  const unpaid = expense.shares.filter((s) => !s.settled).reduce((sum, s) => sum + s.amount, 0);
  const hasPay = expense.shares.some((s) => s.direction === "pay");

  return (
    <Card style={{ padding: spacing.md }}>
      <View style={styles.eventRow}>
        <View style={styles.eventIcon}><HandCoins size={18} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bodyMedium}>{expense.shares.map((s) => s.person).join(", ")}</Text>
          <Text style={styles.muted}>{expense.title} · {expense.date}</Text>
        </View>
        <Text style={[styles.bodyMedium, { color: hasPay ? colors.expense : colors.primary }]}>{money(unpaid)}</Text>
      </View>
      {expense.shares.map((share) => (
        <View key={share.id} style={styles.splitShare}>
          <Text style={styles.muted}>
            {share.person} · {share.settled ? "Settled" : share.direction === "receive" ? "Money to receive" : "Money to pay"}
          </Text>
          {!share.settled ? (
            <Pressable accessibilityRole="button" onPress={() => onSettle(share.id)}>
              <Text style={styles.link}>Settle</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      <View style={styles.inlineActions}>
        <Pressable onPress={onEdit}><Text style={styles.link}>Edit</Text></Pressable>
        <Pressable onPress={onRemind}><Text style={styles.link}>Send reminder</Text></Pressable>
        <Pressable onPress={onDelete}><Text style={styles.dangerText}>Delete</Text></Pressable>
      </View>
    </Card>
  );
}
