import { useCallback, useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Plus } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  Chip,
  FormInput,
  Screen,
  Title,
} from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  formatCurrency,
  useTransactions,
  type SharedExpense,
  type SplitShare,
} from "../../../store/transactions";
import { useSplitsStore } from "../../../store/splits/splits.store";
import { getAuthSession, getCachedUser } from "../../auth/services/authSession.service";
import type { BackendSharedExpense } from "../../../services/splits/splits.types";
import { colors, spacing } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import {
  formatDate,
  IconButton,
  Sheet,
  styles,
} from "../../../components/shared/ManagementScreenShared";
import { buildSplitExpenseRecord } from "../splitHelpers";
import { SplitExpenseCard } from "../components/SplitExpenseCard";
import { SplitGroupsSection } from "../components/SplitGroupsSection";

function mapBackendSplitToUi(item: BackendSharedExpense): SharedExpense {
  return {
    id: item._id,
    title: item.title,
    total: item.totalAmount,
    date: item.expenseDate ? formatDate(new Date(item.expenseDate)) : "",
    mode: item.splitMode,
    shares: (item.shares ?? []).map((share) => ({
      id: share._id,
      person: share.participantName,
      amount: share.amount,
      settled: Boolean(share.settled),
      direction: share.direction,
    })),
  };
}

export function SplitUdhaarScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) =>
    formatFinancialAmount(amount, hideBalance, formatCurrency);

  // Local fallback store
  const localExpenses = useTransactions((state) => state.sharedExpenses);
  const addLocalExpense = useTransactions((state) => state.addSharedExpense);
  const updateLocalExpense = useTransactions(
    (state) => state.updateSharedExpense,
  );
  const removeLocalExpense = useTransactions(
    (state) => state.removeSharedExpense,
  );
  const settleLocalShare = useTransactions((state) => state.settleShare);

  // Backend Splits store
  const backendItems = useSplitsStore((s) => s.items);
  const selectedSplit = useSplitsStore((s) => s.selectedSplit);
  const backendSummary = useSplitsStore((s) => s.summary);
  const pagination = useSplitsStore((s) => s.pagination);
  const isLoading = useSplitsStore((s) => s.isLoading);
  const isRefreshing = useSplitsStore((s) => s.isRefreshing);
  const isMutating = useSplitsStore((s) => s.isMutating);
  const splitsError = useSplitsStore((s) => s.error);
  const fetchSplits = useSplitsStore((s) => s.fetchSplits);
  const fetchSplitById = useSplitsStore((s) => s.fetchSplitById);
  const createBackendSplit = useSplitsStore((s) => s.createSplit);
  const updateBackendSplit = useSplitsStore((s) => s.updateSplit);
  const deleteBackendSplit = useSplitsStore((s) => s.deleteSplit);
  const settleBackendShare = useSplitsStore((s) => s.settleShare);

  const { showMessage, showConfirm, toast } = useFeedback();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("");
  const [sectionTab, setSectionTab] = useState<"udhaar" | "groups">("udhaar");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unsettled" | "settled"
  >("all");
  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editing, setEditing] = useState<SharedExpense | null>(null);
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("");
  const [people, setPeople] = useState("");
  const [values, setValues] = useState("");
  const [mode, setMode] = useState<SharedExpense["mode"]>("equal");
  const [direction, setDirection] =
    useState<SplitShare["direction"]>("receive");

  const loadSplits = useCallback(
    async (refresh = false, page = 1) => {
      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (authed) {
        const cached = await getCachedUser().catch(() => null);
        if (cached?.id) setCurrentUserId(cached.id);
        await fetchSplits({ page, status: statusFilter, refresh });
      }
    },
    [fetchSplits, statusFilter],
  );

  useFocusEffect(
    useCallback(() => {
      void loadSplits(false, 1);
    }, [loadSplits]),
  );

  const expenses = useMemo(
    () =>
      isAuthenticated ? backendItems.map(mapBackendSplitToUi) : localExpenses,
    [backendItems, isAuthenticated, localExpenses],
  );

  const localReceive = localExpenses
    .flatMap((e) => e.shares)
    .filter((s) => !s.settled && s.direction === "receive")
    .reduce((sum, s) => sum + s.amount, 0);
  const localPayable = localExpenses
    .flatMap((e) => e.shares)
    .filter((s) => !s.settled && s.direction === "pay")
    .reduce((sum, s) => sum + s.amount, 0);

  const receive = isAuthenticated ? backendSummary.receiveTotal : localReceive;
  const payable = isAuthenticated ? backendSummary.payableTotal : localPayable;

  const openForm = (expense?: SharedExpense) => {
    setEditing(expense ?? null);
    setTitle(expense?.title ?? "");
    setTotal(expense ? String(expense.total) : "");
    setPeople(expense?.shares.map((share) => share.person).join(", ") ?? "");
    setValues(
      expense?.shares.map((share) => String(share.amount)).join(", ") ?? "",
    );
    setMode(expense?.mode ?? "equal");
    setDirection(expense?.shares[0]?.direction ?? "receive");
    setFormOpen(true);
  };

  const openDetails = async (expense: SharedExpense) => {
    if (!isAuthenticated) {
      openForm(expense);
      return;
    }
    setDetailsOpen(true);
    try {
      await fetchSplitById(expense.id);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load split details.",
      );
    }
  };

  const save = async () => {
    if (isMutating) return;
    const result = buildSplitExpenseRecord({
      title,
      total,
      people,
      values,
      mode,
      direction,
      editing,
    });
    if (!result.ok) {
      showMessage({
        title: result.title,
        message: result.message,
        variant: "warning",
      });
      return;
    }

    if (!isAuthenticated) {
      if (editing) updateLocalExpense(editing.id, result.record);
      else addLocalExpense(result.record);
      setFormOpen(false);
      return;
    }

    try {
      if (editing) {
        await updateBackendSplit(editing.id, result.payload);
        toast.success("Split updated");
      } else {
        await createBackendSplit(result.payload);
        toast.success("Split created");
      }
      setFormOpen(false);
    } catch (err) {
      showMessage({
        title: "Could not save split",
        message:
          err instanceof Error ? err.message : "Please check your split details.",
        variant: "error",
      });
    }
  };

  const handleDelete = (expense: SharedExpense) => {
    showConfirm({
      title: "Delete split?",
      message: "This removes the shared expense from your split history.",
      destructive: true,
      confirmText: "Delete",
      onConfirm: () => {
        if (!isAuthenticated) {
          removeLocalExpense(expense.id);
          return;
        }
        void deleteBackendSplit(expense.id)
          .then(() => {
            setDetailsOpen(false);
            toast.success("Split deleted");
          })
          .catch((err) => {
            toast.error(
              err instanceof Error ? err.message : "Could not delete split.",
            );
          });
      },
    });
  };

  const handleSettle = (
    expenseId: string,
    shareId: string,
    nextSettled = true,
  ) => {
    showConfirm({
      title: nextSettled ? "Record manual settlement?" : "Reopen split share?",
      message: nextSettled
        ? "Only confirm after you have verified the payment outside Finora. No UPI transfer will be made."
        : "This marks the share as unsettled again.",
      confirmText: nextSettled ? "I verified payment" : "Mark unsettled",
      onConfirm: () => {
        if (!isAuthenticated) {
          if (!settleLocalShare(expenseId, shareId)) {
            showMessage({
              title: "Already settled",
              message: "This share has already been recorded as settled.",
              variant: "info",
            });
          }
          return;
        }
        void settleBackendShare(expenseId, shareId, nextSettled)
          .then(async () => {
            if (detailsOpen) {
              await fetchSplitById(expenseId).catch(() => {});
            }
            toast.success(
              nextSettled ? "Share marked settled" : "Share reopened",
            );
          })
          .catch((err) => {
            toast.error(
              err instanceof Error
                ? err.message
                : "Could not update settlement.",
            );
          });
      },
    });
  };

  const remindMsg = () =>
    showMessage({
      title: "Reminder not sent",
      message:
        "Messaging and UPI reminder delivery are not connected. You can share a reminder manually outside Finora.",
      variant: "info",
    });

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadSplits(true, 1)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <Title
        title="Split & udhaar"
        back
        fallback="/(tabs)"
        right={
          <IconButton
            label="Add shared expense"
            onPress={() => openForm()}
          >
            <Plus size={20} color={colors.primary} />
          </IconButton>
        }
      />

      <View style={styles.twoCols}>
        <Card style={styles.summaryCard}>
          <Text style={styles.muted}>Money to receive</Text>
          <Text style={[styles.summaryAmount, { color: colors.primary }]}>
            {money(receive)}
          </Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Text style={styles.muted}>Due</Text>
          <Text style={[styles.summaryAmount, { color: colors.expense }]}>
            {money(payable)}
          </Text>
        </Card>
      </View>

      {isAuthenticated ? (
        <View style={styles.chipRow}>
          <Chip
            text="Udhaar"
            active={sectionTab === "udhaar"}
            onPress={() => setSectionTab("udhaar")}
          />
          <Chip
            text="Split groups"
            active={sectionTab === "groups"}
            onPress={() => setSectionTab("groups")}
          />
        </View>
      ) : null}

      {isAuthenticated && sectionTab === "groups" ? (
        <SplitGroupsSection currentUserId={currentUserId} money={money} />
      ) : null}

      {sectionTab === "udhaar" && isAuthenticated ? (
        <View style={styles.chipRow}>
          {(
            [
              ["all", "All"],
              ["unsettled", "Open"],
              ["settled", "Settled"],
            ] as const
          ).map(([key, label]) => (
            <Chip
              key={key}
              text={label}
              active={statusFilter === key}
              onPress={() => setStatusFilter(key)}
            />
          ))}
        </View>
      ) : null}

      {sectionTab === "udhaar" || !isAuthenticated ? (
        <>
          {isAuthenticated && splitsError && expenses.length === 0 ? (
        <Card style={{ gap: spacing.sm }}>
          <Text style={styles.bodyMedium}>Could not load splits</Text>
          <Text style={styles.muted}>{splitsError}</Text>
          <Action title="Retry" onPress={() => void loadSplits(true, 1)} />
        </Card>
      ) : null}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Open splits</Text>
        <Text style={styles.muted}>
          {isAuthenticated && pagination
            ? `${pagination.total} entries`
            : `${expenses.length} entries`}
        </Text>
      </View>

      {isAuthenticated && isLoading && expenses.length === 0 ? (
        <Card>
          <Text style={styles.muted}>Loading shared expenses...</Text>
        </Card>
      ) : expenses.length ? (
        expenses.map((expense) => (
          <SplitExpenseCard
            key={expense.id}
            expense={expense}
            money={money}
            onEdit={() => void openDetails(expense)}
            onRemind={remindMsg}
            onDelete={() => handleDelete(expense)}
            onSettle={(shareId) => handleSettle(expense.id, shareId, true)}
          />
        ))
      ) : (
        <Card>
          <Text style={styles.bodyMedium}>No splits yet</Text>
          <Text style={styles.muted}>
            Add an expense to track who owes whom.
          </Text>
        </Card>
      )}

      {isAuthenticated && pagination?.hasNextPage ? (
        <Action
          title="Load more splits"
          secondary
          onPress={() =>
            void loadSplits(false, (pagination.page || 1) + 1)
          }
        />
      ) : null}

      <Action title="Add shared expense" onPress={() => openForm()} />
        </>
      ) : null}
      <Action
        title="Send reminder"
        secondary
        onPress={() =>
          showMessage({
            title: "Reminder not sent",
            message:
              "Finora has no messaging integration. No reminder was sent.",
            variant: "info",
          })
        }
      />
      <Text style={styles.muted}>
        UPI settlement is not configured. Finora never marks an external payment
        as complete automatically.
      </Text>

      <Sheet
        visible={detailsOpen && !!selectedSplit}
        title={selectedSplit?.title ?? "Split details"}
        onClose={() => setDetailsOpen(false)}
      >
        {selectedSplit ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={styles.muted}>
              Total: {money(selectedSplit.totalAmount)} · Mode:{" "}
              {selectedSplit.splitMode}
            </Text>
            {selectedSplit.shares.map((share) => (
              <View key={share._id} style={styles.splitShare}>
                <Text style={styles.muted}>
                  {share.participantName} · {money(share.amount)} ·{" "}
                  {share.settled ? "Settled" : "Pending"}
                </Text>
                <Action
                  title={share.settled ? "Reopen" : "Settle"}
                  secondary={share.settled}
                  disabled={isMutating}
                  onPress={() =>
                    handleSettle(
                      selectedSplit._id,
                      share._id,
                      !share.settled,
                    )
                  }
                />
              </View>
            ))}
            <Action
              title="Edit split"
              secondary
              onPress={() => {
                setDetailsOpen(false);
                openForm(mapBackendSplitToUi(selectedSplit));
              }}
            />
            <Action
              title="Delete split"
              secondary
              onPress={() =>
                handleDelete(mapBackendSplitToUi(selectedSplit))
              }
            />
          </View>
        ) : null}
      </Sheet>

      <Sheet
        visible={formOpen}
        title={editing ? "Edit split" : "New shared expense"}
        onClose={() => setFormOpen(false)}
      >
        <FormInput
          label="Expense"
          value={title}
          onChangeText={setTitle}
          placeholder="Dinner split"
        />
        <FormInput
          label="Total amount (INR)"
          value={total}
          onChangeText={setTotal}
          keyboardType="decimal-pad"
          secureTextEntry={hideBalance}
          placeholder="2700"
        />
        <FormInput
          label="Participants"
          value={people}
          onChangeText={setPeople}
          placeholder="Rahul, Neha"
          description="Enter names separated by commas."
        />
        <View style={styles.chipRow}>
          {(["equal", "custom", "percentage"] as const).map((item) => (
            <Chip
              key={item}
              text={item === "custom" ? "Custom amount" : item}
              active={mode === item}
              onPress={() => setMode(item)}
            />
          ))}
        </View>
        {mode !== "equal" ? (
          <FormInput
            label={mode === "percentage" ? "Percentages" : "Amounts (INR)"}
            value={values}
            onChangeText={setValues}
            keyboardType="decimal-pad"
            secureTextEntry={hideBalance}
            placeholder={mode === "percentage" ? "50, 50" : "1350, 1350"}
            description="Enter one value per participant in the same order."
          />
        ) : null}
        <View style={styles.chipRow}>
          <Chip
            text="They owe me"
            active={direction === "receive"}
            onPress={() => setDirection("receive")}
          />
          <Chip
            text="I owe them"
            active={direction === "pay"}
            onPress={() => setDirection("pay")}
          />
        </View>
        <Action
          title={
            isMutating
              ? "Saving..."
              : editing
                ? "Save split"
                : "Create split"
          }
          disabled={isMutating}
          onPress={() => void save()}
        />
      </Sheet>
    </Screen>
  );
}
