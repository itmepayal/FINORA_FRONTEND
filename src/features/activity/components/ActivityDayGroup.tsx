import { View } from "react-native";
import { TrendingDown, TrendingUp } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { styles as shared } from "../../../components/shared/FeatureScreenShared";
import { colors } from "../../../theme";
import { styles } from "../activityStyles";
import { groupHeading, type DayGroup } from "../activityUtils";
import { Reveal } from "./ActivityAnimations";
import { ActivityTransactionRow } from "./ActivityTransactionRow";

export function ActivityDayGroup({
  group,
  today,
  feedKey,
  startIndex,
  amountText,
}: {
  group: DayGroup;
  today: Date;
  feedKey: string;
  startIndex: number;
  amountText: (amount: number) => string;
}) {
  return (
    <View style={styles.group}>
      <Reveal trigger={feedKey} index={startIndex}>
        <View style={styles.daySummary}>
          <Text style={shared.sectionHeading}>{groupHeading(group.date, today)}</Text>
          <View style={styles.daySummaryRow}>
            <View style={[styles.daySummaryCard, styles.incomeSummaryCard]}>
              <View style={styles.daySummaryLabelRow}>
                <TrendingUp size={15} color={colors.income} strokeWidth={2.2} />
                <Text numberOfLines={1} style={[styles.daySummaryLabel, { color: colors.income }]}>
                  PROFIT / INCOME
                </Text>
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={[styles.daySummaryAmount, { color: colors.income }]}>
                +{amountText(group.income)}
              </Text>
            </View>
            <View style={[styles.daySummaryCard, styles.expenseSummaryCard]}>
              <View style={styles.daySummaryLabelRow}>
                <TrendingDown size={15} color={colors.expense} strokeWidth={2.2} />
                <Text numberOfLines={1} style={[styles.daySummaryLabel, { color: colors.expense }]}>
                  LOSS / EXPENSE
                </Text>
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={[styles.daySummaryAmount, { color: colors.expense }]}>
                −{amountText(group.expenses)}
              </Text>
            </View>
          </View>
        </View>
      </Reveal>
      {group.items.map((item, index) => (
        <Reveal key={item.id} trigger={feedKey} index={startIndex + 1 + index}>
          <ActivityTransactionRow item={item} last={index === group.items.length - 1} amountText={amountText} />
        </Reveal>
      ))}
    </View>
  );
}
