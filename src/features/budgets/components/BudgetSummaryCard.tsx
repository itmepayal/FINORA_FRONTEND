import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { SairaText as Text } from "../../../components/SairaText";
import { Card } from "../../../components/ui";
import { formatCurrency } from "../../../store/transactions";
import { colors } from "../../../theme";
import { budgetPlannerStyles as styles } from "../styles/budgetPlannerStyles";

type Props = {
  percent: number;
  totalLimit: number;
  spent: number;
};

export function BudgetSummaryCard({ percent, totalLimit, spent }: Props) {
  return (
    <Card style={styles.summaryCard}>
      <View style={styles.circularWrap}>
        <CircularProgress percent={Math.min(percent, 100)} />
        <View style={styles.circularCenter}>
          <Text style={styles.circularValue}>{percent}%</Text>
          <Text style={styles.circularLabel}>used</Text>
        </View>
      </View>
      <View style={styles.summaryCopy}>
        <Text style={styles.eyebrow}>Total budget</Text>
        <Text style={styles.total}>{formatCurrency(totalLimit)}</Text>
        <Text style={styles.spent}>Spent {formatCurrency(spent)}</Text>
        <Text style={[styles.remaining, spent > totalLimit && { color: colors.expense }]}>
          {spent > totalLimit
            ? `${formatCurrency(spent - totalLimit)} over budget`
            : `${formatCurrency(Math.max(totalLimit - spent, 0))} remaining`}
        </Text>
      </View>
    </Card>
  );
}

function CircularProgress({ percent }: { percent: number }) {
  const size = 132;
  const stroke = 10;
  const circleRadius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * circleRadius;
  const progress = (Math.min(Math.max(percent, 0), 100) / 100) * circumference;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={circleRadius}
        fill="none"
        stroke={colors.cardElevated}
        strokeWidth={stroke}
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={circleRadius}
        fill="none"
        stroke={percent > 100 ? colors.expense : colors.primary}
        strokeWidth={stroke}
        strokeDasharray={`${progress} ${circumference - progress}`}
        strokeLinecap="round"
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}
