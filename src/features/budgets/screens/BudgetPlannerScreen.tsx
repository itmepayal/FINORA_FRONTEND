import { useCallback, useMemo, useRef, useState } from "react";
import { Keyboard, Pressable, RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  Chip,
  EmptyState,
  FormInput,
  Screen,
  SkeletonCard,
  Title,
} from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  formatCurrency,
  getBudgetSpend,
  useTransactions,
  type Budget,
  type BudgetPeriod,
} from "../../../store/transactions";
import { useBudgetStore } from "../../../store/budgets/budget.store";
import { useCategoriesStore } from "../../../store/categories/categories.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import type {
  BackendBudget,
  BudgetScopeType,
} from "../../../services/budgets/budgets.types";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { BudgetCategoryCard } from "../components/BudgetCategoryCard";
import { BudgetDetailsSheet } from "../components/BudgetDetailsSheet";
import {
  BudgetEditorModal,
  type BudgetCategoryOption,
} from "../components/BudgetEditorModal";
import { BudgetSummaryCard } from "../components/BudgetSummaryCard";
import { budgetPlannerStyles as styles } from "../styles/budgetPlannerStyles";
import {
  BUDGET_PERIODS,
  findOverlappingBudgetCategories,
  formatBudgetCountLabel,
  formatBudgetMetrics,
  getDisplayedBudgets,
  isValidBudgetDate,
  localDateValue,
} from "../utils/budgetHelpers";

export default function BudgetPlannerScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const transactions = useTransactions((state) => state.transactions);
  const localBudgets = useTransactions((state) => state.budgets);
  const addLocalBudget = useTransactions((state) => state.addBudget);
  const updateLocalBudget = useTransactions((state) => state.updateBudget);
  const removeLocalBudget = useTransactions((state) => state.removeBudget);
  const { showMessage, showConfirm } = useFeedback();

  const backendBudgets = useBudgetStore((state) => state.budgets);
  const pagination = useBudgetStore((state) => state.pagination);
  const summary = useBudgetStore((state) => state.summary);
  const alerts = useBudgetStore((state) => state.alerts);
  const budgetDetails = useBudgetStore((state) => state.budgetDetails);
  const budgetProgress = useBudgetStore((state) => state.budgetProgress);
  const budgetTransactions = useBudgetStore(
    (state) => state.budgetTransactions,
  );
  const budgetTransactionsPagination = useBudgetStore(
    (state) => state.budgetTransactionsPagination,
  );
  const isLoadingMoreTransactions = useBudgetStore(
    (state) => state.isLoadingMoreTransactions,
  );
  const isLoading = useBudgetStore((state) => state.isLoading);
  const isRefreshing = useBudgetStore((state) => state.isRefreshing);
  const isLoadingMore = useBudgetStore((state) => state.isLoadingMore);
  const isLoadingDetails = useBudgetStore((state) => state.isLoadingDetails);
  const isCreating = useBudgetStore((state) => state.isCreating);
  const isUpdating = useBudgetStore((state) => state.isUpdating);
  const isDeleting = useBudgetStore((state) => state.isDeleting);
  const apiError = useBudgetStore((state) => state.error);
  const detailsError = useBudgetStore((state) => state.detailsError);
  const fetchBudgets = useBudgetStore((state) => state.fetchBudgets);
  const fetchMoreBudgets = useBudgetStore((state) => state.fetchMoreBudgets);
  const fetchBudgetSummary = useBudgetStore(
    (state) => state.fetchBudgetSummary,
  );
  const fetchBudgetAlerts = useBudgetStore((state) => state.fetchBudgetAlerts);
  const fetchBudgetById = useBudgetStore((state) => state.fetchBudgetById);
  const fetchBudgetProgress = useBudgetStore(
    (state) => state.fetchBudgetProgress,
  );
  const fetchBudgetTransactions = useBudgetStore(
    (state) => state.fetchBudgetTransactions,
  );
  const createBackendBudget = useBudgetStore((state) => state.createBudget);
  const updateBackendBudget = useBudgetStore((state) => state.updateBudget);
  const deleteBackendBudget = useBudgetStore((state) => state.deleteBudget);

  const apiCategories = useCategoriesStore((state) => state.categories);
  const fetchCategories = useCategoriesStore((state) => state.fetchCategories);

  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [period, setPeriod] = useState<BudgetPeriod>("monthly");
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsOpenId, setDetailsOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [editingBackend, setEditingBackend] = useState<BackendBudget | null>(
    null,
  );
  const [budgetName, setBudgetName] = useState("");
  const [scopeType, setScopeType] = useState<BudgetScopeType | null>(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [limit, setLimit] = useState("");
  const [alertThreshold, setAlertThreshold] = useState("80");
  const [customStart, setCustomStart] = useState(
    localDateValue(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    ),
  );
  const [customEnd, setCustomEnd] = useState(localDateValue(new Date()));
  const savingRef = useRef(false);
  const deletingRef = useRef(false);

  const loadScreen = useCallback(
    async (targetPeriod: BudgetPeriod, refresh = false) => {
      try {
        const session = await getAuthSession();
        const authed = session.status === "authenticated";
        setIsAuthenticated(authed);
        if (authed) {
          await Promise.all([
            fetchBudgets({ period: targetPeriod, page: 1, refresh }),
            fetchBudgetSummary({ period: targetPeriod }),
            fetchBudgetAlerts(),
            fetchCategories("expense").catch(() => undefined),
          ]);
        }
      } finally {
        setSessionChecked(true);
      }
    },
    [fetchBudgetAlerts, fetchBudgets, fetchBudgetSummary, fetchCategories],
  );

  useFocusEffect(
    useCallback(() => {
      void loadScreen(period, false);
    }, [loadScreen, period]),
  );

  const money = useCallback(
    (amount: number) =>
      formatFinancialAmount(amount, hideBalance, formatCurrency),
    [hideBalance],
  );

  const categoryOptions: BudgetCategoryOption[] = useMemo(() => {
    if (!isAuthenticated) return [];
    return apiCategories
      .filter((c) => c.kind === "expense" || c.kind === "all")
      .map((c) => ({ id: c._id, name: c.name }));
  }, [apiCategories, isAuthenticated]);

  const now = useMemo(() => new Date(), []);
  const start = period === "custom" ? customStart : undefined;
  const end = period === "custom" ? `${customEnd}T23:59:59` : undefined;
  const displayedLocalBudgets = getDisplayedBudgets(localBudgets, period);
  const localSpent = useMemo(() => {
    const overall = displayedLocalBudgets.find(
      (item) =>
        item.budget.category.trim().toLowerCase() === "overall" ||
        item.budget.category.trim().toLowerCase() === "all categories",
    );
    if (overall) {
      return getBudgetSpend(transactions, "All categories", period, now, start, end);
    }
    const seen = new Set<string>();
    let total = 0;
    for (const item of displayedLocalBudgets) {
      const key = item.budget.category.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      total += getBudgetSpend(transactions, item.budget.category, period, now, start, end);
    }
    return Math.round(total * 100) / 100;
  }, [displayedLocalBudgets, end, now, period, start, transactions]);
  const localTotalLimit = displayedLocalBudgets.reduce(
    (sum, item) => sum + item.limit,
    0,
  );
  const localPercent =
    localTotalLimit > 0 ? Math.round((localSpent / localTotalLimit) * 100) : 0;

  const summaryMetrics = formatBudgetMetrics({
    limitAmount: isAuthenticated ? (summary?.totalBudgetAmount ?? 0) : localTotalLimit,
    spentAmount: isAuthenticated ? (summary?.totalSpentAmount ?? 0) : localSpent,
    remainingAmount: isAuthenticated ? summary?.totalRemainingAmount : undefined,
    utilizationPercent: isAuthenticated ? summary?.overallUtilizationPercent : localPercent,
  });
  const summaryTotalLimit = summaryMetrics.limit;
  const summarySpent = summaryMetrics.spent;
  const summaryPercent = summaryMetrics.percent;

  const openEditor = (budget?: Budget, createForPeriod = false) => {
    const editInPeriod = budget && !createForPeriod;
    setEditingBackend(null);
    setEditing(editInPeriod ? budget : null);
    setBudgetName("");
    if (editInPeriod && budget) {
      const isOverall =
        budget.category.trim().toLowerCase() === "overall" ||
        budget.category.trim().toLowerCase() === "all categories";
      setScopeType(isOverall ? "all" : "categories");
      setCategory(isOverall ? "" : budget.category);
    } else {
      setScopeType(null);
      setCategory("");
    }
    setSelectedCategoryIds([]);
    setLimit(
      budget
        ? String(
            period === "weekly" && createForPeriod
              ? Math.round(budget.limit / 4.33)
              : budget.limit,
          )
        : "",
    );
    setAlertThreshold("80");
    setEditorOpen(true);
  };

  const openBackendEditor = (b: BackendBudget) => {
    setEditingBackend(b);
    setEditing({
      id: b._id,
      category: b.category?.name ?? "Overall",
      limit: b.limitAmount,
      period: b.period === "weekly" || b.period === "custom" ? b.period : "monthly",
      startDate: b.startDate ?? undefined,
      endDate: b.endDate ?? undefined,
    });
    setBudgetName(b.name ?? "");
    if (b.needsScopeSelection) {
      setScopeType(null);
      setSelectedCategoryIds([]);
    } else if (b.scopeType === "all") {
      setScopeType("all");
      setSelectedCategoryIds([]);
    } else {
      const ids =
        b.categoryIds && b.categoryIds.length > 0
          ? b.categoryIds
          : b.categoryId
            ? [b.categoryId]
            : [];
      setScopeType(ids.length > 0 ? "categories" : null);
      setSelectedCategoryIds(ids);
    }
    setCategory(b.category?.name ?? "");
    setLimit(String(b.limitAmount));
    setAlertThreshold(String(b.alertThresholdPercent ?? 80));
    if (b.startDate) setCustomStart(b.startDate.slice(0, 10));
    if (b.endDate) setCustomEnd(b.endDate.slice(0, 10));
    setEditorOpen(true);
  };

  const openDetails = (b: BackendBudget) => {
    setDetailsOpenId(b._id);
    void Promise.all([
      fetchBudgetById(b._id),
      fetchBudgetProgress(b._id),
      fetchBudgetTransactions(b._id, { page: 1, limit: 20 }),
    ]);
  };

  const saveBudget = async () => {
    if (savingRef.current || isCreating || isUpdating) return;
    const numericLimit = Number(limit);
    if (!Number.isFinite(numericLimit) || numericLimit <= 0) {
      showMessage({
        title: "Enter a valid budget",
        message: "Budget limit must be greater than zero.",
        variant: "warning",
      });
      return;
    }
    if (
      period === "custom" &&
      (!isValidBudgetDate(customStart) ||
        !isValidBudgetDate(customEnd) ||
        customStart > customEnd)
    ) {
      showMessage({
        title: "Check the budget dates",
        message:
          "Enter valid dates, with the start date on or before the end date.",
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      const numericThreshold = Number(alertThreshold || "80");
      if (
        !Number.isInteger(numericThreshold) ||
        numericThreshold < 1 ||
        numericThreshold > 100
      ) {
        showMessage({
          title: "Invalid threshold",
          message: "Alert threshold must be between 1 and 100.",
          variant: "warning",
        });
        return;
      }

      if (
        !scopeType ||
        (scopeType === "categories" && selectedCategoryIds.length === 0)
      ) {
        showMessage({
          title: "Choose a budget scope",
          message: "Select “All expenses” or at least one category.",
          variant: "warning",
        });
        return;
      }

      const executeBackendSave = async () => {
        savingRef.current = true;
        try {
          const payloadCommon = {
            scopeType,
            categoryIds: scopeType === "categories" ? selectedCategoryIds : [],
            categoryId:
              scopeType === "categories" && selectedCategoryIds.length === 1
                ? selectedCategoryIds[0]
                : null,
            name: budgetName.trim() || null,
            limitAmount: numericLimit,
            period,
            alertThresholdPercent: numericThreshold,
            startDate:
              period === "custom" ? `${customStart}T00:00:00.000Z` : null,
            endDate: period === "custom" ? `${customEnd}T23:59:59.999Z` : null,
          };
          if (editingBackend) {
            await updateBackendBudget(editingBackend._id, payloadCommon);
          } else {
            await createBackendBudget({
              ...payloadCommon,
              currency: "INR",
            });
          }
          Keyboard.dismiss();
          setEditorOpen(false);
          showMessage({
            title: editingBackend ? "Budget updated" : "Budget created",
            message: "Your budget has been synced with Finora.",
            variant: "success",
          });
        } catch (err) {
          showMessage({
            title: "Couldn’t save budget",
            message: err instanceof Error ? err.message : "Please try again.",
            variant: "error",
          });
        } finally {
          savingRef.current = false;
        }
      };

      const overlapping =
        scopeType === "categories"
          ? findOverlappingBudgetCategories(
              backendBudgets,
              selectedCategoryIds,
              period,
              editingBackend?._id,
            )
          : [];
      if (overlapping.length > 0) {
        showConfirm({
          title: "Overlapping category budget",
          message: `${overlapping.join(", ")} ${overlapping.length === 1 ? "is" : "are"} already included in another ${period} budget. Expenses will count once in your summary, while each budget tracks its own limit. Continue?`,
          confirmText: "Save anyway",
          onConfirm: () => {
            void executeBackendSave();
          },
        });
        return;
      }

      await executeBackendSave();
      return;
    }

    if (!scopeType || (scopeType === "categories" && !category)) {
      showMessage({
        title: "Choose a budget scope",
        message: "Select “All expenses” or a category.",
        variant: "warning",
      });
      return;
    }

    const effectiveLocalCategory =
      scopeType === "all" ? "Overall" : category;
    const payload = {
      category: effectiveLocalCategory,
      limit: numericLimit,
      period,
      startDate: period === "custom" ? customStart : undefined,
      endDate: period === "custom" ? customEnd : undefined,
    };
    const saved = editing
      ? updateLocalBudget(editing.id, payload)
      : addLocalBudget(payload);
    if (!saved) {
      showMessage({
        title: "Budget already exists",
        message: `A ${period} budget for ${category} is already saved. Edit that budget to change its limit.`,
        variant: "warning",
      });
      return;
    }
    Keyboard.dismiss();
    setEditorOpen(false);
    showMessage({
      title: editing ? "Budget updated" : "Budget created",
      message: `${category} budget saved on this device.`,
      variant: "success",
    });
  };

  const handleEditorDismiss = () => {
    if (Keyboard.isVisible()) Keyboard.dismiss();
    else {
      Keyboard.dismiss();
      setEditorOpen(false);
    }
  };

  const confirmDeleteLocal = (budget: Budget) =>
    showConfirm({
      title: "Delete budget?",
      message: `Remove the ${budget.category} budget? Transaction history will stay unchanged.`,
      confirmText: "Delete",
      destructive: true,
      variant: "error",
      onConfirm: () => removeLocalBudget(budget.id),
    });

  const confirmDeleteBackend = (b: BackendBudget) => {
    if (deletingRef.current || isDeleting) return;
    const label = b.name || b.category?.name || "this";
    showConfirm({
      title: "Delete budget?",
      message: `Remove the ${label} budget? Transaction history will stay unchanged.`,
      confirmText: "Delete",
      destructive: true,
      variant: "error",
      onConfirm: () => {
        if (deletingRef.current) return;
        deletingRef.current = true;
        void deleteBackendBudget(b._id)
          .then(() => {
            if (detailsOpenId === b._id) setDetailsOpenId(null);
          })
          .catch((err) =>
            showMessage({
              title: "Couldn’t delete budget",
              message: err instanceof Error ? err.message : "Please try again.",
              variant: "error",
            }),
          )
          .finally(() => {
            deletingRef.current = false;
          });
      },
    });
  };

  const activeAlerts = isAuthenticated ? alerts : [];
  const itemCount = isAuthenticated
    ? backendBudgets.length
    : displayedLocalBudgets.length;

  return (
    <Screen
      refreshControl={
        isAuthenticated ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadScreen(period, true)}
          />
        ) : undefined
      }
    >
      <Title
        title="Budget"
        back
        fallback="/(tabs)"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add budget"
            onPress={() => openEditor()}
            style={styles.addIcon}
          >
            <Text style={styles.addText}>+</Text>
          </Pressable>
        }
      />
      <View style={styles.periods}>
        {BUDGET_PERIODS.map((item) => (
          <Chip
            key={item.value}
            text={item.label}
            active={period === item.value}
            onPress={() => setPeriod(item.value)}
          />
        ))}
      </View>
      {period === "custom" ? (
        <View style={styles.customDates}>
          <FormInput
            label="From (YYYY-MM-DD)"
            value={customStart}
            onChangeText={setCustomStart}
            placeholder="2026-12-01"
          />
          <FormInput
            label="To (YYYY-MM-DD)"
            value={customEnd}
            onChangeText={setCustomEnd}
            placeholder="2026-12-13"
          />
        </View>
      ) : null}

      <BudgetSummaryCard
        percent={summaryPercent}
        totalLimit={summaryTotalLimit}
        spent={summarySpent}
      />

      {isAuthenticated && activeAlerts.length > 0 ? (
        <Card style={styles.warningCard}>
          <Text style={styles.warningTitle}>
            Budget alerts ({activeAlerts.length})
          </Text>
          {activeAlerts.slice(0, 3).map((b) => (
            <Text key={b._id} style={styles.muted}>
              {b.name || b.category?.name || "Overall"}: {b.utilizationPercent}%
              used ({money(b.remainingAmount)} remaining)
            </Text>
          ))}
        </Card>
      ) : !isAuthenticated && summaryPercent > 85 ? (
        <Card style={styles.warningCard}>
          <Text style={styles.warningTitle}>You’re close to your budget</Text>
          <Text style={styles.muted}>
            You’ve used {summaryPercent}% of this period’s planned spending.
          </Text>
        </Card>
      ) : null}

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Category budgets</Text>
        <Text style={styles.muted}>{formatBudgetCountLabel(itemCount)}</Text>
      </View>

      {!sessionChecked || (isAuthenticated && isLoading && backendBudgets.length === 0) ? (
        <>
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </>
      ) : isAuthenticated && apiError && backendBudgets.length === 0 ? (
        <EmptyState
          title="Could not load budgets"
          detail={apiError}
          action={
            <Action
              title="Retry"
              secondary
              onPress={() => void loadScreen(period, true)}
            />
          }
        />
      ) : isAuthenticated ? (
        backendBudgets.length === 0 ? (
          <EmptyState
            title="No budgets yet"
            detail="Add a budget to start tracking spending."
            action={<Action title="Create budget" onPress={() => openEditor()} />}
          />
        ) : (
          <>
            {backendBudgets.map((b) => {
              const scopeNames =
                b.categories && b.categories.length > 0
                  ? b.categories.map((c) => c.name).join(", ")
                  : b.category?.name ?? null;
              const scopeLabel =
                b.scopeType === "all" && !b.needsScopeSelection
                  ? "All expenses"
                  : scopeNames;
              return (
                <BudgetCategoryCard
                  key={b._id}
                  budget={{
                    id: b._id,
                    category: scopeNames ?? "All expenses",
                    limit: b.limitAmount,
                    period:
                      b.period === "weekly" || b.period === "custom"
                        ? b.period
                        : "monthly",
                  }}
                  title={b.name || scopeNames || "All expenses budget"}
                  scopeLabel={b.name && scopeLabel ? scopeLabel : undefined}
                  needsScopeSelection={Boolean(b.needsScopeSelection)}
                  budgetLimit={b.limitAmount}
                  categorySpent={b.spentAmount}
                  remainingAmount={b.remainingAmount}
                  usagePercent={b.utilizationPercent}
                  alertStatus={b.alertStatus}
                  hideBalance={hideBalance}
                  editableInPeriod
                  onPressDetails={() => openDetails(b)}
                  onEdit={() => openBackendEditor(b)}
                  onDelete={() => confirmDeleteBackend(b)}
                />
              );
            })}
            {pagination?.hasNextPage ? (
              <Action
                title={isLoadingMore ? "Loading..." : "Load more"}
                secondary
                disabled={isLoadingMore}
                onPress={() => void fetchMoreBudgets()}
              />
            ) : null}
          </>
        )
      ) : displayedLocalBudgets.length === 0 ? (
        <EmptyState
          title="No budgets yet"
          detail="Add a category budget to start tracking spending."
          action={<Action title="Create budget" onPress={() => openEditor()} />}
        />
      ) : (
        displayedLocalBudgets.map(({ budget, limit: budgetLimit, editableInPeriod }) => (
          <BudgetCategoryCard
            key={budget.id}
            budget={budget}
            budgetLimit={budgetLimit}
            categorySpent={getBudgetSpend(
              transactions,
              budget.category,
              period,
              now,
              start,
              end,
            )}
            hideBalance={hideBalance}
            editableInPeriod={editableInPeriod}
            onEdit={() => openEditor(budget, !editableInPeriod)}
            onDelete={() => confirmDeleteLocal(budget)}
          />
        ))
      )}

      <Action title="Add budget" onPress={() => openEditor()} />

      <BudgetEditorModal
        visible={editorOpen}
        editing={editing}
        isAuthenticated={isAuthenticated}
        categories={categoryOptions}
        budgetName={budgetName}
        scopeType={scopeType}
        selectedCategoryIds={selectedCategoryIds}
        category={category}
        limit={limit}
        alertThreshold={alertThreshold}
        period={period}
        periods={BUDGET_PERIODS}
        hideBalance={hideBalance}
        submitting={isCreating || isUpdating}
        onChangeBudgetName={setBudgetName}
        onChangeScopeType={(nextScope) => {
          setScopeType(nextScope);
          if (nextScope === "all") {
            setSelectedCategoryIds([]);
          }
        }}
        onToggleCategoryId={(id) => {
          setSelectedCategoryIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
          );
        }}
        onChangeCategory={setCategory}
        onChangeLimit={setLimit}
        onChangeAlertThreshold={setAlertThreshold}
        onChangePeriod={setPeriod}
        onSave={() => void saveBudget()}
        onDismiss={handleEditorDismiss}
      />

      <BudgetDetailsSheet
        visible={!!detailsOpenId}
        details={budgetDetails}
        progress={budgetProgress}
        transactions={budgetTransactions}
        transactionsPagination={budgetTransactionsPagination}
        loadingMoreTransactions={isLoadingMoreTransactions}
        loading={isLoadingDetails}
        error={detailsError}
        money={money}
        onLoadMoreTransactions={() => {
          if (detailsOpenId && budgetTransactionsPagination?.hasNextPage) {
            void fetchBudgetTransactions(detailsOpenId, {
              page: (budgetTransactionsPagination.page || 1) + 1,
              limit: 20,
            });
          }
        }}
        onRetry={() => {
          if (detailsOpenId) {
            void Promise.all([
              fetchBudgetById(detailsOpenId),
              fetchBudgetProgress(detailsOpenId),
              fetchBudgetTransactions(detailsOpenId, { page: 1, limit: 20 }),
            ]);
          }
        }}
        onEdit={() => {
          if (budgetDetails?.budget) {
            setDetailsOpenId(null);
            openBackendEditor(budgetDetails.budget);
          }
        }}
        onDelete={() => {
          if (budgetDetails?.budget) {
            confirmDeleteBackend(budgetDetails.budget);
          }
        }}
        onClose={() => setDetailsOpenId(null)}
      />
    </Screen>
  );
}
