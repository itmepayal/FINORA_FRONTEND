import { View } from "react-native";
import { AlertTriangle } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, EmptyState, HeroCard, Progress, Screen } from "../../../components/ui";
import { useTransactions } from "../../../store/transactions";
import { colors } from "../../../theme";
import { absAmount, Header, monthExpenses, open, StatTile, useMoney } from "../aiShared";
import { styles } from "../aiStyles";

export function BudgetAlertScreen() {
  const money = useMoney();
  const transactions = useTransactions((state) => state.transactions);
  const budgets = useTransactions((state) => state.budgets);
  const now = new Date();
  const elapsedDays = now.getDate();
  const daysRemaining = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - elapsedDays;
  const alerts = budgets
    .filter((budget) => budget.period === "monthly")
    .map((budget) => {
      const spent = monthExpenses(transactions, now)
        .filter((item) => item.category.toLowerCase() === budget.category.toLowerCase())
        .reduce((sum, item) => sum + absAmount(item), 0);
      const projected = elapsedDays > 0 ? (spent / elapsedDays) * (elapsedDays + daysRemaining) : spent;
      return { budget, spent, projected, remaining: Math.max(0, budget.limit - spent) };
    })
    .filter((item) => item.projected > item.budget.limit)
    .sort((a, b) => b.projected / b.budget.limit - a.projected / a.budget.limit);
  const alert = alerts[0];
  const dailyLimit = alert && daysRemaining > 0 ? alert.remaining / daysRemaining : 0;

  return (
    <Screen>
      <Header title="Budget alert" />
      {alert ? (
        <>
          <View style={styles.centerBlock}>
            <View style={styles.alertHalo}>
              <View style={styles.alertCore}>
                <AlertTriangle size={30} color={colors.background} />
              </View>
            </View>
            <Text style={styles.alertTitle}>{alert.budget.category} budget may run out before month end</Text>
            <Text style={styles.mutedCenter}>Based on the spending pace in your saved transactions</Text>
          </View>
          <Card style={styles.listCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{money(alert.spent)} kharch</Text>
              <Text style={styles.muted}>of {money(alert.budget.limit)}</Text>
            </View>
            <Progress value={Math.min((alert.spent / alert.budget.limit) * 100, 100)} color={colors.warning} />
            <View style={styles.statRow}>
              <StatTile label="Bache" value={money(alert.remaining)} />
              <StatTile label="Din baaki" value={`${daysRemaining}`} />
              <StatTile label="Estimate" value={money(alert.projected)} tone="warning" />
            </View>
          </Card>
          <HeroCard style={styles.hero}>
            <Text style={styles.muted}>Mahine bhar chalane ke liye</Text>
            <Text style={styles.heroAmount}>{money(dailyLimit)} / din</Text>
          </HeroCard>
        </>
      ) : (
        <EmptyState
          title="No budget alerts"
          detail="Your saved monthly budgets are not projected to exceed their limits at the current spending pace."
        />
      )}
      <Action title="Daily limit set karein" onPress={() => open("/screens/budget-planner")} />
      <Action title="Budget badlein" secondary onPress={() => open("/screens/budget-planner")} />
    </Screen>
  );
}
