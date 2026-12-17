import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, RefreshControl, View } from "react-native";
import * as Crypto from "expo-crypto";
import { useFocusEffect } from "expo-router";
import { Pencil, Plus, Trash2 } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  Chip,
  EmptyState,
  FormInput,
  Progress,
  Screen,
  SkeletonCard,
  Title,
} from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  formatCurrency,
  useTransactions,
  type FinanceAccount,
  type SavingsGoal,
} from "../../../store/transactions";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useGoalsStore } from "../../../store/goals/goals.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import type { BackendGoal, GoalStatus } from "../../../services/goals/goals.types";
import { colors } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import {
  AccountPicker,
  GoalKindIcon,
  IconButton,
  Sheet,
  isPositive,
  parseMoney,
  styles,
} from "../../../components/shared/FeatureScreenShared";
import { GoalDetailsSheet } from "../components/GoalDetailsSheet";

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return local === value;
}

export function SavingsGoalsScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) =>
    formatFinancialAmount(amount, hideBalance, formatCurrency);

  const localGoals = useTransactions((state) => state.goals);
  const localAccounts = useTransactions((state) => state.accounts);
  const addLocalGoal = useTransactions((state) => state.addGoal);
  const updateLocalGoal = useTransactions((state) => state.updateGoal);
  const removeLocalGoal = useTransactions((state) => state.removeGoal);
  const contributeLocal = useTransactions((state) => state.contributeToGoal);
  const withdrawLocal = useTransactions((state) => state.withdrawFromGoal);

  const backendAccounts = useAccountsStore((state) => state.accounts);
  const fetchAccounts = useAccountsStore((state) => state.fetchAccounts);

  const backendGoals = useGoalsStore((state) => state.goals);
  const goalsSummary = useGoalsStore((state) => state.summary);
  const goalsPagination = useGoalsStore((state) => state.pagination);
  const goalDetails = useGoalsStore((state) => state.goalDetails);
  const goalProgress = useGoalsStore((state) => state.goalProgress);
  const contributions = useGoalsStore((state) => state.contributions);
  const contributionsPagination = useGoalsStore(
    (state) => state.contributionsPagination,
  );
  const isLoading = useGoalsStore((state) => state.isLoading);
  const isRefreshing = useGoalsStore((state) => state.isRefreshing);
  const isLoadingMore = useGoalsStore((state) => state.isLoadingMore);
  const isLoadingDetails = useGoalsStore((state) => state.isLoadingDetails);
  const isLoadingMoreContributions = useGoalsStore(
    (state) => state.isLoadingMoreContributions,
  );
  const isCreating = useGoalsStore((state) => state.isCreating);
  const isUpdating = useGoalsStore((state) => state.isUpdating);
  const isDeleting = useGoalsStore((state) => state.isDeleting);
  const isContributing = useGoalsStore((state) => state.isContributing);
  const isUpdatingStatus = useGoalsStore((state) => state.isUpdatingStatus);
  const apiError = useGoalsStore((state) => state.error);
  const detailsError = useGoalsStore((state) => state.detailsError);

  const fetchGoals = useGoalsStore((state) => state.fetchGoals);
  const fetchMoreGoals = useGoalsStore((state) => state.fetchMoreGoals);
  const fetchGoalDetailsBundle = useGoalsStore(
    (state) => state.fetchGoalDetailsBundle,
  );
  const fetchMoreContributions = useGoalsStore(
    (state) => state.fetchMoreContributions,
  );
  const clearSelectedGoal = useGoalsStore((state) => state.clearSelectedGoal);
  const createBackendGoal = useGoalsStore((state) => state.createGoal);
  const updateBackendGoal = useGoalsStore((state) => state.updateGoal);
  const deleteBackendGoal = useGoalsStore((state) => state.deleteGoal);
  const contributeBackendGoal = useGoalsStore((state) => state.contributeToGoal);
  const deleteBackendContribution = useGoalsStore(
    (state) => state.deleteContribution,
  );
  const updateBackendGoalStatus = useGoalsStore(
    (state) => state.updateGoalStatus,
  );

  const { showMessage, showConfirm } = useFeedback();

  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [statusFilter, setStatusFilter] = useState<GoalStatus | "all">("all");
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [editingBackend, setEditingBackend] = useState<BackendGoal | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsGoalId, setDetailsGoalId] = useState<string | null>(null);
  const [moneyGoal, setMoneyGoal] = useState<SavingsGoal | null>(null);
  const [moneyBackendGoal, setMoneyBackendGoal] = useState<BackendGoal | null>(
    null,
  );
  const [moneyAction, setMoneyAction] = useState<"add" | "withdraw">("add");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [monthly, setMonthly] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");

  const savingRef = useRef(false);
  const contributingRef = useRef(false);
  const deletingRef = useRef(false);
  const contributionKeyRef = useRef<string>(Crypto.randomUUID());

  const accounts: FinanceAccount[] = isAuthenticated
    ? backendAccounts.map((a) => ({
        id: a._id,
        name: a.name,
        kind: a.kind,
        balance: a.balance,
        primary: a.isPrimary,
        icon: a.icon,
      }))
    : localAccounts;

  const loadScreen = useCallback(
    async (filter: GoalStatus | "all", refresh = false) => {
      try {
        const session = await getAuthSession();
        const authed = session.status === "authenticated";
        setIsAuthenticated(authed);
        if (authed) {
          await Promise.all([
            fetchGoals({
              page: 1,
              status: filter === "all" ? undefined : filter,
              refresh,
            }),
            fetchAccounts().catch(() => undefined),
          ]);
        }
      } finally {
        setSessionChecked(true);
      }
    },
    [fetchAccounts, fetchGoals],
  );

  useFocusEffect(
    useCallback(() => {
      void loadScreen(statusFilter, false);
    }, [loadScreen, statusFilter]),
  );

  const totalSaved = isAuthenticated
    ? (goalsSummary?.totalSavedAmount ?? 0)
    : localGoals.reduce((sum, goal) => sum + goal.saved, 0);

  const activeGoalsCount = isAuthenticated
    ? (goalsSummary?.activeCount ?? 0)
    : localGoals.filter((g) => g.saved < g.target).length;

  const openEditor = (goal?: SavingsGoal, backendGoal?: BackendGoal) => {
    setEditingBackend(backendGoal ?? null);
    setEditing(goal ?? null);
    setName(backendGoal?.name ?? goal?.name ?? "");
    setTarget(
      backendGoal
        ? String(backendGoal.targetAmount)
        : goal
          ? String(goal.target)
          : "",
    );
    setMonthly(
      backendGoal?.monthlyContribution
        ? String(backendGoal.monthlyContribution)
        : goal?.monthlyContribution
          ? String(goal.monthlyContribution)
          : "",
    );
    setTargetDate(
      backendGoal?.targetDate
        ? backendGoal.targetDate.slice(0, 10)
        : goal?.targetDate ?? "",
    );
    setEditorOpen(true);
  };

  const saveGoal = async () => {
    if (savingRef.current || isCreating || isUpdating) return;
    const isEditingMode = Boolean(editing || editingBackend);
    const validDate =
      !isEditingMode || !targetDate.trim() || isValidIsoDate(targetDate.trim());
    if (
      !name.trim() ||
      !isPositive(target) ||
      (isEditingMode && monthly.trim() !== "" && !isPositive(monthly)) ||
      !validDate
    ) {
      showMessage({
        title: "Check your goal details",
        message: isEditingMode
          ? "Add a name, target above zero, and valid monthly contribution/date."
          : "Add a goal name and a target amount above zero.",
        variant: "warning",
      });
      return;
    }

    const numericTarget = parseMoney(target);
    const numericMonthly =
      isEditingMode && monthly.trim() ? parseMoney(monthly) : null;

    if (isAuthenticated) {
      if (editingBackend && numericTarget < editingBackend.savedAmount) {
        showMessage({
          title: "Target is below saved progress",
          message: `This goal already has ${money(editingBackend.savedAmount)} allocated.`,
          variant: "warning",
        });
        return;
      }

      savingRef.current = true;
      try {
        if (editingBackend) {
          await updateBackendGoal(editingBackend._id, {
            name: name.trim(),
            targetAmount: numericTarget,
            monthlyContribution: numericMonthly,
            targetDate: targetDate.trim()
              ? `${targetDate.trim()}T00:00:00.000Z`
              : null,
          });
        } else {
          await createBackendGoal({
            name: name.trim(),
            targetAmount: numericTarget,
            currency: "INR",
            icon: "target",
          });
        }
        setEditorOpen(false);
        showMessage({
          title: editingBackend
            ? "Savings goal updated"
            : "Savings goal created",
          message: "Your goal has been synced with Finora.",
          variant: "success",
        });
      } catch (err) {
        showMessage({
          title: "Couldn’t save goal",
          message: err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        });
      } finally {
        savingRef.current = false;
      }
      return;
    }

    if (editing && numericTarget < editing.saved) {
      showMessage({
        title: "Target is below saved progress",
        message: `This goal already has ${money(editing.saved)} allocated. Set a target at least this high to preserve its history.`,
        variant: "warning",
      });
      return;
    }
    const values = {
      name: name.trim(),
      target: numericTarget,
      saved: editing?.saved ?? 0,
      monthlyContribution: numericMonthly ?? 0,
      targetDate: targetDate.trim() || undefined,
      icon: editing?.icon ?? "target",
    };
    if (editing && !updateLocalGoal(editing.id, values)) {
      showMessage({
        title: "Couldn’t update goal",
        message:
          "The goal was not changed. Check that the target preserves its saved progress.",
        variant: "error",
      });
      return;
    }
    if (!editing) addLocalGoal(values);
    setEditorOpen(false);
    showMessage({
      title: editing ? "Savings goal updated" : "Savings goal created",
      message:
        "Goal progress is tracked locally; no money moved between accounts.",
      variant: "success",
    });
  };

  const openMoney = (
    action: "add" | "withdraw",
    goal?: SavingsGoal,
    backendGoal?: BackendGoal,
  ) => {
    setMoneyGoal(goal ?? null);
    setMoneyBackendGoal(backendGoal ?? null);
    setMoneyAction(action);
    setAmount("");
    contributionKeyRef.current = Crypto.randomUUID();
    setAccountId(
      accounts.find((a) => a.primary)?.id ?? accounts[0]?.id ?? "",
    );
  };

  const saveMoney = async () => {
    if (contributingRef.current || isContributing) return;
    if (!isPositive(amount)) {
      showMessage({
        title: "Enter an amount",
        message: "The amount must be greater than zero.",
        variant: "warning",
      });
      return;
    }
    const numericAmount = parseMoney(amount);

    if (isAuthenticated && moneyBackendGoal) {
      if (!accountId) {
        showMessage({
          title: "Select an account",
          message: "Choose an account before continuing.",
          variant: "warning",
        });
        return;
      }
      const submitContribution = async (
        finalAmount: number,
        confirmOverTarget?: boolean,
      ) => {
        contributingRef.current = true;
        try {
          await contributeBackendGoal(moneyBackendGoal._id, {
            accountId,
            amount: finalAmount,
            direction: moneyAction === "add" ? "allocate" : "release",
            idempotencyKey: contributionKeyRef.current,
            confirmOverTarget,
          });
          contributionKeyRef.current = Crypto.randomUUID();
          setMoneyBackendGoal(null);
          setMoneyGoal(null);
          showMessage({
            title:
              moneyAction === "add"
                ? "Contribution recorded"
                : "Withdrawal recorded",
            message: "Goal progress and account summary updated.",
            variant: "success",
          });
        } catch (err) {
          showMessage({
            title: "Couldn’t update goal",
            message: err instanceof Error ? err.message : "Please try again.",
            variant: "error",
          });
        } finally {
          contributingRef.current = false;
        }
      };

      if (
        moneyAction === "add" &&
        numericAmount > moneyBackendGoal.remainingAmount
      ) {
        const remaining = moneyBackendGoal.remainingAmount;
        if (remaining > 0) {
          Alert.alert(
            "Exceeds goal target",
            `You only need ${money(remaining)} to reach your target. Cap to ${money(remaining)} or add the full ${money(numericAmount)}?`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: `Cap to ${money(remaining)}`,
                onPress: () => void submitContribution(remaining, false),
              },
              {
                text: `Add ${money(numericAmount)}`,
                onPress: () => void submitContribution(numericAmount, true),
              },
            ],
          );
        } else {
          Alert.alert(
            "Goal already completed",
            `This goal has already reached its target. Do you still want to add ${money(numericAmount)}?`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Add anyway",
                onPress: () => void submitContribution(numericAmount, true),
              },
            ],
          );
        }
        return;
      }

      await submitContribution(numericAmount, false);
      return;
    }

    if (!moneyGoal) return;
    const ok =
      moneyAction === "add"
        ? contributeLocal(moneyGoal.id, accountId, numericAmount)
        : withdrawLocal(moneyGoal.id, accountId, numericAmount);
    if (!ok) {
      showMessage({
        title: "Couldn’t update goal",
        message:
          moneyAction === "add"
            ? "Check the account balance and the remaining goal amount."
            : "The withdrawal can’t exceed the amount saved in this goal.",
        variant: "warning",
      });
      return;
    }
    setMoneyGoal(null);
    showMessage({
      title:
        moneyAction === "add" ? "Contribution recorded" : "Withdrawal recorded",
      message:
        "Goal allocation history is updated locally. Account balances and bank transactions are unchanged.",
      variant: "success",
    });
  };

  const confirmDeleteBackend = (b: BackendGoal) => {
    if (deletingRef.current || isDeleting) return;
    const message =
      b.savedAmount > 0
        ? `Deleting ${b.name} will release ${money(b.savedAmount)} back to your available balance. Transaction history will be preserved.`
        : "This soft-deletes the goal while keeping its transaction history.";
    showConfirm({
      title: "Delete this goal?",
      message,
      confirmText: b.savedAmount > 0 ? "Release & Delete" : "Delete goal",
      destructive: true,
      variant: "error",
      onConfirm: () => {
        if (deletingRef.current) return;
        deletingRef.current = true;
        void deleteBackendGoal(b._id)
          .then(() => {
            if (detailsGoalId === b._id) {
              setDetailsGoalId(null);
              clearSelectedGoal();
            }
          })
          .catch((err) =>
            showMessage({
              title: "Couldn’t delete goal",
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

  const openGoalDetails = (id: string) => {
    setDetailsGoalId(id);
    void fetchGoalDetailsBundle(id);
  };

  const handleStatusChange = (id: string, nextStatus: GoalStatus) => {
    const runStatus = (archiveAction?: "release" | "keep_reserved") => {
      void updateBackendGoalStatus(id, {
        status: nextStatus,
        ...(archiveAction ? { archiveAction } : {}),
      }).catch((err) =>
        showMessage({
          title: "Couldn’t update status",
          message: err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        }),
      );
    };
    if (nextStatus === "archived") {
      const targetGoal =
        backendGoals.find((g) => g._id === id) ?? goalDetails?.goal ?? null;
      const saved = targetGoal?.savedAmount ?? 0;
      if (saved > 0) {
        Alert.alert(
          "Archive goal with saved funds",
          `This goal has ${money(saved)} reserved. Release it back to your available balance or keep it reserved?`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Keep Reserved",
              onPress: () => runStatus("keep_reserved"),
            },
            {
              text: "Release to Available",
              style: "destructive",
              onPress: () => runStatus("release"),
            },
          ],
        );
      } else {
        showConfirm({
          title: "Archive goal?",
          message: "Archived goals cannot receive new contributions until restored.",
          confirmText: "Archive",
          onConfirm: () => runStatus("keep_reserved"),
        });
      }
    } else {
      runStatus();
    }
  };

  return (
    <Screen
      refreshControl={
        isAuthenticated ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadScreen(statusFilter, true)}
          />
        ) : undefined
      }
    >
      <Title
        title="Savings goals"
        back
        fallback="/(tabs)"
        right={
          <IconButton label="Add goal" onPress={() => openEditor()}>
            <Plus size={20} color={colors.primary} />
          </IconButton>
        }
      />

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total saved across goals</Text>
        <Text style={styles.summaryAmount}>
          {sessionChecked ? money(totalSaved) : "—"}
        </Text>
        <Text style={styles.summarySub}>
          {activeGoalsCount} active {activeGoalsCount === 1 ? "goal" : "goals"}
        </Text>
      </View>

      {isAuthenticated ? (
        <View style={styles.chipRow}>
          {(["all", "active", "completed", "archived"] as const).map((s) => (
            <Chip
              key={s}
              text={s.charAt(0).toUpperCase() + s.slice(1)}
              active={statusFilter === s}
              onPress={() => setStatusFilter(s)}
            />
          ))}
        </View>
      ) : null}

      {!sessionChecked || (isAuthenticated && isLoading && backendGoals.length === 0) ? (
        <>
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </>
      ) : isAuthenticated && apiError && backendGoals.length === 0 ? (
        <EmptyState
          title="Could not load goals"
          detail={apiError}
          action={
            <Action
              title="Retry"
              secondary
              onPress={() => void loadScreen(statusFilter, true)}
            />
          }
        />
      ) : isAuthenticated ? (
        backendGoals.length === 0 ? (
          <EmptyState
            title="No savings goals yet"
            detail="Create a goal and give your next milestone a name."
            action={<Action title="Add new goal" onPress={() => openEditor()} />}
          />
        ) : (
          <>
            {backendGoals.map((goal) => {
              const percent = Math.min(100, Math.round(goal.progressPercent));
              return (
                <Card key={goal._id}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${goal.name} details`}
                    onPress={() => openGoalDetails(goal._id)}
                    style={styles.rowBetween}
                  >
                    <View style={styles.rowStart}>
                      <View style={styles.goalIcon}>
                        <GoalKindIcon name={goal.name} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{goal.name}</Text>
                        <Text style={styles.muted}>
                          {money(goal.savedAmount)} of {money(goal.targetAmount)}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.percent,
                        percent === 100 && { color: colors.primary },
                      ]}
                    >
                      {percent}%
                    </Text>
                  </Pressable>
                  <Progress
                    value={percent}
                    color={percent === 100 ? colors.success : colors.primary}
                  />
                  <View style={styles.rowBetween}>
                    <Text style={styles.caption}>
                      {goal.status === "completed" || percent === 100
                        ? "Goal completed"
                        : `${money(goal.remainingAmount)} remaining`}
                    </Text>
                    {goal.estimatedMonthsLeft !== null && percent < 100 ? (
                      <Text style={styles.caption}>
                        ~{goal.estimatedMonthsLeft} mo left
                      </Text>
                    ) : null}
                  </View>
                  {goal.status === "active" ? (
                    <View style={styles.actionRow}>
                      <Action
                        title="Add money"
                        onPress={() => openMoney("add", undefined, goal)}
                      />
                      <Action
                        title="Withdraw"
                        secondary
                        disabled={goal.savedAmount <= 0}
                        onPress={() => openMoney("withdraw", undefined, goal)}
                      />
                    </View>
                  ) : null}
                  <View style={styles.actionRow}>
                    {goal.status === "active" ? (
                      <Pressable
                        onPress={() => openEditor(undefined, goal)}
                        style={styles.inlineAction}
                      >
                        <Pencil size={15} color={colors.textMuted} />
                        <Text style={styles.inlineActionText}>Edit</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => confirmDeleteBackend(goal)}
                      style={styles.inlineAction}
                    >
                      <Trash2 size={15} color={colors.expense} />
                      <Text
                        style={[
                          styles.inlineActionText,
                          { color: colors.expense },
                        ]}
                      >
                        Delete
                      </Text>
                    </Pressable>
                  </View>
                </Card>
              );
            })}
            {goalsPagination?.hasNextPage ? (
              <Action
                title={isLoadingMore ? "Loading..." : "Load more"}
                secondary
                disabled={isLoadingMore}
                onPress={() => void fetchMoreGoals()}
              />
            ) : null}
          </>
        )
      ) : localGoals.length === 0 ? (
        <EmptyState
          title="No savings goals yet"
          detail="Create a goal and give your next milestone a name."
          action={<Action title="Add new goal" onPress={() => openEditor()} />}
        />
      ) : (
        localGoals.map((goal) => {
          const percent =
            goal.target > 0
              ? Math.min(100, Math.round((goal.saved / goal.target) * 100))
              : 0;
          const remaining = Math.max(goal.target - goal.saved, 0);
          const monthsLeft = goal.monthlyContribution
            ? Math.ceil(remaining / goal.monthlyContribution)
            : null;
          return (
            <Card key={goal.id}>
              <View style={styles.rowBetween}>
                <View style={styles.rowStart}>
                  <View style={styles.goalIcon}>
                    <GoalKindIcon name={goal.name} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{goal.name}</Text>
                    <Text style={styles.muted}>
                      {money(goal.saved)} of {money(goal.target)}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.percent,
                    percent === 100 && { color: colors.primary },
                  ]}
                >
                  {percent}%
                </Text>
              </View>
              <Progress
                value={percent}
                color={percent === 100 ? colors.success : colors.primary}
              />
              <View style={styles.rowBetween}>
                <Text style={styles.caption}>
                  {percent === 100
                    ? "Goal completed"
                    : `${money(remaining)} remaining`}
                </Text>
                {monthsLeft !== null && percent < 100 ? (
                  <Text style={styles.caption}>
                    ~{monthsLeft} mo at {money(goal.monthlyContribution ?? 0)}/mo
                  </Text>
                ) : null}
              </View>
              <View style={styles.actionRow}>
                <Action
                  title="Add money"
                  onPress={() => openMoney("add", goal)}
                />
                <Action
                  title="Withdraw"
                  secondary
                  disabled={goal.saved <= 0}
                  onPress={() => openMoney("withdraw", goal)}
                />
              </View>
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => openEditor(goal)}
                  style={styles.inlineAction}
                >
                  <Pencil size={15} color={colors.textMuted} />
                  <Text style={styles.inlineActionText}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    showConfirm({
                      title: "Delete this goal?",
                      message:
                        "Saved money will stay in its account; only goal tracking is removed.",
                      confirmText: "Delete goal",
                      destructive: true,
                      variant: "error",
                      onConfirm: () => removeLocalGoal(goal.id),
                    })
                  }
                  style={styles.inlineAction}
                >
                  <Trash2 size={15} color={colors.expense} />
                  <Text
                    style={[
                      styles.inlineActionText,
                      { color: colors.expense },
                    ]}
                  >
                    Delete
                  </Text>
                </Pressable>
              </View>
            </Card>
          );
        })
      )}

      <Action
        title="Add new goal"
        onPress={() => openEditor()}
        icon={<Plus size={19} color={colors.onPrimary} />}
      />

      <Sheet
        visible={editorOpen}
        title={editing || editingBackend ? "Edit savings goal" : "New savings goal"}
        onClose={() => setEditorOpen(false)}
      >
        <FormInput
          label="Goal name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Home deposit"
          maxLength={40}
        />
        <FormInput
          label="Target amount (₹)"
          value={target}
          onChangeText={setTarget}
          keyboardType="decimal-pad"
          secureTextEntry={hideBalance}
          placeholder="50000"
        />
        {editing || editingBackend ? (
          <>
            <FormInput
              label="Monthly contribution (optional)"
              value={monthly}
              onChangeText={setMonthly}
              keyboardType="decimal-pad"
              secureTextEntry={hideBalance}
              placeholder="5000"
            />
            <FormInput
              label="Target date (optional)"
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="YYYY-MM-DD"
            />
          </>
        ) : null}
        <Action
          title={editing || editingBackend ? "Save changes" : "Create goal"}
          loading={isCreating || isUpdating}
          disabled={isCreating || isUpdating}
          onPress={() => void saveGoal()}
        />
      </Sheet>

      <Sheet
        visible={!!moneyGoal || !!moneyBackendGoal}
        title={
          moneyAction === "add"
            ? `Add money · ${moneyBackendGoal?.name ?? moneyGoal?.name ?? ""}`
            : `Withdraw · ${moneyBackendGoal?.name ?? moneyGoal?.name ?? ""}`
        }
        onClose={() => {
          setMoneyGoal(null);
          setMoneyBackendGoal(null);
        }}
      >
        <FormInput
          label="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          secureTextEntry={hideBalance}
          placeholder="5000"
        />
        <Text style={styles.fieldLabel}>
          {moneyAction === "add" ? "From account" : "To account"}
        </Text>
        <AccountPicker
          accounts={accounts}
          selectedId={accountId}
          onSelect={setAccountId}
        />
        <Text style={styles.caption}>
          This marks money as allocated to the goal. It does not move cash
          between accounts or create income or expense.
        </Text>
        <Action
          title={
            moneyAction === "add" ? "Add contribution" : "Withdraw to account"
          }
          loading={isContributing}
          disabled={isContributing}
          onPress={() => void saveMoney()}
        />
      </Sheet>

      <GoalDetailsSheet
        visible={!!detailsGoalId}
        details={goalDetails}
        progress={goalProgress}
        contributions={contributions}
        pagination={contributionsPagination}
        loading={isLoadingDetails}
        loadingMore={isLoadingMoreContributions}
        updatingStatus={isUpdatingStatus}
        error={detailsError}
        money={money}
        onRetry={() => {
          if (detailsGoalId) void fetchGoalDetailsBundle(detailsGoalId);
        }}
        onLoadMore={() => {
          if (detailsGoalId) void fetchMoreContributions(detailsGoalId);
        }}
        onChangeStatus={(nextStatus) => {
          if (detailsGoalId) handleStatusChange(detailsGoalId, nextStatus);
        }}
        onDeleteContribution={(contribution) => {
          if (!detailsGoalId) return;
          showConfirm({
            title: "Delete contribution?",
            message: `This voids the ${money(contribution.amount)} ${contribution.direction === "allocate" ? "contribution" : "withdrawal"} and updates the goal and reserved account balance.`,
            confirmText: "Delete",
            destructive: true,
            variant: "error",
            onConfirm: async () => {
              try {
                await deleteBackendContribution(detailsGoalId, contribution._id);
              } catch (err) {
                showMessage({
                  title: "Couldn’t delete contribution",
                  message:
                    err instanceof Error ? err.message : "Please try again.",
                  variant: "error",
                });
              }
            },
          });
        }}
        onEdit={() => {
          if (goalDetails?.goal) {
            setDetailsGoalId(null);
            clearSelectedGoal();
            openEditor(undefined, goalDetails.goal);
          }
        }}
        onDelete={() => {
          if (goalDetails?.goal) {
            confirmDeleteBackend(goalDetails.goal);
          }
        }}
        onClose={() => {
          setDetailsGoalId(null);
          clearSelectedGoal();
        }}
      />
    </Screen>
  );
}
