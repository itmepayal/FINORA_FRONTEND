import { View } from "react-native";
import { Utensils } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { formatCurrency } from "../../../store/transactions";
import { colors } from "../../../theme";
import { styles } from "../assistantStyles";

export function AssistantSummaryCard({
  monthName,
  foodSpendText,
  foodSpend,
  foodLimit,
  budgetPercent,
  foodShare,
  overBudget,
  showBudgetStats,
}: {
  monthName: string;
  foodSpendText: string;
  foodSpend: number;
  foodLimit: number;
  budgetPercent: number;
  foodShare: number | null;
  overBudget: boolean;
  showBudgetStats: boolean;
}) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryAccent} />
      <View style={styles.summaryTop}>
        <View style={styles.summaryIcon}><Utensils size={18} color={colors.primary} /></View>
        <View style={styles.summaryTitleWrap}>
          <Text style={styles.summaryTitle}>Food kharch</Text>
          <Text style={styles.muted}>{monthName} ab tak</Text>
        </View>
        {showBudgetStats ? (
          <View style={[styles.pill, overBudget ? styles.pillOver : null]}>
            <View style={[styles.pillDot, overBudget ? styles.pillDotOver : null]} />
            <Text style={[styles.pillText, overBudget ? styles.pillTextOver : null]}>
              {overBudget ? "Over budget" : "On track"}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.amount}>{foodSpendText}</Text>
      {showBudgetStats ? (
        <>
          <View style={styles.progressWrap}>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`Food budget used: ${budgetPercent}%`}
              accessibilityValue={{ min: 0, max: 100, now: Math.min(budgetPercent, 100) }}
              style={styles.progressTrack}
            >
              <View style={[styles.progressFill, overBudget && styles.progressOver, { width: `${Math.min(budgetPercent, 100)}%` }]} />
            </View>
            <Text style={[styles.progressLabel, overBudget && styles.statValueOver]}>{budgetPercent}%</Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Budget</Text>
              <Text style={styles.statValue}>{formatCurrency(foodLimit)}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Used</Text>
              <Text style={[styles.statValue, overBudget && styles.statValueOver]}>{budgetPercent}%</Text>
            </View>
            {foodShare !== null ? (
              <>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statLabel}>Kul kharch mein</Text>
                  <Text style={styles.statValue}>{foodShare}%</Text>
                </View>
              </>
            ) : null}
          </View>
        </>
      ) : null}
      {foodLimit <= 0 ? <Text style={styles.muted}>Food budget abhi set nahi hai.</Text> : null}
      {foodSpend === 0 ? <Text style={styles.muted}>Is mahine abhi food expense record nahi hua.</Text> : null}
    </View>
  );
}
