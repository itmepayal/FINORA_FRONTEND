import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, View } from "react-native";
import * as Crypto from "expo-crypto";
import { useFocusEffect, useLocalSearchParams, usePathname, useRouter } from "expo-router";
import {
  Bell,
  CalendarDays,
  CarFront,
  Home,
  MoreVertical,
  Pencil,
  Plus,
  Receipt,
  Repeat,
  Trash2,
  Wifi,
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
import {
  type BackendBill,
  type BillPriority,
  type BillRecurrence,
} from "../../../services/bills/bills.types";
import { reconcileBillReminders } from "../notifications";
import { colors, spacing } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import {
  AccountPicker,
  IconButton,
  Sheet,
  dateLabel,
  parseMoney,
  styles,
  todayIso,
} from "../../../components/shared/FeatureScreenShared";
import { BillDetailsSheet } from "../components/BillDetailsSheet";
import { CancelSubscriptionSheet } from "../components/CancelSubscriptionSheet";
import { SnoozeBillSheet } from "../components/SnoozeBillSheet";
import {
  BILL_PRIORITY_OPTIONS,
  SUGGESTED_BILL_TAGS,
  annualEquivalentAmount,
  buildCreateBillPayload,
  buildUpdateBillPayload,
  filterAndSortBackendBills,
  getActiveSubscriptions,
  monthlyEquivalentAmount,
  normalizeTagInput,
  validateBillEditorInput,
  type BillsTabFilter,
  type CustomRecurrenceUnit,
} from "../utils/billHelpers";

export function BillsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useLocalSearchParams<{ billId?: string; tab?: string }>();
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
  const deletedBills = useBillsStore((state) => state.deletedBills);
  const billsSummary = useBillsStore((state) => state.summary);
  const historyPagination = useBillsStore((state) => state.historyPagination);
  const selectedBill = useBillsStore((state) => state.selectedBill);
  const isLoading = useBillsStore((state) => state.isLoading);
  const isRefreshing = useBillsStore((state) => state.isRefreshing);
  const isLoadingMoreHistory = useBillsStore(
    (state) => state.isLoadingMoreHistory,
  );
  const isLoadingDeleted = useBillsStore((state) => state.isLoadingDeleted);
  const isLoadingDetails = useBillsStore((state) => state.isLoadingDetails);
  const isCreating = useBillsStore((state) => state.isCreating);
  const isUpdating = useBillsStore((state) => state.isUpdating);
  const isDeleting = useBillsStore((state) => state.isDeleting);
  const isPaying = useBillsStore((state) => state.isPaying);
  const apiError = useBillsStore((state) => state.error);
  const detailsError = useBillsStore((state) => state.detailsError);

  const fetchAllBillsData = useBillsStore((state) => state.fetchAllBillsData);
  const fetchMoreHistory = useBillsStore((state) => state.fetchMoreHistory);
  const fetchDeletedBills = useBillsStore((state) => state.fetchDeletedBills);
  const fetchBillById = useBillsStore((state) => state.fetchBillById);
  const clearSelectedBill = useBillsStore((state) => state.clearSelectedBill);
  const createBackendBill = useBillsStore((state) => state.createBill);
  const updateBackendBill = useBillsStore((state) => state.updateBill);
  const deleteBackendBill = useBillsStore((state) => state.deleteBill);
  const restoreBackendBill = useBillsStore((state) => state.restoreBill);
  const payBackendBill = useBillsStore((state) => state.payBill);
  const pauseBackendSubscription = useBillsStore((state) => state.pauseSubscription);
  const resumeBackendSubscription = useBillsStore((state) => state.resumeSubscription);
  const cancelBackendSubscription = useBillsStore((state) => state.cancelSubscription);
  const undoBackendPayment = useBillsStore((state) => state.undoPayment);
  const snoozeBackendBill = useBillsStore((state) => state.snoozeBill);

  const { showMessage, showConfirm } = useFeedback();

  const BILL_ICON_OPTIONS = [
    { key: "other", label: "Bill" },
    { key: "subscription", label: "Subscription" },
    { key: "electricity", label: "Electricity" },
    { key: "rent", label: "Rent" },
    { key: "internet", label: "Internet" },
    { key: "loan", label: "Loan" },
  ] as const;

  const SUBSCRIPTION_KEYWORDS = [
    "netflix",
    "spotify",
    "prime",
    "hotstar",
    "youtube",
    "apple",
    "icloud",
    "disney",
    "gym",
    "chatgpt",
    "canva",
  ];

  const renderBillIcon = (bill: {
    name: string;
    isSubscription?: boolean;
    icon?: string | null;
    category?: string | null;
  }) => {
    const key = (bill.icon || bill.category || "").toLowerCase();
    const lowerName = bill.name.toLowerCase();
    if (key === "subscription" || bill.isSubscription) {
      return <Repeat size={19} color={colors.primary} />;
    }
    if (key === "electricity" || lowerName.includes("electric") || lowerName.includes("power")) {
      return <Zap size={19} color={colors.warning} />;
    }
    if (key === "rent" || lowerName.includes("rent") || lowerName.includes("house")) {
      return <Home size={19} color={colors.primary} />;
    }
    if (key === "internet" || lowerName.includes("wifi") || lowerName.includes("fiber") || lowerName.includes("broadband")) {
      return <Wifi size={19} color={colors.info} />;
    }
    if (key === "loan" || lowerName.includes("loan") || lowerName.includes("emi")) {
      return <CarFront size={19} color={colors.warning} />;
    }
    return <Receipt size={19} color={colors.textSecondary} />;
  };

  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [filter, setFilter] = useState<BillsTabFilter>(() => {
    const tabParam = typeof searchParams.tab === "string" ? searchParams.tab : "";
    if (
      tabParam === "Upcoming" ||
      tabParam === "Paid" ||
      tabParam === "Subscriptions" ||
      tabParam === "Paused" ||
      tabParam === "Cancelled" ||
      tabParam === "Trash"
    ) {
      return tabParam;
    }
    return "Upcoming";
  });
  const [editorOpen, setEditorOpen] = useState(false);
  const [detailsBillId, setDetailsBillId] = useState<string | null>(null);
  const [cancelSheetOpen, setCancelSheetOpen] = useState(false);
  const [snoozeSheetOpen, setSnoozeSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [editingBackend, setEditingBackend] = useState<BackendBill | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [recurrence, setRecurrence] = useState<BillRecurrence>("monthly");
  const [customUnit, setCustomUnit] = useState<CustomRecurrenceUnit>("days");
  const [intervalDays, setIntervalDays] = useState("30");
  const [intervalMonths, setIntervalMonths] = useState("1");
  const [endOfMonth, setEndOfMonth] = useState(false);
  const [maxOccurrences, setMaxOccurrences] = useState("");
  const [endDate, setEndDate] = useState("");
  const [trialEnabled, setTrialEnabled] = useState(false);
  const [trialEndsAt, setTrialEndsAt] = useState("");
  const [subscription, setSubscription] = useState(false);
  const [reminderDays, setReminderDays] = useState("3");
  const [billIcon, setBillIcon] = useState<string>("other");
  const [subscriptionSuggested, setSubscriptionSuggested] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"dueDate" | "amount">("dueDate");
  const [vendor, setVendor] = useState("");
  const [priority, setPriority] = useState<BillPriority>("medium");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [notes, setNotes] = useState("");
  const [accountId, setAccountId] = useState("");
  const [payAccountId, setPayAccountId] = useState("");

  const savingRef = useRef(false);
  const payingRef = useRef(false);
  const deletingRef = useRef(false);
  const payIdempotencyKeyRef = useRef<string>(Crypto.randomUUID());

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

  useEffect(() => {
    const tabParam = typeof searchParams.tab === "string" ? searchParams.tab : "";
    const billIdParam =
      typeof searchParams.billId === "string" ? searchParams.billId : "";
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      if (
        tabParam === "Upcoming" ||
        tabParam === "Paid" ||
        tabParam === "Subscriptions" ||
        tabParam === "Paused" ||
        tabParam === "Cancelled" ||
        tabParam === "Trash"
      ) {
        setFilter(tabParam);
      }
      if (billIdParam && isAuthenticated) {
        setDetailsBillId(billIdParam);
        void fetchBillById(billIdParam);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchBillById, isAuthenticated, searchParams.billId, searchParams.tab]);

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

  const visibleBackendBills: BackendBill[] = filterAndSortBackendBills({
    filter,
    backendBills,
    upcomingBills,
    overdueBills,
    paidHistory,
    deletedBills,
    searchQuery,
    sortBy,
  });

  const istNowMonthKey = new Date(now.getTime() + 330 * 60 * 1000)
    .toISOString()
    .slice(0, 7);
  const paidThisMonthBills = paidHistory.filter((b) =>
    (b.paidAt ?? b.dueDate).slice(0, 7) === istNowMonthKey,
  );
  const paidThisMonthTotal = paidThisMonthBills.reduce((s, b) => s + b.amount, 0);
  const activeSubs = getActiveSubscriptions(backendBills);
  const monthlySubCost = activeSubs.reduce(
    (s, b) => s + monthlyEquivalentAmount(b),
    0,
  );
  const annualSubCost = activeSubs.reduce(
    (s, b) => s + annualEquivalentAmount(b),
    0,
  );
  const pausedSubs = backendBills.filter(
    (b) => b.status !== "paid" && b.subscriptionStatus === "paused",
  );
  const cancelledSubs = backendBills.filter(
    (b) => b.status !== "paid" && b.subscriptionStatus === "cancelled",
  );

  const summaryLabel = !isAuthenticated
    ? "Due in the next 7 days"
    : filter === "Paid"
      ? "Paid this month"
      : filter === "Trash"
        ? "Deleted bills"
        : filter === "Subscriptions"
          ? "Monthly subscription cost"
          : filter === "Paused"
            ? "Paused subscriptions"
            : filter === "Cancelled"
              ? "Cancelled subscriptions"
              : "Upcoming bills total";

  const summaryAmount = !isAuthenticated
    ? localDueTotal
    : filter === "Paid"
      ? paidThisMonthTotal
      : filter === "Trash"
        ? deletedBills.reduce((s, b) => s + b.amount, 0)
        : filter === "Subscriptions"
          ? monthlySubCost
          : filter === "Paused"
            ? pausedSubs.reduce((s, b) => s + monthlyEquivalentAmount(b), 0)
            : filter === "Cancelled"
              ? cancelledSubs.reduce((s, b) => s + monthlyEquivalentAmount(b), 0)
              : (billsSummary?.totalUpcomingAmount ?? 0);

  const summaryCount = isAuthenticated
    ? (billsSummary?.upcomingCount ?? 0)
    : localDueThisWeek.length;

  const summarySubText = !isAuthenticated
    ? `${summaryCount} ${summaryCount === 1 ? "bill" : "bills"} · ${money(localDueMonthTotal)} due this month`
    : filter === "Paid"
      ? `${paidThisMonthBills.length} ${paidThisMonthBills.length === 1 ? "bill" : "bills"} paid this month`
      : filter === "Trash"
        ? `${deletedBills.length} deleted ${deletedBills.length === 1 ? "bill" : "bills"} available to restore`
        : filter === "Subscriptions"
          ? `${activeSubs.length} active ${activeSubs.length === 1 ? "subscription" : "subscriptions"} · ~${money(annualSubCost)}/yr`
          : filter === "Paused"
            ? `${pausedSubs.length} paused ${pausedSubs.length === 1 ? "subscription" : "subscriptions"}`
            : filter === "Cancelled"
              ? `${cancelledSubs.length} cancelled ${cancelledSubs.length === 1 ? "subscription" : "subscriptions"}`
              : `${summaryCount} upcoming · ${billsSummary?.overdueCount ?? 0} overdue`;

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
    const hasIntervalMonths =
      typeof backendBill?.intervalMonths === "number" &&
      backendBill.intervalMonths > 0;
    setCustomUnit(hasIntervalMonths ? "months" : "days");
    setIntervalDays(String(backendBill?.intervalDays ?? 30));
    setIntervalMonths(String(backendBill?.intervalMonths ?? 1));
    setEndOfMonth(Boolean(backendBill?.endOfMonth));
    setMaxOccurrences(
      backendBill?.maxOccurrences ? String(backendBill.maxOccurrences) : "",
    );
    setEndDate(backendBill?.endDate ? backendBill.endDate.slice(0, 10) : "");
    setTrialEnabled(Boolean(backendBill?.trialEndsAt));
    setTrialEndsAt(
      backendBill?.trialEndsAt ? backendBill.trialEndsAt.slice(0, 10) : "",
    );
    setSubscription(backendBill?.isSubscription ?? bill?.subscription ?? false);
    setReminderDays(
      String(backendBill?.reminderDays ?? bill?.reminderDays ?? 3),
    );
    setBillIcon(
      backendBill?.icon ??
        backendBill?.category ??
        (backendBill?.isSubscription ? "subscription" : "other"),
    );
    setSubscriptionSuggested(false);
    setVendor(backendBill?.vendor ?? "");
    setPriority(backendBill?.priority ?? "medium");
    setTags(backendBill?.tags ?? []);
    setTagDraft("");
    setNotes(backendBill?.notes ?? "");
    setAccountId(
      backendBill?.accountId ??
        accounts.find((a) => a.name === bill?.account)?.id ??
        accounts.find((a) => a.primary)?.id ??
        accounts[0]?.id ??
        "",
    );
    setEditorOpen(true);
  };

  const addTag = (raw: string) => {
    const clean = normalizeTagInput(raw);
    if (!clean) return;
    setTags((curr) => {
      if (curr.includes(clean) || curr.length >= 10) return curr;
      return [...curr, clean];
    });
    setTagDraft("");
  };

  const removeTag = (tagToRemove: string) => {
    setTags((curr) => curr.filter((t) => t !== tagToRemove));
  };

  const saveBill = async () => {
    if (savingRef.current || isCreating || isUpdating) return;
    const reminder = Number(reminderDays);
    const isPaidEditing = editingBackend?.status === "paid";
    const parsedIntervalDays = Number(intervalDays);
    const parsedIntervalMonths = Number(intervalMonths);
    const parsedAmount = parseMoney(amount);

    const validationError = validateBillEditorInput({
      isPaidEditing,
      name,
      amount,
      parsedAmount,
      dueDate,
      recurrence,
      customUnit,
      intervalDays,
      intervalMonths,
      maxOccurrences,
      endDate,
      trialEnabled,
      trialEndsAt,
      reminderDays,
      tags,
    });
    if (validationError) {
      showMessage({
        title: "Check bill details",
        message: validationError,
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      savingRef.current = true;
      try {
        if (editingBackend) {
          if (editingBackend.status === "paid") {
            await updateBackendBill(editingBackend._id, {
              name: name.trim(),
              reminderDays: reminder,
              notes: notes.trim() || null,
            });
          } else {
            await updateBackendBill(
              editingBackend._id,
              buildUpdateBillPayload({
                name,
                amount: parsedAmount,
                dueDate,
                recurrence,
                customUnit,
                parsedIntervalDays,
                parsedIntervalMonths,
                endOfMonth,
                maxOccurrences,
                endDate,
                trialEnabled,
                trialEndsAt,
                subscription,
                reminderDays: reminder,
                billIcon,
                vendor,
                priority,
                tags,
                notes,
                accountId,
              }),
            );
          }
        } else {
          await createBackendBill(
            buildCreateBillPayload({
              name,
              amount: parsedAmount,
              dueDate,
              recurrence,
              customUnit,
              parsedIntervalDays,
              parsedIntervalMonths,
              endOfMonth,
              maxOccurrences,
              endDate,
              trialEnabled,
              trialEndsAt,
              subscription,
              reminderDays: reminder,
              billIcon,
              vendor,
              priority,
              tags,
              notes,
              accountId,
            }),
          );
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

      const localRecurrence: Bill["recurrence"] =
        recurrence === "weekly" || recurrence === "yearly" || recurrence === "once"
          ? recurrence
          : "monthly";
      const billValues = {
      name: name.trim(),
      amount: parseMoney(amount),
      dueDate,
      status: editing?.status ?? ("upcoming" as const),
      subscription,
      recurrence: localRecurrence,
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

    const idempotencyKey = payIdempotencyKeyRef.current;
    const isEarlyPay = b.daysUntilDue > 3;

    showConfirm({
      title: isEarlyPay ? "Early payment?" : "Record this bill as paid?",
      message: isEarlyPay
        ? `Ye bill ${dateLabel(b.dueDate)} ko due hai. Abhi pay karna hai (${money(b.amount)})?`
        : `Pay ${money(b.amount)} for ${b.name}? Finora will record the expense and schedule the next recurrence if applicable.`,
      confirmText: isEarlyPay ? "Haan, abhi pay karo" : "Mark as paid",
      variant: "warning",
      onConfirm: () => {
        if (payingRef.current) return;
        payingRef.current = true;
        void payBackendBill(b._id, {
          accountId: effectiveAccountId,
          idempotencyKey,
        })
          .then((res) => {
            payIdempotencyKeyRef.current = Crypto.randomUUID();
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

  const confirmUndoPayment = (b: BackendBill) => {
    const account = accounts.find((a) => a.id === b.accountId);
    showConfirm({
      title: "Undo payment?",
      message: `Reverse ${money(b.amount)} payment for ${b.name}${account ? ` and restore to ${account.name}` : ""}? Untouched future cycle will also be removed.`,
      confirmText: "Undo payment",
      destructive: true,
      variant: "warning",
      onConfirm: () => {
        void undoBackendPayment(b._id)
          .then(() => {
            if (detailsBillId === b._id) {
              setDetailsBillId(null);
              clearSelectedBill();
            }
            showMessage({
              title: "Payment undone",
              message: "Account balance restored and bill moved back to upcoming.",
              variant: "success",
            });
          })
          .catch((err) =>
            showMessage({
              title: "Couldn’t undo payment",
              message: err instanceof Error ? err.message : "Please try again.",
              variant: "error",
            }),
          );
      },
    });
  };

  const openPaidOverflow = (b: BackendBill) => {
    Alert.alert(b.name, `Cycle: ${dateLabel(b.cycleDueDate ?? b.dueDate)}`, [
      { text: "Cancel", style: "cancel" },
      { text: "View details", onPress: () => openDetails(b) },
      {
        text: "Undo payment",
        style: "destructive",
        onPress: () => confirmUndoPayment(b),
      },
    ]);
  };

  const confirmDeleteBackend = (b: BackendBill) => {
    if (deletingRef.current || isDeleting) return;
    if (b.status === "paid") {
      showMessage({
        title: "Cannot delete paid bill",
        message: "Paid bill delete nahi ho sakta. Undo payment use karo.",
        variant: "warning",
      });
      return;
    }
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
    payIdempotencyKeyRef.current = Crypto.randomUUID();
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
            : "Bills & subs"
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.xs, paddingRight: spacing.md }}
      >
        {(
          [
            "Upcoming",
            "Paid",
            "Subscriptions",
            "Paused",
            "Cancelled",
            "Trash",
          ] as const
        ).map((item) => (
          <Chip
            key={item}
            text={
              item === "Trash" && deletedBills.length > 0
                ? `Trash (${deletedBills.length})`
                : item
            }
            active={filter === item}
            onPress={() => {
              setFilter(item);
              if (item === "Trash" && isAuthenticated) {
                void fetchDeletedBills();
              }
            }}
          />
        ))}
      </ScrollView>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>{summaryLabel}</Text>
        <Text style={styles.summaryAmount}>
          {sessionChecked ? money(summaryAmount) : "—"}
        </Text>
        <Text style={styles.summarySub}>{summarySubText}</Text>
      </View>

      {isAuthenticated ? (
        <View style={{ gap: spacing.xs }}>
          <FormInput
            label="Search bills & subscriptions"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by name or payee..."
          />
          {filter !== "Paid" && filter !== "Trash" ? (
            <View style={{ flexDirection: "row", gap: spacing.xs }}>
              <Chip
                text="Sort: Due date"
                active={sortBy === "dueDate"}
                onPress={() => setSortBy("dueDate")}
              />
              <Chip
                text="Sort: Amount"
                active={sortBy === "amount"}
                onPress={() => setSortBy("amount")}
              />
            </View>
          ) : null}
        </View>
      ) : null}

      {!sessionChecked ||
      (isAuthenticated && isLoading && backendBills.length === 0) ||
      (isAuthenticated && filter === "Trash" && isLoadingDeleted && deletedBills.length === 0) ? (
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
              filter === "Paid"
                ? "No recorded payments"
                : filter === "Trash"
                  ? "Trash is empty"
                  : "Nothing due here"
            }
            detail={
              filter === "Paid"
                ? "Bills you mark as paid will appear in this history."
                : filter === "Trash"
                  ? "Deleted bills appear here so you can restore them anytime."
                  : "Add a bill or subscription to plan ahead."
            }
            action={
              filter === "Trash" ? (
                <Action
                  title="Refresh trash"
                  secondary
                  onPress={() => void fetchDeletedBills()}
                />
              ) : (
                <Action
                  title="Add bill reminder"
                  onPress={() => openEditor()}
                />
              )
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
                        {renderBillIcon(bill)}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{bill.name}</Text>
                        <Text style={styles.muted}>
                          {bill.isSubscription
                            ? `Subscription${bill.subscriptionStatus && bill.subscriptionStatus !== "active" ? ` · ${bill.subscriptionStatus}` : ""}`
                            : "Bill"}{" "}
                          ·{" "}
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
                        bill.isOverdue && !bill.deletedAt && { color: colors.expense },
                      ]}
                    >
                      {bill.deletedAt
                        ? `Deleted ${dateLabel(bill.deletedAt)}${bill.vendor ? ` · ${bill.vendor}` : ""}`
                        : bill.status === "paid"
                          ? `Cycle: ${dateLabel(bill.cycleDueDate ?? bill.dueDate)} · Paid on ${dateLabel(bill.paidAt ?? bill.dueDate)}`
                          : `${bill.isOverdue ? "Overdue" : bill.isSubscription ? "Next due" : "Due"} ${dateLabel(bill.dueDate)}`}
                    </Text>
                    <Text style={styles.caption}>
                      {bill.priority && bill.priority !== "medium"
                        ? `${bill.priority.toUpperCase()} · `
                        : ""}
                      {account?.name ?? "Account not selected"}
                    </Text>
                  </View>
                  {bill.tags && bill.tags.length > 0 ? (
                    <View style={styles.chipRow}>
                      {bill.tags.slice(0, 4).map((tag) => (
                        <Chip
                          key={tag}
                          text={`#${tag}`}
                          active={false}
                          onPress={() => setSearchQuery(tag)}
                        />
                      ))}
                    </View>
                  ) : null}
                  {bill.status === "upcoming" && !bill.deletedAt ? (
                    <Text style={styles.caption}>
                      Reminder set for {bill.reminderDays} day
                      {bill.reminderDays === 1 ? "" : "s"} before
                    </Text>
                  ) : null}
                  <View style={styles.actionRow}>
                    {bill.deletedAt ? (
                      <Action
                        title="Restore"
                        secondary
                        disabled={isUpdating}
                        onPress={() =>
                          showConfirm({
                            title: "Restore bill?",
                            message: `Restore ${bill.name} back to your active bills?`,
                            confirmText: "Restore",
                            onConfirm: () => {
                              void restoreBackendBill(bill._id)
                                .then(() =>
                                  showMessage({
                                    title: "Bill restored",
                                    message: `${bill.name} has been restored.`,
                                    variant: "success",
                                  }),
                                )
                                .catch((err) =>
                                  showMessage({
                                    title: "Couldn’t restore bill",
                                    message:
                                      err instanceof Error
                                        ? err.message
                                        : "Please try again.",
                                    variant: "error",
                                  }),
                                );
                            },
                          })
                        }
                      />
                    ) : bill.status === "upcoming" ? (
                      <>
                        <Action
                          title="Mark as paid"
                          secondary
                          disabled={isPaying}
                          onPress={() => confirmPaidBackend(bill)}
                        />
                        <IconButton
                          label={`Edit ${bill.name}`}
                          onPress={() => openEditor(undefined, bill)}
                        >
                          <Pencil size={16} color={colors.textSecondary} />
                        </IconButton>
                        <IconButton
                          label={`Delete ${bill.name}`}
                          destructive
                          onPress={() => confirmDeleteBackend(bill)}
                        >
                          <Trash2 size={16} color={colors.expense} />
                        </IconButton>
                      </>
                    ) : (
                      <IconButton
                        label={`${bill.name} options`}
                        onPress={() => openPaidOverflow(bill)}
                      >
                        <MoreVertical size={16} color={colors.textSecondary} />
                      </IconButton>
                    )}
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
                    {renderBillIcon(bill)}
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
          onChangeText={(text) => {
            setName(text);
            const lower = text.toLowerCase();
            if (
              !editingBackend &&
              !subscription &&
              SUBSCRIPTION_KEYWORDS.some((kw) => lower.includes(kw))
            ) {
              setSubscriptionSuggested(true);
            } else {
              setSubscriptionSuggested(false);
            }
          }}
          placeholder="Electricity / Netflix"
        />
        {subscriptionSuggested && !subscription ? (
          <Chip
            text="Lagta hai ye subscription hai — enable karein?"
            active={false}
            onPress={() => {
              setSubscription(true);
              setBillIcon("subscription");
              setSubscriptionSuggested(false);
            }}
          />
        ) : null}
        <FormInput
          label="Amount (₹)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          secureTextEntry={hideBalance}
          editable={editingBackend?.status !== "paid"}
          placeholder="1200"
        />
        <FormInput
          label="Due date (YYYY-MM-DD)"
          value={dueDate}
          onChangeText={setDueDate}
          editable={editingBackend?.status !== "paid"}
          placeholder="2026-12-15"
        />
        <Text style={styles.fieldLabel}>Repeat</Text>
        <View style={styles.pickerList}>
          {(
            [
              "monthly",
              "weekly",
              "biweekly",
              "quarterly",
              "half_yearly",
              "yearly",
              "custom",
              "once",
            ] as const
          ).map((item) => (
            <Chip
              key={item}
              text={item}
              active={recurrence === item}
              onPress={() => {
                if (editingBackend?.status !== "paid") setRecurrence(item);
              }}
            />
          ))}
        </View>
        {recurrence === "custom" ? (
          <>
            <Text style={styles.fieldLabel}>Custom interval unit</Text>
            <View style={styles.pickerList}>
              {(["days", "months"] as const).map((unit) => (
                <Chip
                  key={unit}
                  text={unit === "days" ? "Days" : "Months"}
                  active={customUnit === unit}
                  onPress={() => {
                    if (editingBackend?.status !== "paid") setCustomUnit(unit);
                  }}
                />
              ))}
            </View>
            {customUnit === "days" ? (
              <FormInput
                label="Repeat every (days, 1–3650)"
                value={intervalDays}
                onChangeText={setIntervalDays}
                keyboardType="number-pad"
                editable={editingBackend?.status !== "paid"}
                placeholder="30"
              />
            ) : (
              <FormInput
                label="Repeat every (months, 1–120)"
                value={intervalMonths}
                onChangeText={setIntervalMonths}
                keyboardType="number-pad"
                editable={editingBackend?.status !== "paid"}
                placeholder="2"
              />
            )}
          </>
        ) : null}
        {recurrence !== "once" ? (
          <>
            <Chip
              text={
                endOfMonth
                  ? "✓ End-of-month billing (last day of month)"
                  : "End-of-month billing"
              }
              active={endOfMonth}
              onPress={() => {
                if (editingBackend?.status !== "paid") {
                  setEndOfMonth((curr) => !curr);
                }
              }}
            />
            <FormInput
              label="Max occurrences (optional, 1–1000)"
              value={maxOccurrences}
              onChangeText={setMaxOccurrences}
              keyboardType="number-pad"
              editable={editingBackend?.status !== "paid"}
              placeholder="e.g. 12"
            />
            <FormInput
              label="Recurrence end date (optional, YYYY-MM-DD)"
              value={endDate}
              onChangeText={setEndDate}
              editable={editingBackend?.status !== "paid"}
              placeholder="2027-12-31"
            />
          </>
        ) : null}
        <Chip
          text={subscription ? "✓ Ye subscription hai" : "Ye subscription hai"}
          active={subscription}
          onPress={() => {
            if (editingBackend?.status !== "paid") {
              setSubscription((current) => {
                const next = !current;
                if (next) setBillIcon("subscription");
                return next;
              });
            }
          }}
        />
        {subscription ? (
          <>
            <Chip
              text={trialEnabled ? "✓ Free trial active" : "Has free trial?"}
              active={trialEnabled}
              onPress={() => {
                if (editingBackend?.status !== "paid") {
                  setTrialEnabled((curr) => !curr);
                }
              }}
            />
            {trialEnabled ? (
              <>
                <FormInput
                  label="Trial end date (YYYY-MM-DD)"
                  value={trialEndsAt}
                  onChangeText={setTrialEndsAt}
                  editable={editingBackend?.status !== "paid"}
                  placeholder="2026-12-28"
                />
                <Text style={styles.caption}>
                  You will receive a trial-ending reminder {reminderDays || "3"} days before this date.
                </Text>
              </>
            ) : null}
          </>
        ) : null}
        <Text style={styles.fieldLabel}>Category icon</Text>
        <View style={styles.pickerList}>
          {BILL_ICON_OPTIONS.map((opt) => (
            <Chip
              key={opt.key}
              text={opt.label}
              active={billIcon === opt.key}
              onPress={() => {
                if (editingBackend?.status !== "paid") setBillIcon(opt.key);
              }}
            />
          ))}
        </View>
        <FormInput
          label="Remind me (days before)"
          value={reminderDays}
          onChangeText={setReminderDays}
          keyboardType="number-pad"
          placeholder="3"
        />
        <FormInput
          label="Payee / Vendor (optional)"
          value={vendor}
          onChangeText={setVendor}
          placeholder="e.g. BESCOM, Netflix"
        />
        <Text style={styles.fieldLabel}>Priority</Text>
        <View style={styles.pickerList}>
          {BILL_PRIORITY_OPTIONS.map((opt) => (
            <Chip
              key={opt}
              text={opt.toUpperCase()}
              active={priority === opt}
              onPress={() => {
                if (editingBackend?.status !== "paid") setPriority(opt);
              }}
            />
          ))}
        </View>
        <Text style={styles.fieldLabel}>Tags (max 10)</Text>
        {tags.length > 0 ? (
          <View style={styles.chipRow}>
            {tags.map((t) => (
              <Chip
                key={t}
                text={`#${t} ✕`}
                active
                onPress={() => {
                  if (editingBackend?.status !== "paid") removeTag(t);
                }}
              />
            ))}
          </View>
        ) : null}
        <View style={styles.pickerList}>
          {SUGGESTED_BILL_TAGS.filter((t) => !tags.includes(t)).map((t) => (
            <Chip
              key={t}
              text={`+ ${t}`}
              active={false}
              onPress={() => {
                if (editingBackend?.status !== "paid") addTag(t);
              }}
            />
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}>
            <FormInput
              label="Custom tag"
              value={tagDraft}
              onChangeText={setTagDraft}
              editable={editingBackend?.status !== "paid"}
              placeholder="e.g. family"
            />
          </View>
          <Action
            title="Add tag"
            secondary
            disabled={editingBackend?.status === "paid" || !tagDraft.trim() || tags.length >= 10}
            onPress={() => addTag(tagDraft)}
          />
        </View>
        <FormInput
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional note"
        />
        <Text style={styles.fieldLabel}>Payment account</Text>
        {accounts.length ? (
          <AccountPicker
            accounts={accounts}
            selectedId={accountId}
            onSelect={(id) => {
              if (editingBackend?.status !== "paid") setAccountId(id);
            }}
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
        updatingLifecycle={isUpdating}
        error={detailsError}
        money={money}
        onSelectPayAccount={setPayAccountId}
        onRetry={() => {
          if (detailsBillId) void fetchBillById(detailsBillId);
        }}
        onPay={() => {
          if (selectedBill) confirmPaidBackend(selectedBill, payAccountId);
        }}
        onPauseSubscription={() => {
          if (!selectedBill) return;
          showConfirm({
            title: "Pause subscription?",
            message: `Pause ${selectedBill.name}? Reminders will stop until you resume it.`,
            confirmText: "Pause",
            onConfirm: () => {
              void pauseBackendSubscription(selectedBill._id).catch((err) =>
                showMessage({
                  title: "Couldn’t pause",
                  message: err instanceof Error ? err.message : "Please try again.",
                  variant: "error",
                }),
              );
            },
          });
        }}
        onResumeSubscription={() => {
          if (!selectedBill) return;
          showConfirm({
            title: "Resume subscription?",
            message: `Resume ${selectedBill.name} from today (IST)?`,
            confirmText: "Resume",
            onConfirm: () => {
              void resumeBackendSubscription(selectedBill._id).catch((err) =>
                showMessage({
                  title: "Couldn’t resume",
                  message: err instanceof Error ? err.message : "Please try again.",
                  variant: "error",
                }),
              );
            },
          });
        }}
        onCancelSubscription={() => {
          if (!selectedBill) return;
          setCancelSheetOpen(true);
        }}
        onEdit={() => {
          if (selectedBill) {
            setDetailsBillId(null);
            clearSelectedBill();
            openEditor(undefined, selectedBill);
          }
        }}
        onUndoPayment={() => {
          if (selectedBill) confirmUndoPayment(selectedBill);
        }}
        onSnooze={() => {
          if (!selectedBill) return;
          setSnoozeSheetOpen(true);
        }}
        onRestore={() => {
          if (!selectedBill) return;
          showConfirm({
            title: "Restore bill?",
            message: `Restore ${selectedBill.name} back to your active bills?`,
            confirmText: "Restore",
            onConfirm: () => {
              void restoreBackendBill(selectedBill._id)
                .then(() => {
                  setDetailsBillId(null);
                  clearSelectedBill();
                  showMessage({
                    title: "Bill restored",
                    message: `${selectedBill.name} has been restored.`,
                    variant: "success",
                  });
                })
                .catch((err) =>
                  showMessage({
                    title: "Couldn’t restore bill",
                    message: err instanceof Error ? err.message : "Please try again.",
                    variant: "error",
                  }),
                );
            },
          });
        }}
        onDelete={() => {
          if (selectedBill) confirmDeleteBackend(selectedBill);
        }}
        onClose={() => {
          setDetailsBillId(null);
          clearSelectedBill();
        }}
      />

      <CancelSubscriptionSheet
        visible={cancelSheetOpen}
        billName={selectedBill?.name ?? "subscription"}
        submitting={isUpdating}
        onConfirmCancel={async (reason) => {
          if (!selectedBill) return;
          await cancelBackendSubscription(selectedBill._id, reason);
          setCancelSheetOpen(false);
          showMessage({
            title: "Subscription cancelled",
            message: `${selectedBill.name} has been cancelled.`,
            variant: "success",
          });
        }}
        onClose={() => setCancelSheetOpen(false)}
      />

      <SnoozeBillSheet
        visible={snoozeSheetOpen}
        billName={selectedBill?.name ?? "bill"}
        currentSnoozedUntil={selectedBill?.snoozedUntil}
        submitting={isUpdating}
        onConfirmSnooze={async (snoozeDays) => {
          if (!selectedBill) return;
          await snoozeBackendBill(selectedBill._id, snoozeDays);
          setSnoozeSheetOpen(false);
          showMessage({
            title: "Reminder snoozed",
            message: `${selectedBill.name} reminder snoozed for ${snoozeDays} ${snoozeDays === 1 ? "day" : "days"}.`,
            variant: "success",
          });
        }}
        onClose={() => setSnoozeSheetOpen(false)}
      />
    </Screen>
  );
}
