import { useMemo, useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Leaf } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Screen, Title } from "../../../components/ui";
import { formatCurrency, transactionType, useTransactions } from "../../../store/transactions";
import { colors } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { buildAnswer, findBudget, formatTime, inCategory, sumAmounts } from "../../ai/assistantEngine";
import { styles } from "../../ai/assistantStyles";
import { AssistantSummaryCard } from "../../ai/components/AssistantSummaryCard";
import { AssistantFooter } from "../../ai/components/AssistantFooter";

export function FinanceAssistantScreen() {
  const transactions = useTransactions((state) => state.transactions);
  const budgets = useTransactions((state) => state.budgets);
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const [draft, setDraft] = useState("");
  const [questions, setQuestions] = useState<{ id: number; text: string; at: number }[]>([]);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const nextId = useRef(0);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthName = now.toLocaleDateString("en-IN", { month: "long" });

  const expenses = useMemo(
    () => transactions.filter((t) => {
      const date = new Date(t.date);
      return transactionType(t) === "expense" && date.getFullYear() === year && date.getMonth() === month;
    }),
    [transactions, year, month],
  );
  const categories = useMemo(
    () => [...new Set([...budgets, ...transactions].map((item) => item.category))].filter(Boolean),
    [budgets, transactions],
  );

  const money = (value: number) => formatFinancialAmount(value, hideBalance, formatCurrency);
  const foodSpend = sumAmounts(inCategory(expenses, "food"));
  const totalSpend = sumAmounts(expenses);
  const foodLimit = findBudget(budgets, "food")?.limit ?? 0;
  const budgetPercent = foodLimit > 0 ? Math.round((foodSpend / foodLimit) * 100) : 0;
  const foodShare = totalSpend > 0 ? Math.round((foodSpend / totalSpend) * 100) : null;
  const overBudget = foodLimit > 0 && foodSpend > foodLimit;
  const canSend = draft.trim().length > 0;
  const showBudgetStats = foodLimit > 0 && !hideBalance;

  const ask = (value: string) => {
    const text = value.trim();
    if (!text) return;
    nextId.current += 1;
    setQuestions((current) => [...current, { id: nextId.current, text, at: Date.now() }]);
    setDraft("");
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={styles.header}><Title title="Finora AI" back fallback="/(tabs)" /></View>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.conversation}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => { if (questions.length > 0) scrollRef.current?.scrollToEnd({ animated: true }); }}
        >
          <View style={styles.profileCard}>
            <View style={styles.profileGlow} />
            <View style={styles.profileRing}>
              <View style={styles.profileIcon}><Leaf size={26} color={colors.primary} fill={colors.primary} /></View>
              <View style={styles.onlineDot} />
            </View>
            <View style={styles.profileText}>
              <Text style={styles.profileName}>Finora AI</Text>
              <Text style={styles.profileSub}>Aapka personal finance saathi</Text>
              <View style={styles.statusRow}><View style={styles.statusDot} /><Text style={styles.statusText}>Online · on-device data</Text></View>
            </View>
          </View>
          <View style={styles.dayRow}>
            <View style={styles.dayLine} /><Text style={styles.dayLabel}>{monthName} ka hisaab</Text><View style={styles.dayLine} />
          </View>
          <View style={styles.assistantRow}>
            <View style={styles.avatar}><Leaf size={14} color={colors.primary} fill={colors.primary} /></View>
            <View style={[styles.bubble, styles.assistantBubble]}>
              <Text style={styles.assistantText}>Hi! Apne is mahine ke kharche ke baare mein poochein.</Text>
            </View>
          </View>
          <AssistantSummaryCard
            monthName={monthName}
            foodSpendText={money(foodSpend)}
            foodSpend={foodSpend}
            foodLimit={foodLimit}
            budgetPercent={budgetPercent}
            foodShare={foodShare}
            overBudget={overBudget}
            showBudgetStats={showBudgetStats}
          />
          {questions.map(({ id, text, at }) => (
            <View key={id} style={styles.exchange}>
              <View style={styles.userWrap}>
                <View style={[styles.bubble, styles.userBubble]}><Text style={styles.userText}>{text}</Text></View>
                <Text style={styles.timeRight}>{formatTime(at)}</Text>
              </View>
              <View style={styles.assistantRow}>
                <View style={styles.avatar}><Leaf size={14} color={colors.primary} fill={colors.primary} /></View>
                <View style={styles.assistantCol}>
                  <View accessibilityLiveRegion="polite" style={[styles.bubble, styles.assistantBubble]}>
                    <Text style={styles.assistantText}>{buildAnswer(text, { expenses, budgets, categories, money })}</Text>
                  </View>
                  <Text style={styles.timeLeft}>Finora AI · {formatTime(at)}</Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
        <AssistantFooter draft={draft} onChangeDraft={setDraft} onAsk={ask} canSend={canSend} />
      </KeyboardAvoidingView>
    </Screen>
  );
}
