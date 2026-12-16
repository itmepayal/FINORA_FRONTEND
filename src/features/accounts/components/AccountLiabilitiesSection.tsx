import { StyleSheet, View } from "react-native";
import { CreditCard } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Card, SectionHeader } from "../../../components/ui/index";
import { dateLabel, styles } from "../../../components/shared/FeatureScreenShared";
import type { Liability } from "../../../store/transactions";
import { colors, sizes, spacing, typography } from "../../../theme";

type Props = {
  liabilities: Liability[];
  money: (amount: number) => string;
};

export function AccountLiabilitiesSection({ liabilities, money }: Props) {
  const creditCards = liabilities.filter((item) => item.type.toLowerCase().includes("credit"));

  return (
    <>
      <SectionHeader title="Outstanding" right={<Text style={styles.caption}>Tracked liabilities</Text>} />
      <View style={s.list}>
        {creditCards.map((item) => (
          <Card key={item.id}>
            <View style={styles.rowBetween}>
              <View style={styles.rowStart}>
                <View style={[styles.goalIcon, s.iconWrap]}>
                  <CreditCard size={sizes.icon - 2} color={colors.expense} />
                </View>
                <View style={s.meta}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.muted}>
                    Due {item.dueDate ? dateLabel(item.dueDate) : "date not set"}
                  </Text>
                </View>
              </View>
              <Text style={s.amount}>{money(item.balance)}</Text>
            </View>
          </Card>
        ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  list: { gap: spacing.md },
  iconWrap: { backgroundColor: colors.expenseCard },
  meta: { flex: 1, minWidth: 0 },
  amount: { color: colors.expense, ...typography.numeric },
});
