import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { useFocusEffect, usePathname, useRouter } from "expo-router";
import {
  Bell,
  CalendarDays,
  CarFront,
  CreditCard,
  Pencil,
  Plus,
  Trash2,
  Zap,
} from "lucide-react-native";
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
  useTransactions,
  type Bill,
  type FinanceAccount,
} from "../../../store/transactions";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useBillsStore } from "../../../store/bills/bills.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import type { BackendBill } from "../../../services/bills/bills.types";
import { reconcileBillReminders } from "../notifications";
import { colors, spacing } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import {
  AccountPicker,
  IconButton,
  Sheet,
  dateLabel,
  isPositive,
  parseMoney,
  styles,
  todayIso,
} from "../../../components/shared/FeatureScreenShared";
import { BillDetailsSheet } from "../components/BillDetailsSheet";

export function BillsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) =>
    formatFinancialAmount(amount, hideBalance, formatCurrency);

  const localBills = useTransactions((state) => state.bills);
  const remindersEnabled = useTransactions(
    (state) => state.preferences.notifications,
  );
  const localAccounts = useTransactions((state) => state.accounts);
  const addLocalBill = useTransactions((state) => state.addBill);
  const updateLocalBill = useTransactions((state) => state.updateBill);
  const removeLocalBill = useTransactions((state) => state.removeBill);
  const markLocalBillPaid = useTransactions((state) => state.markBillPaid);

  const backendAccounts = useAccountsStore((state) => state.accounts);
  const fetchAccounts = useAccountsStore((state) => state.fetchAccounts);

  const backendBills = useBillsStore((state) => state.bills);
  const upcomingBills = useBillsStore((state) => state.upcomingBills);
  const overdueBills = useBillsStore((state) => state.overdueBills);
  const paidHistory = useBillsStore((state) => state.paidHistory);
  const billsSummary = useBillsStore((state) => state.summary);
  const historyPagination = useBillsStore((state) => state.historyPagination);
  const selectedBill = useBillsStore((state) => state.selectedBill);
  const isLoading = useBillsStore((state) => state.isLoading);
  const isRefreshing = useBillsStore((state) => state.isRefreshing);
  const isLoadingMoreHistory = useBillsStore(
    (state) => state.isLoadingMoreHistory,
  );
  const isLoadingDetails = useBillsStore((state) => state.isLoadingDetails);
  const isCreating = useBillsStore((state) => state.isCreating);
  const isUpdating = useBillsStore((state) => state.isUpdating);
  const isDeleting = useBillsStore((state) => state.isDeleting);
  const isPaying = useBillsStore((state) => state.isPaying);
  const apiError = useBillsStore((state) => state.error);
  const detailsError = useBillsStore((state) => state.detailsError);

  const fetchAllBillsData = useBillsStore((state) => state.fetchAllBillsData);
  const fetchMoreHistory = useBillsStore((state) => state.fetchMoreHistory);
  const fetchBillById = useBillsStore((state) => state.fetchBillById);
  const clearSelectedBill = useBillsStore((state) => state.clearSelectedBill);
  const createBackendBill = useBillsStore((state) => state.createBill);
  const updateBackendBill = useBillsStore((state) => state.updateBill);
  const deleteBackendBill = useBillsStore((state) => state.deleteBill);
  const payBackendBill = useBillsStore((state) => state.payBill);

  const { showMessage, showConfirm } = useFeedback();

  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [filter, setFilter] = useState<"Upcoming" | "Paid" | "Subscriptions">(
    "Upcoming",
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsBillId, setDetailsBillId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [editingBackend, setEditingBackend] = useState<BackendBill | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [recurrence, setRecurrence] = useState<Bill["recurrence"]>("monthly");
  const [subscription, setSubscription] = useState(false);
  const [reminderDays, setReminderDays] = useState("2");
  const [accountId, setAccountId] = useState("");
  const [payAccountId, setPayAccountId] = useState("");

  const savingRef = useRef(false);
  const payingRef = useRef(false);
  const deletingRef = useRef(false);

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
    async (refresh = false) => {
      try {
        const session = await getAuthSession();
        const authed = session.status === "authenticated";
        setIsAuthenticated(authed);
        if (authed) {
          await Promise.all([
            fetchAllBillsData({ refresh }),
            fetchAccounts().catch(() => undefined),
          ]);
        }
      } finally {
        setSessionChecked(true);
      }
    },
    [fetchAccounts, fetchAllBillsData],
  );

  useFocusEffect(
    useCallback(() => {
      void loadScreen(false);
    }, [loadScreen]),
  );

  useEffect(() => {
    if (!isAuthenticated) {
      void reconcileBillReminders(localBills, remindersEnabled).catch(
        () => undefined,
      );
    }
  }, [isAuthenticated, localBills, remindersEnabled]);

  const now = new Date();
  const weekEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 7,
    23,
    59,
    59,
  );
  const localDueThisWeek = localBills.filter(
    (bill) =>
      bill.status === "upcoming" &&
      new Date(`${bill.dueDate}T00:00:00`) >=
        new Date(now.getFullYear(), now.getMonth(), now.getDate()) &&
      new Date(`${bill.dueDate}T00:00:00`) <= weekEnd,
  );
  const localDueTotal = localDueThisWeek.reduce(
    (sum, bill) => sum + bill.amount,
    0,
  );
  const localDueMonthTotal = localBills
    .filter(
      (bill) =>
        bill.status === "upcoming" &&
        new Date(`${bill.dueDate}T00:00:00`).getMonth() === now.getMonth() &&
        new Date(`${bill.dueDate}T00:00:00`).getFullYear() ===
          now.getFullYear(),
    )
    .reduce((sum, bill) => sum + bill.amount, 0);

  const visibleLocalBills = localBills.filter((bill) =>
    filter === "Upcoming"
      ? bill.status === "upcoming"
      : filter === "Paid"
        ? bill.status === "paid"
        : bill.subscription,
  );

  const visibleBackendBills: BackendBill[] =
    filter === "Upcoming"
      ? [
          ...overdueBills,
          ...upcomingBills.filter((u) => !overdueBills.some((o) => o._id === u._id)),
        ]
      : filter === "Paid"
        ? paidHistory
        : backendBills.filter((b) => b.isSubscription);

  const summaryAmount = isAuthenticated
    ? (billsSummary?.totalUpcomingAmount ?? 0)
    : localDueTotal;
  const summaryCount = isAuthenticated
    ? (billsSummary?.upcomingCount ?? 0)
    : localDueThisWeek.length;

  const openEditor = (bill?: Bill, backendBill?: BackendBill) => {
    setEditingBackend(backendBill ?? null);
    setEditing(bill ?? null);
    setName(backendBill?.name ?? bill?.name ?? "");
    setAmount(
      backendBill
        ? String(backendBill.amount)
        : bill
          ? String(bill.amount)
          : "",
    );
    setDueDate(
      backendBill
        ? backendBill.dueDate.slice(0, 10)
        : bill?.dueDate ?? todayIso(),
    );
    setRecurrence(backendBill?.recurrence ?? bill?.recurrence ?? "monthly");
    setSubscription(backendBill?.isSubscription ?? bill?.subscription ?? false);
    setReminderDays(
      String(backendBill?.reminderDays ?? bill?.reminderDays ?? 3),
    );
    setAccountId(
      backendBill?.accountId ??
        accounts.find((a) => a.name === bill?.account)?.id ??
        accounts.find((a) => a.primary)?.id ??
        accounts[0]?.id ??
        "",
    );
    setEditorOpen(true);
  };

  const saveBill = async () => {
    if (savingRef.current || isCreating || isUpdating) return;
    const reminder = Number(reminderDays);
    const due = new Date(`${dueDate}T00:00:00`);
    const localDueDate = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`;
    if (
      !name.trim() ||
      !isPositive(amount) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      Number.isNaN(due.getTime()) ||
      localDueDate !== dueDate ||
      !Number.isInteger(reminder) ||
      reminder < 0 ||
      reminder > 30
    ) {
      showMessage({
        title: "Check bill details",
        message:
          "Add a title, amount, valid YYYY-MM-DD due date, and reminder from 0 to 30 days.",
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      savingRef.current = true;
      try {
        if (editingBackend) {
          await updateBackendBill(editingBackend._id, {
            name: name.trim(),
            amount: parseMoney(amount),
            dueDate: `${dueDate}T00:00:00.000Z`,
            recurrence,
            isSubscription: subscription,
            reminderDays: reminder,
            accountId: accountId || null,
          });
        } else {
          await createBackendBill({
            name: name.trim(),
            amount: parseMoney(amount),
            currency: "INR",
            dueDate: `${dueDate}T00:00:00.000Z`,
            recurrence,
            isSubscription: subscription,
            reminderDays: reminder,
            accountId: accountId || null,
          });
        }
        setEditorOpen(false);
        showMessage({
          title: editingBackend ? "Bill updated" : "Reminder saved",
          message: "Your bill has been synced with Finora.",
          variant: "success",
        });
      } catch (err) {
        showMessage({
          title: "Couldn’t save bill",
          message: err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        });
      } finally {
        savingRef.current = false;
      }
      return;
    }

    const billValues = {
      name: name.trim(),
      amount: parseMoney(amount),
      dueDate,
      status: editing?.status ?? ("upcoming" as const),
      subscription,
      recurrence,
      reminderDays: reminder,
      account: accounts.find((a) => a.id === accountId)?.name,
    };
    if (editing) updateLocalBill(editing.id, billValues);
    else addLocalBill(billValues);
    setEditorOpen(false);
    showMessage({
      title: editing ? "Bill updated" : "Reminder saved",
      message:
        "Your bill reminder is saved on this device. No payment has been made.",
      variant: "success",
    });
  };

  const confirmPaidLocal = (bill: Bill) =>
    showConfirm({
      title: "Record this bill as paid?",
      message:
        "This updates Finora’s records and creates an expense entry. It does not initiate a bank or card payment.",
      confirmText: "Record paid",
      variant: "warning",
      onConfirm: () => {
        const payAccId =
          accounts.find((a) => a.name === bill.account)?.id ??
          accounts.find((a) => a.primary)?.id ??
          "";
        if (!markLocalBillPaid(bill.id, payAccId)) {
          showMessage({
            title: "Couldn’t record payment",
            message: "Check the selected account’s balance and try again.",
            variant: "error",
          });
        } else {
          showMessage({
            title: "Bill marked paid",
            message:
              "A local expense record was saved. Finora did not initiate the payment.",
            variant: "success",
          });
        }
      },
    });

  const confirmPaidBackend = (b: BackendBill, explicitAccountId?: string) => {
    if (payingRef.current || isPaying) return;
    const effectiveAccountId =
      explicitAccountId ??
      b.accountId ??
      accounts.find((a) => a.primary)?.id ??
      accounts[0]?.id ??
      "";
    if (!effectiveAccountId) {
      showMessage({
        title: "Account required",
        message: "Add or select an account to record this bill payment.",
        variant: "warning",
      });
      return;
    }

    const idempotencyKey = `bill-pay-${b._id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    showConfirm({
      title: "Record this bill as paid?",
      message: `Pay ${money(b.amount)} for ${b.name}? Finora will record the expense and schedule the next recurrence if applicable.`,
      confirmText: "Mark as paid",
      variant: "warning",
      onConfirm: () => {
        if (payingRef.current) return;
        payingRef.current = true;
        void payBackendBill(b._id, {
          accountId: effectiveAccountId,
          idempotencyKey,
        })
          .then((res) => {
            if (detailsBillId === b._id) setDetailsBillId(null);
            showMessage({
              title: "Bill marked paid",
              message: res.nextRecurringBill
                ? `Expense recorded and next ${b.recurrence} bill scheduled.`
                : "Expense recorded and account balance updated.",
              variant: "success",
            });
          })
          .catch((err) => {
            showMessage({
              title: "Couldn’t record payment",
              message: err instanceof Error ? err.message : "Please try again.",
              variant: "error",
            });
          })
          .finally(() => {
            payingRef.current = false;
          });
      },
    });
  };

  const confirmDeleteBackend = (b: BackendBill) => {
    if (deletingRef.current || isDeleting) return;
    showConfirm({
      title: "Delete bill?",
      message:
        "This soft-deletes the reminder. Any transaction already recorded stays in your history.",
      confirmText: "Delete",
      destructive: true,
      variant: "error",
      onConfirm: () => {
        if (deletingRef.current) return;
        deletingRef.current = true;
        void deleteBackendBill(b._id)
          .then(() => {
            if (detailsBillId === b._id) {
              setDetailsBillId(null);
              clearSelectedBill();
            }
          })
          .catch((err) =>
            showMessage({
              title: "Couldn’t delete bill",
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

  const openDetails = (b: BackendBill) => {
    setDetailsBillId(b._id);
    setPayAccountId(
      b.accountId ??
        accounts.find((a) => a.primary)?.id ??
        accounts[0]?.id ??
        "",
    );
    void fetchBillById(b._id);
  };

  return (
    <Screen
      refreshControl={
        isAuthenticated ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void loadScreen(true)}
          />
        ) : undefined
      }
    >
      <Title
        title={
          pathname === "/screens/recurring-payments"
            ? "Recurring payments"
            : "Bills & subscriptions"
        }
        right={
          <View style={{ flexDirection: "row", gap: spacing.xs }}>
            <IconButton
              label="Open financial calendar"
              onPress={() => router.push("/screens/calendar" as never)}
            >
              <CalendarDays size={19} color={colors.primary} />
            </IconButton>
            <IconButton
              label="Add bill reminder"
              onPress={() => openEditor()}
            >
              <Bell size={19} color={colors.primary} />
            </IconButton>
          </View>
        }
      />

      <View style={styles.chipRow}>
        {(["Upcoming", "Paid", "Subscriptions"] as const).map((item) => (
          <Chip
            key={item}
            text={item}
            active={filter === item}
            onPress={() => setFilter(item)}
          />
        ))}
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          {isAuthenticated ? "Upcoming bills total" : "Due in the next 7 days"}
        </Text>
        <Text style={styles.summaryAmount}>
          {sessionChecked ? money(summaryAmount) : "—"}
        </Text>
        <Text style={styles.summarySub}>
          {isAuthenticated
            ? `${summaryCount} upcoming · ${billsSummary?.overdueCount ?? 0} overdue`
            : `${summaryCount} bills · ${money(localDueMonthTotal)} due this month`}
        </Text>
      </View>

      {!sessionChecked || (isAuthenticated && isLoading && backendBills.length === 0) ? (
        <>
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </>
      ) : isAuthenticated && apiError && backendBills.length === 0 ? (
        <EmptyState
          title="Could not load bills"
          detail={apiError}
          action={
            <Action
              title="Retry"
              secondary
              onPress={() => void loadScreen(true)}
            />
          }
        />
      ) : isAuthenticated ? (
        visibleBackendBills.length === 0 ? (
          <EmptyState
            title={
              filter === "Paid" ? "No recorded payments" : "Nothing due here"
            }
            detail={
              filter === "Paid"
                ? "Bills you mark as paid will appear in this history."
                : "Add a bill or subscription to plan ahead."
            }
            action={
              <Action
                title="Add bill reminder"
                onPress={() => openEditor()}
              />
            }
          />
        ) : (
          <>
            {visibleBackendBills.map((bill) => {
              const account = accounts.find((a) => a.id === bill.accountId);
              return (
                <Card key={bill._id}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${bill.name} details`}
                    onPress={() => openDetails(bill)}
                    style={styles.rowBetween}
                  >
                    <View style={styles.rowStart}>
                      <View
                        style={[
                          styles.goalIcon,
                          {
                            backgroundColor: bill.isSubscription
                              ? colors.primarySoft
                              : colors.cardElevated,
                          },
                        ]}
                      >
                        {bill.isSubscription ? (
                          <CreditCard size={19} color={colors.primary} />
                        ) : bill.name.toLowerCase().includes("loan") ? (
                          <CarFront size={19} color={colors.warning} />
                        ) : (
                          <Zap size={19} color={colors.warning} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{bill.name}</Text>
                        <Text style={styles.muted}>
                          {bill.isSubscription ? "Subscription" : "Bill"} ·{" "}
                          {bill.recurrence === "once"
                            ? "One time"
                            : `Repeats ${bill.recurrence}`}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.billAmount}>{money(bill.amount)}</Text>
                  </Pressable>
                  <View style={styles.rowBetween}>
                    <Text
                      style={[
                        styles.caption,
                        bill.isOverdue && { color: colors.expense },
                      ]}
                    >
                      {bill.status === "paid"
                        ? `Recorded paid · ${dateLabel(bill.paidAt ?? bill.dueDate)}`
                        : `${bill.isOverdue ? "Overdue" : bill.isSubscription ? "Renews" : "Due"} ${dateLabel(bill.dueDate)}`}
                    </Text>
                    <Text style={styles.caption}>
                      {account?.name ?? "Account not selected"}
                    </Text>
                  </View>
                  {bill.status === "upcoming" ? (
                    <Text style={styles.caption}>
                      Reminder set for {bill.reminderDays} day
                      {bill.reminderDays === 1 ? "" : "s"} before
                    </Text>
                  ) : null}
                  <View style={styles.actionRow}>
                    {bill.status === "upcoming" ? (
                      <Action
                        title="Mark as paid"
                        secondary
                        disabled={isPaying}
                        onPress={() => confirmPaidBackend(bill)}
                      />
                    ) : null}
                    {bill.status === "upcoming" ? (
                      <IconButton
                        label={`Edit ${bill.name}`}
                        onPress={() => openEditor(undefined, bill)}
                      >
                        <Pencil size={16} color={colors.textSecondary} />
                      </IconButton>
                    ) : null}
                    <IconButton
                      label={`Delete ${bill.name}`}
                      destructive
                      onPress={() => confirmDeleteBackend(bill)}
                    >
                      <Trash2 size={16} color={colors.expense} />
                    </IconButton>
                  </View>
                </Card>
              );
            })}
            {filter === "Paid" && historyPagination?.hasNextPage ? (
              <Action
                title={isLoadingMoreHistory ? "Loading..." : "Load more"}
                secondary
                disabled={isLoadingMoreHistory}
                onPress={() => void fetchMoreHistory()}
              />
            ) : null}
          </>
        )
      ) : visibleLocalBills.length === 0 ? (
        <EmptyState
          title={
            filter === "Paid" ? "No recorded payments" : "Nothing due here"
          }
          detail={
            filter === "Paid"
              ? "Bills you mark as paid will appear in this history."
              : "Add a bill or subscription to plan ahead."
          }
          action={
            <Action title="Add bill reminder" onPress={() => openEditor()} />
          }
        />
      ) : (
        visibleLocalBills.map((bill) => {
          const account = accounts.find((item) => item.name === bill.account);
          const isPastDue =
            bill.status === "upcoming" &&
            new Date(`${bill.dueDate}T23:59:59`) < new Date();
          return (
            <Card key={bill.id}>
              <View style={styles.rowBetween}>
                <View style={styles.rowStart}>
                  <View
                    style={[
                      styles.goalIcon,
                      {
                        backgroundColor: bill.subscription
                          ? colors.primarySoft
                          : colors.cardElevated,
                      },
                    ]}
                  >
                    {bill.subscription ? (
                      <CreditCard size={19} color={colors.primary} />
                    ) : bill.name.toLowerCase().includes("loan") ? (
                      <CarFront size={19} color={colors.warning} />
                    ) : (
                      <Zap size={19} color={colors.warning} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{bill.name}</Text>
                    <Text style={styles.muted}>
                      {bill.subscription ? "Subscription" : "Bill"} ·{" "}
                      {bill.recurrence === "once"
                        ? "One time"
                        : `Repeats ${bill.recurrence}`}
                    </Text>
                  </View>
                </View>
                <Text style={styles.billAmount}>{money(bill.amount)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    styles.caption,
                    isPastDue && { color: colors.expense },
                  ]}
                >
                  {bill.status === "paid"
                    ? `Recorded paid · ${dateLabel(bill.dueDate)}`
                    : `${isPastDue ? "Past due" : bill.subscription ? "Renews" : "Due"} ${dateLabel(bill.dueDate)}`}
                </Text>
                <Text style={styles.caption}>
                  {account?.name ?? "Account not selected"}
                </Text>
              </View>
              {bill.status === "upcoming" ? (
                <Text style={styles.caption}>
                  Reminder set for {bill.reminderDays} day
                  {bill.reminderDays === 1 ? "" : "s"} before
                </Text>
              ) : null}
              <View style={styles.actionRow}>
                {bill.status === "upcoming" ? (
                  <Action
                    title="Mark as paid"
                    secondary
                    onPress={() => confirmPaidLocal(bill)}
                  />
                ) : null}
                <IconButton
                  label={`Edit ${bill.name}`}
                  onPress={() => openEditor(bill)}
                >
                  <Pencil size={16} color={colors.textSecondary} />
                </IconButton>
                <IconButton
                  label={`Delete ${bill.name}`}
                  destructive
                  onPress={() =>
                    showConfirm({
                      title: "Delete bill?",
                      message:
                        "This removes the reminder. Any transaction already recorded stays in your history.",
                      confirmText: "Delete",
                      destructive: true,
                      variant: "error",
                      onConfirm: () => removeLocalBill(bill.id),
                    })
                  }
                >
                  <Trash2 size={16} color={colors.expense} />
                </IconButton>
              </View>
            </Card>
          );
        })
      )}

      <Card style={styles.reminderCard}>
        <Bell size={16} color={colors.primary} />
        <Text style={styles.reminderText}>
          Reminder: due date se{" "}
          {(isAuthenticated
            ? upcomingBills[0]?.reminderDays
            : localBills.find((b) => b.status === "upcoming")?.reminderDays) ?? 3}{" "}
          din pehle
        </Text>
      </Card>

      <Action
        title="Add bill reminder"
        onPress={() => openEditor()}
        icon={<Plus size={18} color={colors.onPrimary} />}
      />

      <Sheet
        visible={editorOpen}
        title={
          editing || editingBackend
            ? "Edit bill reminder"
            : "Add bill reminder"
        }
        onClose={() => setEditorOpen(false)}
      >
        <FormInput
          label="Bill or subscription"
          value={name}
          onChangeText={setName}
          placeholder="Electricity"
        />
        <FormInput
          label="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          secureTextEntry={hideBalance}
          placeholder="1200"
        />
        <FormInput
          label="Due date (YYYY-MM-DD)"
          value={dueDate}
          onChangeText={setDueDate}
          placeholder="2026-12-15"
        />
        <Text style={styles.fieldLabel}>Repeat</Text>
        <View style={styles.pickerList}>
          {(["monthly", "weekly", "yearly", "once"] as const).map((item) => (
            <Chip
              key={item}
              text={item}
              active={recurrence === item}
              onPress={() => setRecurrence(item)}
            />
          ))}
        </View>
        <Chip
          text={subscription ? "✓ Subscription" : "Mark as subscription"}
          active={subscription}
          onPress={() => setSubscription((current) => !current)}
        />
        <FormInput
          label="Remind me (days before)"
          value={reminderDays}
          onChangeText={setReminderDays}
          keyboardType="number-pad"
          placeholder="3"
        />
        <Text style={styles.fieldLabel}>Payment account</Text>
        {accounts.length ? (
          <AccountPicker
            accounts={accounts}
            selectedId={accountId}
            onSelect={setAccountId}
          />
        ) : (
          <Text style={styles.caption}>
            Add an account to record which balance this bill was paid from.
          </Text>
        )}
        <Action
          title={editing || editingBackend ? "Save changes" : "Create reminder"}
          loading={isCreating || isUpdating}
          disabled={isCreating || isUpdating}
          onPress={() => void saveBill()}
        />
      </Sheet>

      <BillDetailsSheet
        visible={!!detailsBillId}
        bill={selectedBill}
        accounts={accounts}
        payAccountId={payAccountId}
        loading={isLoadingDetails}
        paying={isPaying}
        error={detailsError}
        money={money}
        onSelectPayAccount={setPayAccountId}
        onRetry={() => {
          if (detailsBillId) void fetchBillById(detailsBillId);
        }}
        onPay={() => {
          if (selectedBill) confirmPaidBackend(selectedBill, payAccountId);
        }}
        onEdit={() => {
          if (selectedBill) {
            setDetailsBillId(null);
            clearSelectedBill();
            openEditor(undefined, selectedBill);
          }
        }}
        onDelete={() => {
          if (selectedBill) confirmDeleteBackend(selectedBill);
        }}
        onClose={() => {
          setDetailsBillId(null);
          clearSelectedBill();
        }}
      />
    </Screen>
  );
}
