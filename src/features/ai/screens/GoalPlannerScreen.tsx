import { useState } from "react";
import { View } from "react-native";
import { Sparkles, Target } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import { Action, Card, Chip, EmptyState, HeroCard, Progress, Screen } from "../../../components/ui";
import { useTransactions } from "../../../store/transactions";
import { colors } from "../../../theme";
import { Header, IconBadge, InfoNote, open, Pill, SectionHeader, useMoney } from "../aiShared";
import { styles } from "../aiStyles";

export function GoalPlannerScreen() {
  const money = useMoney();
  const goals = useTransactions((state) => state.goals);
  const updateGoal = useTransactions((state) => state.updateGoal);
  const { toast } = useFeedback();
  const [months, setMonths] = useState(6);
  const goal = goals[0];
  const savedPercent = goal && goal.target > 0 ? Math.min(100, Math.round((goal.saved / goal.target) * 100)) : 0;
  const monthlyAmount = goal ? Math.ceil(Math.max(goal.target - goal.saved, 0) / months) : 0;

  const savePlan = () => {
    if (!goal) return;
    updateGoal(goal.id, { ...goal, monthlyContribution: monthlyAmount });
    toast.success("Monthly goal plan saved.");
  };

  return (
    <Screen>
      <Header title="Goal planner" />
      {goal ? (
        <>
          <Card style={styles.listCard}>
            <View style={styles.rowBetween}>
              <View style={styles.rowStart}>
                <IconBadge icon={<Target size={20} color={colors.primary} />} size={40} />
                <Text style={styles.cardTitle}>{goal.name}</Text>
              </View>
              <Text style={styles.positive}>{savedPercent}%</Text>
            </View>
            <Progress value={savedPercent} />
            <View style={styles.rowBetween}>
              <Text style={styles.muted}>Saved {money(goal.saved)}</Text>
              <Text style={styles.muted}>Target {money(goal.target)}</Text>
            </View>
          </Card>
          <SectionHeader title="Kitne mahine mein poora karna hai?" />
          <View style={styles.monthChoices}>
            {[6, 10, 12].map((value) => (
              <Chip key={value} text={`${value} mahine`} active={months === value} onPress={() => setMonths(value)} />
            ))}
          </View>
          <HeroCard style={styles.heroCenter}>
            <Text style={styles.mutedCenter}>Har mahine bachayein</Text>
            <Text style={styles.goalMonthly}>{money(monthlyAmount)}</Text>
            <Pill text={`${months} mahine ka plan`} />
          </HeroCard>
          <InfoNote
            icon={<Sparkles size={18} color={colors.primary} />}
            text="Personalized saving tips are unavailable until an AI service is connected."
          />
          <Action title="Plan save karein" onPress={savePlan} />
          <Action title="Manage goals" secondary onPress={() => open("/screens/savings-goals")} />
        </>
      ) : (
        <EmptyState
          title="No savings goal yet"
          detail="Create a savings goal first to plan a monthly contribution."
          action={<Action title="Create a goal" onPress={() => open("/screens/savings-goals")} />}
        />
      )}
    </Screen>
  );
}
