import { View } from "react-native";
import { Sparkles } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Action, Card, EmptyState, HeroCard, Screen } from "../../../components/ui";
import { useTransactions, type Budget } from "../../../store/transactions";
import { colors } from "../../../theme";
import { absAmount, Header, isExpense, monthKey, open, SectionHeader, useMoney } from "../aiShared";
import { styles } from "../aiStyles";

type BudgetSuggestion = { category: string; average: number; suggested: number };

export function SmartBudgetScreen() {
  const money = useMoney();
  const transactions = useTransactions((state) => state.transactions);
  const budgets = useTransactions((state) => state.budgets);
  const addBudget = useTransactions((state) => state.addBudget);
  const updateBudget = useTransactions((state) => state.updateBudget);
  const { toast } = useFeedback();
  const now = new Date();
  const priorMonths = [0, 1, 2].map((offset) => new Date(now.getFullYear(), now.getMonth() - offset - 1, 1));
  const monthsWithData = new Set(
    transactions
      .filter(isExpense)
      .map((item) => monthKey(new Date(item.date)))
      .filter((key) => priorMonths.some((month) => monthKey(month) === key)),
  );
  const suggestions: BudgetSuggestion[] =
    monthsWithData.size < 3
      ? []
      : [...new Set(transactions.filter(isExpense).map((item) => item.category))]
          .map((category) => {
            const amount = transactions
              .filter(
                (item) =>
                  isExpense(item) &&
                  item.category === category &&
                  priorMonths.some((month) => monthKey(new Date(item.date)) === monthKey(month)),
              )
              .reduce((sum, item) => sum + absAmount(item), 0);
            const average = amount / 3;
            return { category, average, suggested: Math.round(average / 500) * 500 };
          })
          .filter((item) => item.average > 0);
  const totalSuggested = suggestions.reduce((sum, item) => sum + item.suggested, 0);

  const apply = () => {
    if (!suggestions.length) return;
    suggestions.forEach((suggestion) => {
      const existing = budgets.find(
        (b) => b.category.toLowerCase() === suggestion.category.toLowerCase() && b.period === "monthly",
      );
      const next: Omit<Budget, "id"> = { category: suggestion.category, limit: suggestion.suggested, period: "monthly" };
      if (existing) updateBudget(existing.id, next);
      else addBudget(next);
    });
    toast.success("Suggested monthly budgets saved.");
  };

  return (
    <Screen>
      <Header title="Smart budget" />
      {suggestions.length ? (
        <>
          <HeroCard style={styles.hero}>
            <View style={styles.rowStart}>
              <Sparkles size={16} color={colors.primary} />
              <Text style={styles.muted}>Suggested monthly budget</Text>
            </View>
            <Text style={styles.heroAmount}>{money(totalSuggested)}</Text>
            <Text style={styles.body}>Based on the previous three complete months of saved expenses.</Text>
          </HeroCard>
          <SectionHeader title="Category wise" hint="3 mahine ka average" />
          {suggestions.map((item) => (
            <Card key={item.category} style={styles.listCard}>
              <View style={styles.rowBetween}>
                <View style={styles.flex}>
                  <Text style={styles.cardTitle}>{item.category}</Text>
                  <Text style={styles.muted}>Average {money(item.average)}</Text>
                </View>
                <View style={styles.suggestBox}>
                  <Text style={styles.suggestValue}>{money(item.suggested)}</Text>
                </View>
              </View>
            </Card>
          ))}
          <Text style={styles.muted}>You can change any amount in Budget Planner after applying.</Text>
          <Action title="Ye budget lagayein" onPress={apply} />
        </>
      ) : (
        <EmptyState
          title="Not enough history for a smart budget"
          detail="A suggestion needs saved expense records from three complete months. No amounts have been estimated."
          action={<Action title="Open Budget Planner" onPress={() => open("/screens/budget-planner")} />}
        />
      )}
      <Action title="Khud edit karein" secondary onPress={() => open("/screens/budget-planner")} />
    </Screen>
  );
}
