import { useEffect, useMemo, useState } from "react";
import { AppState, Pressable, View } from "react-native";
import { router } from "expo-router";
import { ChevronRight, Flame } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useTransactions } from "../../../store/transactions";
import { colors } from "../../../theme";
import { styles as dashStyles } from "../../dashboard/dashboardParts";
import { computeStreakSummary, toLocalDateKey } from "../utils/streakCalculator";

export function DashboardStreakWidget() {
  const transactions = useTransactions((state) => state.transactions);
  const [todayDate, setTodayDate] = useState(() => new Date());

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setTodayDate(new Date());
      }
    });
    return () => sub.remove();
  }, []);

  const summary = useMemo(() => {
    const txDates = transactions
      .map((tx) => toLocalDateKey(new Date(tx.date)))
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k));
    return computeStreakSummary(txDates, todayDate);
  }, [transactions, todayDate]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open Day Streak"
      onPress={() => router.push("/screens/day-streak" as never)}
      style={({ pressed }) => [dashStyles.budgetCard, pressed && dashStyles.pressed]}
    >
      <View style={dashStyles.budgetIcon}>
        <Flame size={20} color={colors.primary} />
      </View>
      <View style={dashStyles.flex}>
        <Text style={dashStyles.greeting}>
          {summary.currentStreak} {summary.currentStreak === 1 ? "day" : "days"} streak
        </Text>
        <Text style={dashStyles.subtle}>
          {summary.todayCompleted
            ? `Completed today · Best ${summary.longestStreak}d`
            : `Add a transaction today · Best ${summary.longestStreak}d`}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.primary} />
    </Pressable>
  );
}
