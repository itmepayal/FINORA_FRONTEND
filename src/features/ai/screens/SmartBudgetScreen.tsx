import { useCallback, useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  Action,
  Card,
  EmptyState,
  FormInput,
  HeroCard,
  Screen,
  SkeletonCard,
} from "../../../components/ui";
import {
  useTransactions,
  type Budget,
} from "../../../store/transactions";
import {
  computeBackendSmartSuggestions,
  type BudgetSuggestion,
} from "../../budgets/utils/budgetHelpers";
import { useBudgetStore } from "../../../store/budgets/budget.store";
import { useCategoriesStore } from "../../../store/categories/categories.store";
import { getTransactionsApi } from "../../../services/transaction/transaction.api";
import type { BackendTransaction } from "../../../services/transaction/transaction.types";
import { getAuthSession } from "../../auth/services/authSession.service";
import { colors } from "../../../theme";
import {
  absAmount,
  Header,
  isExpense,
  monthKey,
  open,
  SectionHeader,
  useMoney,
} from "../aiShared";
import { styles } from "../aiStyles";

export function SmartBudgetScreen() {
  const money = useMoney();
  const localTransactions = useTransactions((state) => state.transactions);
  const localBudgets = useTransactions((state) => state.budgets);
  const addLocalBudget = useTransactions((state) => state.addBudget);
  const updateLocalBudget = useTransactions((state) => state.updateBudget);

  const backendBudgets = useBudgetStore((s) => s.budgets);
  const fetchBudgets = useBudgetStore((s) => s.fetchBudgets);
  const fetchBudgetSummary = useBudgetStore((s) => s.fetchBudgetSummary);
  const createBackendBudget = useBudgetStore((s) => s.createBudget);
  const updateBackendBudget = useBudgetStore((s) => s.updateBudget);
  const fetchCategories = useCategoriesStore((s) => s.fetchCategories);

  const { showMessage, toast } = useFeedback();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [backendTxs, setBackendTxs] = useState<BackendTransaction[]>([]);
  const [editedAmounts, setEditedAmounts] = useState<Record<string, string>>({});

  const loadSmartData = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (!authed) return;

      const now = new Date();
      const threeMonthsAgo = new Date(
        now.getFullYear(),
        now.getMonth() - 3,
        1,
        0,
        0,
        0,
        0,
      );
      const endOfLastMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        0,
        23,
        59,
        59,
        999,
      );

      const [txRes] = await Promise.all([
        getTransactionsApi({
          type: "expense",
          startDate: threeMonthsAgo.toISOString(),
          endDate: endOfLastMonth.toISOString(),
          limit: 100,
          page: 1,
        }),
        fetchBudgets({ period: "monthly", page: 1 }),
        fetchCategories("expense").catch(() => undefined),
      ]);
      setBackendTxs(txRes.items ?? []);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Could not load your transaction history.",
      );
    } finally {
      setLoading(false);
      setSessionChecked(true);
    }
  }, [fetchBudgets, fetchCategories]);

  useFocusEffect(
    useCallback(() => {
      void loadSmartData();
    }, [loadSmartData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadSmartData();
    } finally {
      setRefreshing(false);
    }
  };

  const localSuggestions: BudgetSuggestion[] = useMemo(() => {
    const now = new Date();
    const priorMonths = [0, 1, 2].map(
      (offset) => new Date(now.getFullYear(), now.getMonth() - offset - 1, 1),
    );
    const monthsWithData = new Set(
      localTransactions
        .filter(isExpense)
        .map((item) => monthKey(new Date(item.date)))
        .filter((key) => priorMonths.some((month) => monthKey(month) === key)),
    );
    if (monthsWithData.size < 3) return [];
    return [...new Set(localTransactions.filter(isExpense).map((item) => item.category))]
      .map((category) => {
        const amount = localTransactions
          .filter(
            (item) =>
              isExpense(item) &&
              item.category === category &&
              priorMonths.some((month) => monthKey(new Date(item.date)) === monthKey(month)),
          )
          .reduce((sum, item) => sum + absAmount(item), 0);
        const average = amount / 3;
        return {
          categoryId: null,
          category,
          average,
          suggested: Math.max(500, Math.round(average / 500) * 500),
        };
      })
      .filter((item) => item.average > 0);
  }, [localTransactions]);

  const backendSuggestions = useMemo(
    () => computeBackendSmartSuggestions(backendTxs),
    [backendTxs],
  );

  const suggestions = isAuthenticated ? backendSuggestions : localSuggestions;

  const getSuggestedValue = (item: BudgetSuggestion): number => {
    const key = item.categoryId ?? item.category;
    const raw = editedAmounts[key];
    if (raw === undefined) return item.suggested;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };

  const totalSuggested = suggestions.reduce(
    (sum, item) => sum + getSuggestedValue(item),
    0,
  );

  const apply = async () => {
    if (!suggestions.length || saving) return;

    const invalid = suggestions.some((item) => getSuggestedValue(item) <= 0);
    if (invalid) {
      showMessage({
        title: "Invalid budget amount",
        message: "Every suggested category budget must be greater than zero.",
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      setSaving(true);
      try {
        for (const item of suggestions) {
          const limitAmount = getSuggestedValue(item);
          const existing = backendBudgets.find(
            (b) =>
              b.period === "monthly" &&
              ((item.categoryId && b.categoryId === item.categoryId) ||
                b.category?.name?.toLowerCase() === item.category.toLowerCase()),
          );
          if (existing) {
            await updateBackendBudget(existing._id, {
              limitAmount,
              isActive: true,
            });
          } else {
            await createBackendBudget({
              categoryId: item.categoryId,
              name: `${item.category} Budget`,
              limitAmount,
              period: "monthly",
              currency: "INR",
            });
          }
        }
        await fetchBudgetSummary({ period: "monthly" });
        toast.success("Suggested monthly budgets saved to Finora.");
      } catch (err) {
        showMessage({
          title: "Couldn’t save smart budgets",
          message:
            err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    suggestions.forEach((suggestion) => {
      const limitAmount = getSuggestedValue(suggestion);
      const existing = localBudgets.find(
        (b) =>
          b.category.toLowerCase() === suggestion.category.toLowerCase() &&
          b.period === "monthly",
      );
      const next: Omit<Budget, "id"> = {
        category: suggestion.category,
        limit: limitAmount,
        period: "monthly",
      };
      if (existing) updateLocalBudget(existing.id, next);
      else addLocalBudget(next);
    });
    toast.success("Suggested monthly budgets saved.");
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
      }
    >
      <Header title="Smart budget" />
      {(!sessionChecked || (isAuthenticated && loading && suggestions.length === 0)) ? (
        <SkeletonCard />
      ) : isAuthenticated && loadError ? (
        <EmptyState
          title="Couldn’t analyze spending history"
          detail={loadError}
          action={<Action title="Retry" onPress={() => void loadSmartData()} />}
        />
      ) : suggestions.length ? (
        <>
          <HeroCard style={styles.hero}>
            <View style={styles.rowStart}>
              <Sparkles size={16} color={colors.primary} />
              <Text style={styles.muted}>Suggested monthly budget</Text>
            </View>
            <Text style={styles.heroAmount}>{money(totalSuggested)}</Text>
            <Text style={styles.body}>
              Based on the previous three complete months of posted expenses. You can edit any amount below before saving.
            </Text>
          </HeroCard>
          <SectionHeader title="Category wise" hint="3-month average" />
          {suggestions.map((item) => {
            const key = item.categoryId ?? item.category;
            const currentVal =
              editedAmounts[key] ?? String(item.suggested);
            return (
              <Card key={key} style={styles.listCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text style={styles.cardTitle}>{item.category}</Text>
                    <Text style={styles.muted}>
                      3-mo average: {money(item.average)}
                    </Text>
                  </View>
                </View>
                <FormInput
                  label="Monthly limit (INR)"
                  value={currentVal}
                  onChangeText={(val) =>
                    setEditedAmounts((prev) => ({ ...prev, [key]: val }))
                  }
                  keyboardType="decimal-pad"
                  editable={!saving}
                />
              </Card>
            );
          })}
          <Action
            title={saving ? "Saving budgets..." : "Save suggested budgets"}
            loading={saving}
            disabled={saving}
            onPress={() => void apply()}
          />
        </>
      ) : (
        <EmptyState
          title="Not enough history for a smart budget"
          detail="A suggestion needs posted expense records from three complete prior months. No amounts have been estimated."
          action={
            <Action
              title="Open Budget Planner"
              onPress={() => open("/screens/budget-planner")}
            />
          }
        />
      )}
      <Action
        title="Edit manually in Budget Planner"
        secondary
        onPress={() => open("/screens/budget-planner")}
      />
    </Screen>
  );
}
