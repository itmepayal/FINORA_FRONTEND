import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, Chip, EmptyState, FormInput, Screen, SearchField, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { formatCurrency, isValidFinancialTransaction, transactionType, useTransactions } from "../../../store/transactions";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useCategoriesStore } from "../../../store/categories/categories.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import { usePalette } from "../../../theme/usePalette";
import { gradients } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { FinancialCalendar, type FinancialCalendarMarker } from "../../../components/shared/FinancialCalendar";
import { Sheet, styles as shared } from "../../../components/shared/FeatureScreenShared";
import { ACTIVITY_CATEGORIES, atMonthStart, dateKey, moveByMonth, sameLocalDay, type DayGroup, type KindFilter, type Scope } from "../activityUtils";
import { styles } from "../activityStyles";
import { AnimatedAmount, AnimatedHeight, Reveal } from "../components/ActivityAnimations";
import { ActivitySegmented } from "../components/ActivitySegmented";
import { ActivityDayGroup } from "../components/ActivityDayGroup";

export function ActivityScreen() {
  const { colors } = usePalette();
  const localTransactions = useTransactions((state) => state.transactions);
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);

  const apiTransactions = useTransactionStore((state) => state.transactions);
  const apiSummary = useTransactionStore((state) => state.transactionSummary);
  const apiCategories = useCategoriesStore((state) => state.categories);
  const customCategories = useCategoriesStore((state) => state.customCategories);
  const fetchCategories = useCategoriesStore((state) => state.fetchCategories);
  const createCategory = useCategoriesStore((state) => state.createCategory);
  const updateCategory = useCategoriesStore((state) => state.updateCategory);
  const deleteCategory = useCategoriesStore((state) => state.deleteCategory);
  const { showMessage, showConfirm } = useFeedback();
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const pagination = useTransactionStore((state) => state.pagination);
  const isRefreshing = useTransactionStore((state) => state.isRefreshing);
  const isLoadingMore = useTransactionStore((state) => state.isLoadingMore);
  const apiError = useTransactionStore((state) => state.error);
  const setStoreFilters = useTransactionStore((state) => state.setFilters);
  const setStoreSearchQuery = useTransactionStore((state) => state.setSearchQuery);
  const fetchTransactions = useTransactionStore((state) => state.fetchTransactions);
  const fetchMoreTransactions = useTransactionStore((state) => state.fetchMoreTransactions);
  const fetchTransactionSummary = useTransactionStore((state) => state.fetchTransactionSummary);
  const syncReferenceData = useTransactionStore((state) => state.syncReferenceData);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [kind, setKind] = useState<KindFilter>("all");
  const [category, setCategory] = useState("All categories");
  const [query, setQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [scope, setScope] = useState<Scope>("day");
  const month = useMemo(() => atMonthStart(selectedDate), [selectedDate]);
  const today = useMemo(() => new Date(), []);

  const monthRange = useMemo(() => {
    const startDate = new Date(month.getFullYear(), month.getMonth(), 1, 0, 0, 0, 0).toISOString();
    const endDate = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();
    return { startDate, endDate };
  }, [month]);

  const syncServerActivity = useCallback(
    async (refresh = false) => {
      const session = await getAuthSession();
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (!authed) return;

      const matchedCategory =
        category !== "All categories" && category !== "Income" && category !== "Transfer"
          ? apiCategories.find((c) => c.name.toLowerCase() === category.toLowerCase())
          : undefined;

      const effectiveType =
        kind !== "all"
          ? kind
          : category === "Income"
            ? "income"
            : category === "Transfer"
              ? "transfer"
              : undefined;

      setStoreFilters({
        type: effectiveType,
        categoryId: matchedCategory?._id,
        startDate: monthRange.startDate,
        endDate: monthRange.endDate,
        sortOrder: "desc",
      });
      setStoreSearchQuery(query);

      await Promise.all([
        syncReferenceData().catch(() => undefined),
        fetchCategories().catch(() => undefined),
        fetchTransactionSummary(monthRange),
        fetchTransactions({ reset: true, refresh, limit: 50 }),
      ]);
    },
    [
      apiCategories,
      category,
      fetchCategories,
      fetchTransactionSummary,
      fetchTransactions,
      kind,
      monthRange,
      query,
      setStoreFilters,
      setStoreSearchQuery,
      syncReferenceData,
    ],
  );

  useFocusEffect(
    useCallback(() => {
      void syncServerActivity(false);
    }, [syncServerActivity]),
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = setTimeout(() => {
      void syncServerActivity(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [isAuthenticated, kind, category, query, monthRange, syncServerActivity]);

  const transactions = isAuthenticated ? apiTransactions : localTransactions;

  const monthTransactions = useMemo(() => transactions.filter((item) => {
    if (!isValidFinancialTransaction(item)) return false;
    const date = new Date(item.date);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  }), [month, transactions]);

  const totals = useMemo(() => {
    if (isAuthenticated && apiSummary) {
      return { income: apiSummary.totalIncome, expenses: apiSummary.totalExpense };
    }
    return monthTransactions.reduce((sum, item) => {
      const type = transactionType(item);
      if (type === "income") sum.income += Math.abs(item.amount);
      if (type === "expense") sum.expenses += Math.abs(item.amount);
      return sum;
    }, { income: 0, expenses: 0 });
  }, [apiSummary, isAuthenticated, monthTransactions]);
  const net = isAuthenticated && apiSummary ? apiSummary.netCashflow : totals.income - totals.expenses;

  const activityByDay = useMemo(() => {
    const days = new Map<string, FinancialCalendarMarker[]>();
    monthTransactions.forEach((item) => {
      const key = dateKey(new Date(item.date));
      const current = days.get(key) ?? [];
      const type = transactionType(item);
      if (type === "income" && !current.some((m) => m.id === "income")) current.push({ id: "income", color: colors.income, label: "income" });
      if (type === "expense" && !current.some((m) => m.id === "expense")) current.push({ id: "expense", color: colors.expense, label: "expenses" });
      days.set(key, current);
    });
    return days;
  }, [colors.expense, colors.income, monthTransactions]);

  const filteredTransactions = useMemo(() => monthTransactions
    .filter((item) => (scope === "month" ? true : sameLocalDay(new Date(item.date), selectedDate)))
    .filter((item) => kind === "all" || transactionType(item) === kind)
    .filter((item) => category === "All categories" || (category === "Income" ? transactionType(item) === "income" : category === "Transfer" ? transactionType(item) === "transfer" : item.category === category))
    .filter((item) => `${item.name} ${item.category} ${item.amount} ${item.note ?? ""} ${item.account ?? ""} ${item.paymentMethod ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((first, second) => +new Date(second.date) - +new Date(first.date)),
  [category, kind, monthTransactions, query, scope, selectedDate]);

  const groups = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();
    filteredTransactions.forEach((item) => {
      const date = new Date(item.date);
      const key = dateKey(date);
      const group = map.get(key) ?? { key, date, items: [], income: 0, expenses: 0 };
      group.items.push(item);
      const type = transactionType(item);
      if (type === "income") group.income += Math.abs(item.amount);
      if (type === "expense") group.expenses += Math.abs(item.amount);
      map.set(key, group);
    });
    return Array.from(map.values()).sort((first, second) => +second.date - +first.date);
  }, [filteredTransactions]);

  const feedKey = `${dateKey(selectedDate)}|${scope}|${kind}|${category}`;
  const listHeading = scope === "day" ? selectedDate.toLocaleDateString("en-IN", { day: "numeric", month: "long" }) : month.toLocaleDateString("en-IN", { month: "long" });
  const amountText = (amount: number) => formatFinancialAmount(amount, hideBalance, formatCurrency);
  const signedAmount = (value: number) => `${value < 0 ? "−" : "+"}${amountText(Math.abs(value))}`;
  const changeMonth = (offset: number) => setSelectedDate((current) => moveByMonth(current, offset));
  const pickDate = useCallback((date: string) => { setSelectedDate(new Date(`${date}T00:00:00`)); setScope("day"); }, []);
  const goToToday = useCallback(() => { setSelectedDate(new Date()); setScope("day"); }, []);
  const filtersActive = !!query || kind !== "all" || category !== "All categories";
  let cursor = 0;

  return (
    <Screen
      refreshControl={
        isAuthenticated ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void syncServerActivity(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    >
      <Title title="Activity" back fallback="/(tabs)" />
      <Card gradient={gradients.balanceCard} style={styles.hero}>
        <Text style={shared.summaryLabel}>Net this month</Text>
        <AnimatedAmount value={net} format={signedAmount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[shared.wealthAmount, { color: net >= 0 ? colors.income : colors.expense }]} />
        <Text style={shared.summarySub}>Income {amountText(totals.income)} − expenses {amountText(totals.expenses)}</Text>
      </Card>
      <View style={shared.twoColumn}>
        <View style={[styles.summaryTile, styles.tile]}>
          <Text style={shared.summaryLabel}>Income</Text>
          <AnimatedAmount value={totals.income} format={amountText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[shared.metricAmount, { color: colors.income }]} />
          <Text style={shared.caption}>Money in</Text>
        </View>
        <View style={[styles.summaryTile, styles.tile]}>
          <Text style={shared.summaryLabel}>Expenses</Text>
          <AnimatedAmount value={totals.expenses} format={amountText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[shared.metricAmount, { color: colors.expense }]} />
          <Text style={shared.caption}>Money out</Text>
        </View>
      </View>
      <FinancialCalendar month={month} selectedDate={dateKey(selectedDate)} today={dateKey(today)} markers={activityByDay} onSelectDate={pickDate} onToday={goToToday} onMonthChange={changeMonth} />
      <View style={styles.sectionHead}>
        <Text style={shared.sectionHeading}>Transactions</Text>
        <Text style={shared.caption}>{listHeading} · {filteredTransactions.length} {filteredTransactions.length === 1 ? "transaction" : "transactions"}</Text>
      </View>
      <SearchField value={query} onChangeText={setQuery} placeholder={scope === "day" ? "Search this day" : "Search this month"} />
      <View style={styles.chips}>
        {(["all", "income", "expense"] as const).map((value) => (
          <Chip key={value} text={value === "all" ? "All" : value === "income" ? "Income" : "Expense"} active={kind === value} onPress={() => setKind(value)} />
        ))}
        <Chip text={category === "All categories" ? "Filter" : category} active={category !== "All categories"} onPress={() => setFilterOpen(true)} />
      </View>
      <ActivitySegmented value={scope} onChange={setScope} />
      <AnimatedHeight>
        <View style={styles.feed}>
          {groups.length ? groups.map((group) => {
            const startIndex = cursor;
            cursor += 1 + group.items.length;
            return <ActivityDayGroup key={group.key} group={group} today={today} feedKey={feedKey} startIndex={startIndex} amountText={amountText} />;
          }) : apiError && isAuthenticated ? (
            <EmptyState
              title="Could not load activity"
              detail={apiError}
              action={<Action title="Retry" secondary onPress={() => void syncServerActivity(true)} />}
            />
          ) : (
            <Reveal trigger={`${feedKey}|empty`}>
              {monthTransactions.length === 0 && !filtersActive ? (
                <EmptyState title="A clear month" detail="There are no recorded transactions for this month. Add an expense or import your history to see your activity here." action={<Action title="Import transactions" secondary onPress={() => router.push("/screens/empty-transactions")} />} />
              ) : (
                <EmptyState title={monthTransactions.length ? (scope === "day" ? "No activity on this date" : "No matching activity") : "No transactions this month"} detail={monthTransactions.length ? (scope === "day" ? "Choose another date, switch to Whole month, or adjust your filters." : "Adjust your filters or search to find a transaction.") : "Try a different month, date, or filter."} />
              )}
            </Reveal>
          )}
        </View>
        {isAuthenticated && pagination.hasNextPage ? (
          <View style={{ marginTop: 12 }}>
            <Action
              title={isLoadingMore ? "Loading..." : "Load more"}
              secondary
              onPress={() => void fetchMoreTransactions()}
            />
          </View>
        ) : null}
      </AnimatedHeight>
      <Sheet visible={filterOpen} title="Filter activity" onClose={() => setFilterOpen(false)}>
        <Text style={shared.caption}>Choose a transaction category</Text>
        <View style={styles.categoryGrid}>
          {Array.from(
            new Set([
              ...ACTIVITY_CATEGORIES,
              ...(isAuthenticated ? apiCategories.map((c) => c.name) : []),
            ]),
          ).map((item) => (
            <Chip key={item} text={item} active={category === item} onPress={() => setCategory(item)} />
          ))}
        </View>
        {isAuthenticated ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            <FormInput
              label={editingCategoryId ? "Rename custom category" : "Add custom category"}
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder="e.g. Coffee"
            />
            <Action
              title={editingCategoryId ? "Save category" : "Add category"}
              secondary
              onPress={() => {
                const trimmed = newCategoryName.trim();
                if (!trimmed) return;
                void (async () => {
                  try {
                    if (editingCategoryId) {
                      await updateCategory(editingCategoryId, { name: trimmed });
                      setEditingCategoryId(null);
                    } else {
                      await createCategory({ name: trimmed, kind: "expense" });
                    }
                    setNewCategoryName("");
                  } catch (err) {
                    showMessage({
                      title: "Category error",
                      message: err instanceof Error ? err.message : "Could not save category.",
                      variant: "error",
                    });
                  }
                })();
              }}
            />
            {customCategories.length > 0 ? (
              <View style={styles.categoryGrid}>
                {customCategories.map((cat) => (
                  <Chip
                    key={cat._id}
                    text={`${cat.name} ✕`}
                    active={editingCategoryId === cat._id}
                    onPress={() => {
                      showConfirm({
                        title: `Manage "${cat.name}"`,
                        message: "Delete this custom category?",
                        confirmText: "Delete",
                        destructive: true,
                        variant: "error",
                        onConfirm: () => {
                          void deleteCategory(cat._id).catch((err) =>
                            showMessage({
                              title: "Delete failed",
                              message: err instanceof Error ? err.message : "Could not delete category.",
                              variant: "error",
                            }),
                          );
                        },
                      });
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
        <Action title="Show activity" onPress={() => setFilterOpen(false)} />
      </Sheet>
    </Screen>
  );
}
