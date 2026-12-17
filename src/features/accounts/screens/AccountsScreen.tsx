import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import * as Crypto from "expo-crypto";
import * as Haptics from "expo-haptics";
import * as Network from "expo-network";
import { ArrowLeftRight, Plus, Star, WifiOff } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  EmptyState,
  HeroCard,
  Screen,
  SectionHeader,
  SkeletonCard,
  Title,
} from "../../../components/ui/index";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  IconButton,
  accountIcon,
  parseMoney,
  styles,
  todayIso,
} from "../../../components/shared/FeatureScreenShared";
import {
  formatCurrency,
  fromPaise,
  toPaise,
  useTransactions,
  type FinanceAccount,
  type Transaction,
} from "../../../store/transactions";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useDashboardStore } from "../../../store/dashboard/dashboard.store";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { useWealthStore } from "../../../store/wealth/wealth.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import {
  colors,
  fontFamily,
  gradientDirections,
  gradients,
  radius,
  sizes,
  spacing,
  typography,
} from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import { Reveal } from "../../activity/components/ActivityAnimations";
import { AccountCard } from "../components/AccountCard";
import { AccountLiabilitiesSection } from "../components/AccountLiabilitiesSection";
import {
  AccountAdjustBalanceSheet,
  AccountDetailsSheet,
  AccountEditorSheet,
  AccountTransferSheet,
  AccountVerificationSheet,
} from "../components/AccountModals";

type AccountViewFilter = "all" | "accounts" | "wallets";

// "savings" ko "Savings" dikhane ki jagah user-friendly naam
const KIND_LABELS: Record<string, string> = {
  savings: "Bank",
  wallet: "Wallet",
  cash: "Cash",
};

const kindLabel = (kind: string) =>
  KIND_LABELS[kind] ??
  kind.charAt(0).toUpperCase() + kind.slice(1).replace(/[_-]/g, " ");

const lightHaptic = () => {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
    () => undefined,
  );
};

const successHaptic = () => {
  void Haptics.notificationAsync(
    Haptics.NotificationFeedbackType.Success,
  ).catch(() => undefined);
};

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
  );
}

export function AccountsScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  // Negative balance ka minus sign hamesha dikhe
  const money = (amount: number) => {
    const text = formatFinancialAmount(
      Math.abs(amount),
      hideBalance,
      formatCurrency,
    );
    return amount < 0 && !hideBalance ? `-${text}` : text;
  };
  const localAccounts = useTransactions((state) => state.accounts);
  const localTransactions = useTransactions((state) => state.transactions);
  const localLiabilities = useTransactions((state) => state.liabilities);
  const backendLiabilities = useWealthStore((state) => state.liabilities);
  const fetchBackendLiabilities = useWealthStore(
    (state) => state.fetchLiabilities,
  );
  const addLocalAccount = useTransactions((state) => state.addAccount);
  const updateLocalAccount = useTransactions((state) => state.updateAccount);
  const removeLocalAccount = useTransactions((state) => state.removeAccount);
  const setPrimaryLocalAccount = useTransactions(
    (state) => state.setPrimaryAccount,
  );
  const transferLocal = useTransactions(
    (state) => state.transferBetweenAccounts,
  );

  const backendAccounts = useAccountsStore((state) => state.accounts);
  const backendTotal = useAccountsStore((state) => state.totalBalance);
  const backendSummary = useAccountsStore((state) => state.summary);
  const isLoadingAccounts = useAccountsStore((state) => state.isLoading);
  const isCreatingAccount = useAccountsStore((state) => state.isCreating);
  const isUpdatingAccount = useAccountsStore((state) => state.isUpdating);
  const isTransferring = useAccountsStore((state) => state.isTransferring);
  const accountsError = useAccountsStore((state) => state.error);
  const fetchAccounts = useAccountsStore((state) => state.fetchAccounts);
  const fetchAccountsSummary = useAccountsStore(
    (state) => state.fetchAccountsSummary,
  );
  const createBackendAccount = useAccountsStore((state) => state.createAccount);
  const updateBackendAccount = useAccountsStore((state) => state.updateAccount);
  const setPrimaryBackendAccount = useAccountsStore(
    (state) => state.setPrimaryAccount,
  );
  const deleteBackendAccount = useAccountsStore((state) => state.deleteAccount);
  const transferBackendFunds = useAccountsStore((state) => state.transferFunds);

  const apiTransactions = useTransactionStore((state) => state.transactions);
  const fetchApiTransactions = useTransactionStore(
    (state) => state.fetchTransactions,
  );

  const [sessionChecked, setSessionChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [viewFilter, setViewFilter] = useState<AccountViewFilter>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const mountedRef = useRef(true);
  const savingAccountRef = useRef(false);
  const savingTransferRef = useRef(false);
  const deletingRef = useRef(false);
  const transferKeyRef = useRef<string>(Crypto.randomUUID());
  const occurredAtRef = useRef({ key: "", value: "" });
  const { showMessage, toast } = useFeedback();

  useEffect(() => {
    mountedRef.current = true;
    void Network.getNetworkStateAsync()
      .then((net) => {
        if (mountedRef.current) setIsOffline(net.isConnected === false);
      })
      .catch(() => undefined);

    const subscription = Network.addNetworkStateListener((net) => {
      if (mountedRef.current) setIsOffline(net.isConnected === false);
    });

    return () => {
      mountedRef.current = false;
      subscription.remove();
    };
  }, []);

  const loadScreen = useCallback(
    async (isRefresh = false) => {
      if (isRefresh && mountedRef.current) setRefreshing(true);
      try {
        const session = await getAuthSession();
        if (!mountedRef.current) return;
        const authed = session.status === "authenticated";
        setIsAuthenticated(authed);
        if (authed) {
          await Promise.all([
            fetchAccounts(),
            fetchAccountsSummary(),
            fetchApiTransactions({ reset: true, limit: 50 }),
            fetchBackendLiabilities().catch(() => undefined),
          ]);
        }
      } catch (err) {
        if (mountedRef.current) {
          showMessage({
            title: "Couldn’t load accounts",
            message:
              err instanceof Error
                ? err.message
                : "Please check your connection and try again.",
            variant: "error",
          });
        }
      } finally {
        if (mountedRef.current) {
          setRefreshing(false);
          setSessionChecked(true);
        }
      }
    },
    [fetchAccounts, fetchAccountsSummary, fetchApiTransactions, fetchBackendLiabilities, showMessage],
  );

  useFocusEffect(
    useCallback(() => {
      void loadScreen(false);
    }, [loadScreen]),
  );

  const accounts: FinanceAccount[] = useMemo(
    () =>
      isAuthenticated
        ? backendAccounts.map((a) => ({
            id: a._id,
            name: a.name,
            kind: a.kind,
            balance: a.balance,
            primary: a.isPrimary,
            icon: a.icon,
          }))
        : localAccounts,
    [backendAccounts, isAuthenticated, localAccounts],
  );
  const transactions = isAuthenticated ? apiTransactions : localTransactions;

  const liabilities = useMemo(
    () =>
      isAuthenticated
        ? backendLiabilities.map((l) => ({
            id: l._id,
            name: l.name,
            type: l.type === "credit_card" ? "Credit card" : l.liabilityType || "Loan",
            balance: l.balance,
            dueDate: l.dueDate ?? undefined,
            minDue: l.minDue ?? undefined,
            emi: l.emi ?? undefined,
            updatedAt: l.updatedAt,
          }))
        : localLiabilities,
    [backendLiabilities, isAuthenticated, localLiabilities],
  );

  const accountTransactionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (isAuthenticated) {
      backendAccounts.forEach((acc) => {
        if (typeof acc.activityCount === "number") {
          counts.set(acc._id, acc.activityCount);
        }
      });
    }
    accounts.forEach((acc) => {
      if (counts.has(acc.id)) return;
      const count = transactions.filter((item) => {
        const tx = item as Transaction & {
          accountId?: string | null;
          toAccountId?: string | null;
        };
        if (tx.accountId || tx.toAccountId) {
          return tx.accountId === acc.id || tx.toAccountId === acc.id;
        }
        return item.account === acc.name || item.toAccount === acc.name;
      }).length;
      counts.set(acc.id, count);
    });
    return counts;
  }, [accounts, backendAccounts, isAuthenticated, transactions]);

  // Save/delete/transfer ke baad list aur total dobara lao.
  // Refresh fail ho to bhi action ko "failed" mat dikhao.
  const refreshAccounts = useCallback(async () => {
    await Promise.allSettled([
      fetchAccounts(),
      fetchAccountsSummary(),
      fetchApiTransactions({ reset: true }),
      useDashboardStore.getState().fetchOverview(),
    ]);
  }, [fetchAccounts, fetchAccountsSummary, fetchApiTransactions]);

  const [editorOpen, setEditorOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceAccount | null>(null);
  const [details, setDetails] = useState<FinanceAccount | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<FinanceAccount | null>(null);
  const [actualBalance, setActualBalance] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [verifyingAccount, setVerifyingAccount] =
    useState<FinanceAccount | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<FinanceAccount["kind"]>("savings");
  const [balance, setBalance] = useState("");
  const [primary, setPrimary] = useState(false);
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDate, setTransferDate] = useState(todayIso());
  const [note, setNote] = useState("");

  useEffect(() => {
    // Initialization of fromId/toId is handled in openTransfer
  }, []);

  const total = isAuthenticated
    ? backendSummary
      ? fromPaise(backendSummary.totalBalancePaise)
      : backendTotal
    : fromPaise(
        accounts.reduce((sum, account) => sum + toPaise(account.balance), 0),
      );

  const accountsSubtotal = useMemo(
    () =>
      fromPaise(
        accounts
          .filter((a) => a.kind !== "wallet")
          .reduce((sum, a) => sum + toPaise(a.balance), 0),
      ),
    [accounts],
  );

  const walletsSubtotal = useMemo(
    () =>
      fromPaise(
        accounts
          .filter((a) => a.kind === "wallet")
          .reduce((sum, a) => sum + toPaise(a.balance), 0),
      ),
    [accounts],
  );

  // Primary account hamesha sabse upar dikhe
  const filteredAccounts = useMemo(() => {
    const base =
      viewFilter === "accounts"
        ? accounts.filter((a) => a.kind !== "wallet")
        : viewFilter === "wallets"
          ? accounts.filter((a) => a.kind === "wallet")
          : accounts;
    return [...base].sort(
      (a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)),
    );
  }, [accounts, viewFilter]);

  const heroLabel =
    viewFilter === "accounts"
      ? "Accounts balance"
      : viewFilter === "wallets"
        ? "Total wallet balance"
        : "Total balance";

  const heroAmount =
    viewFilter === "accounts"
      ? accountsSubtotal
      : viewFilter === "wallets"
        ? walletsSubtotal
        : total;

  const primaryAccount = useMemo(
    () => accounts.find((a) => a.primary),
    [accounts],
  );

  // Selected filter ke accounts ka hi balance split (paise math, sirf positive)
  const allocation = useMemo(() => {
    const map = new Map<string, number>();
    filteredAccounts.forEach((a) => {
      const p = toPaise(a.balance);
      if (p > 0) map.set(a.kind, (map.get(a.kind) ?? 0) + p);
    });
    const sumPaise = Array.from(map.values()).reduce((s, v) => s + v, 0);
    if (sumPaise <= 0) return [];
    return Array.from(map.entries())
      .map(([k, valuePaise]) => ({
        kind: k,
        value: fromPaise(valuePaise),
        ratio: valuePaise / sumPaise,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, colors.chart.length);
  }, [filteredAccounts]);

  const addLabel = "Add new";
  const defaultNewKind: FinanceAccount["kind"] =
    viewFilter === "wallets" ? "wallet" : "savings";

  const openEditor = (
    account?: FinanceAccount,
    defaultKind: FinanceAccount["kind"] = "savings",
  ) => {
    setEditing(account ?? null);
    setName(account?.name ?? "");
    setKind(account?.kind ?? defaultKind);
    setBalance(account ? String(account.balance) : "0");
    setPrimary(account?.primary ?? accounts.length === 0);
    setEditorOpen(true);
  };

  const saveAccount = async () => {
    if (savingAccountRef.current || isCreatingAccount || isUpdatingAccount)
      return;
    if (isAuthenticated && isOffline) {
      showMessage({
        title: "Offline mode",
        message: "Internet connect hone par account save karein.",
        variant: "warning",
      });
      return;
    }

    const trimmedName = name.trim();
    const isDuplicateName = accounts.some(
      (a) =>
        a.name.toLowerCase() === trimmedName.toLowerCase() &&
        a.id !== editing?.id,
    );
    const trimmedBalance = balance.trim();
    const hasValidBalance = editing
      ? true
      : trimmedBalance === "" || /^\d+(\.\d{1,2})?$/.test(trimmedBalance);
    const parsedOpeningBalance =
      trimmedBalance === "" ? 0 : parseMoney(trimmedBalance);

    if (!trimmedName || !hasValidBalance || isDuplicateName) {
      showMessage({
        title: "Check account details",
        message:
          "Use a unique account name and a valid opening balance of zero or more.",
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      savingAccountRef.current = true;
      try {
        if (editing) {
          await updateBackendAccount(editing.id, {
            name: trimmedName,
            kind,
            isPrimary: primary,
            icon: accountIcon(kind),
          });
        } else {
          await createBackendAccount({
            name: trimmedName,
            kind,
            openingBalance: parsedOpeningBalance,
            currency: "INR",
            isPrimary: primary,
            icon: accountIcon(kind),
          });
        }
        await refreshAccounts();
        if (!mountedRef.current) return;
        setEditorOpen(false);
        successHaptic();
        showMessage({
          title: editing ? "Account updated" : "Account saved",
          message: "Your account has been synced with Finora.",
          variant: "success",
        });
      } catch (err) {
        if (mountedRef.current) {
          showMessage({
            title: "Couldn’t save account",
            message: err instanceof Error ? err.message : "Please try again.",
            variant: "error",
          });
        }
      } finally {
        savingAccountRef.current = false;
      }
      return;
    }

    if (editing) {
      updateLocalAccount(editing.id, {
        name: trimmedName,
        kind,
        balance: editing.balance,
        primary,
        icon: accountIcon(kind),
      });
    } else {
      addLocalAccount({
        name: trimmedName,
        kind,
        balance: parsedOpeningBalance,
        primary,
        icon: accountIcon(kind),
      });
    }
    setEditorOpen(false);
    successHaptic();
    showMessage({
      title: editing ? "Account updated" : "Account saved",
      message:
        "Account details are saved on this device. Past activity has been kept and account references updated.",
      variant: "success",
    });
  };

  const handleConfirmAdjustBalance = async () => {
    if (!adjustTarget || savingAccountRef.current) return;
    const trimmedActual = actualBalance.trim();
    const hasValidFormat = /^-?\d+(\.\d{1,2})?$/.test(trimmedActual);
    const parsedActual = hasValidFormat ? Number(trimmedActual) : NaN;
    if (!hasValidFormat || !Number.isFinite(parsedActual)) {
      showMessage({
        title: "Invalid balance",
        message: "Please enter a valid actual account balance (up to 2 decimals).",
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      savingAccountRef.current = true;
      try {
        await updateBackendAccount(adjustTarget.id, {
          balance: parsedActual,
          ...(adjustReason.trim() ? { reason: adjustReason.trim() } : {}),
        });
        await refreshAccounts();
        if (!mountedRef.current) return;
        setAdjustTarget(null);
        setAdjustReason("");
        setDetails(null);
        successHaptic();
        toast.success("Account balance reconciled.");
      } catch (err) {
        if (mountedRef.current) {
          showMessage({
            title: "Couldn’t adjust balance",
            message: err instanceof Error ? err.message : "Please try again.",
            variant: "error",
          });
        }
      } finally {
        savingAccountRef.current = false;
      }
      return;
    }

    updateLocalAccount(adjustTarget.id, {
      name: adjustTarget.name,
      kind: adjustTarget.kind,
      balance: parsedActual,
      primary: adjustTarget.primary,
      icon: adjustTarget.icon,
    });
    setAdjustTarget(null);
    setDetails(null);
    successHaptic();
    toast.success("Account balance updated.");
  };

  const saveTransfer = async () => {
    if (savingTransferRef.current || isTransferring) return;
    if (isAuthenticated && isOffline) {
      showMessage({
        title: "Offline mode",
        message: "Internet connect hone par transfer karein.",
        variant: "warning",
      });
      return;
    }

    const amountValid = /^\d+(\.\d{1,2})?$/.test(transferAmount.trim());
    const amt = parseMoney(transferAmount);
    if (
      !amountValid ||
      toPaise(amt) <= 0 ||
      !isValidIsoDate(transferDate) ||
      transferDate > todayIso()
    ) {
      showMessage({
        title: "Check transfer details",
        message:
          "Enter a positive amount (max 2 decimals) and valid non-future date.",
        variant: "warning",
      });
      return;
    }
    if (!fromId || !toId || fromId === toId) {
      showMessage({
        title: "Check transfer details",
        message: "Choose two different accounts.",
        variant: "warning",
      });
      return;
    }

    const fromAccount = accounts.find((a) => a.id === fromId);
    const toLiability = liabilities.find((l) => l.id === toId);
    if (!fromAccount || toPaise(amt) > toPaise(fromAccount.balance)) {
      showMessage({
        title: "Transfer failed",
        message: "Balance kam hai",
        variant: "warning",
      });
      return;
    }
    if (toLiability && toPaise(amt) > toPaise(toLiability.balance)) {
      showMessage({
        title: "Transfer failed",
        message: "Outstanding se zyada payment nahi kar sakte",
        variant: "warning",
      });
      return;
    }

    if (isAuthenticated) {
      savingTransferRef.current = true;
      // 12:00 UTC aaj ke liye future ho sakta hai (IST me 5:30 PM se pehle).
      // Retry par same key ke saath same time jaye.
      if (occurredAtRef.current.key !== transferKeyRef.current) {
        const noon = Date.parse(`${transferDate}T12:00:00.000Z`);
        occurredAtRef.current = {
          key: transferKeyRef.current,
          value: new Date(Math.min(noon, Date.now())).toISOString(),
        };
      }
      try {
        await transferBackendFunds({
          fromAccountId: fromId,
          toAccountId: toId,
          amount: amt,
          occurredAt: occurredAtRef.current.value,
          note: note.trim() || undefined,
          idempotencyKey: transferKeyRef.current,
        });
        await Promise.allSettled([
          refreshAccounts(),
          fetchApiTransactions({ reset: true, limit: 50 }),
        ]);
        if (!mountedRef.current) return;
        transferKeyRef.current = Crypto.randomUUID();
        setTransferOpen(false);
        setTransferAmount("");
        setNote("");
        successHaptic();
        toast.success(
          `₹${amt.toLocaleString("en-IN", { maximumFractionDigits: 2 })} transfer ho gaya`,
        );
      } catch (err) {
        if (mountedRef.current) {
          const code = (err as { code?: string })?.code;
          const friendly =
            code === "INSUFFICIENT_BALANCE"
              ? "Balance kam hai"
              : code === "ACCOUNT_NOT_FOUND"
                ? "Account nahi mila"
                : code === "SAME_ACCOUNT"
                  ? "From aur To account alag chuno"
                  : code === "OVERPAYMENT"
                    ? "Outstanding se zyada payment nahi kar sakte"
                    : err instanceof Error
                      ? err.message
                      : "Network error, dobara try karo";
          showMessage({
            title: "Transfer failed",
            message: friendly,
            variant: "error",
          });
        }
      } finally {
        savingTransferRef.current = false;
      }
      return;
    }

    if (toLiability) {
      showMessage({
        title: "Sign in required",
        message:
          "Liability bill payments require an authenticated Finora account.",
        variant: "info",
      });
      return;
    }

    if (!transferLocal(fromId, toId, amt, `${transferDate}T12:00:00`, note)) {
      showMessage({
        title: "Transfer not recorded",
        message:
          fromId === toId
            ? "Choose two different accounts."
            : "Check available balance, amount, and whether this transfer was already recorded today.",
        variant: "warning",
      });
      return;
    }
    setTransferOpen(false);
    setTransferAmount("");
    setNote("");
    successHaptic();
    showMessage({
      title: "Transfer recorded",
      message:
        "This local bookkeeping transfer updated both account balances. No bank transfer was initiated.",
      variant: "success",
    });
  };

  const handleSetPrimary = async (account: FinanceAccount) => {
    lightHaptic();
    if (!isAuthenticated) {
      setPrimaryLocalAccount(account.id);
      toast.success(`${account.name} ab primary hai`);
      return;
    }
    if (isOffline) {
      showMessage({
        title: "Offline mode",
        message: "Internet connect hone par primary account badlein.",
        variant: "warning",
      });
      return;
    }
    try {
      await setPrimaryBackendAccount(account.id);
      if (mountedRef.current) {
        successHaptic();
        toast.success(`${account.name} ab primary hai`);
      }
    } catch (err) {
      if (mountedRef.current) {
        showMessage({
          title: "Couldn’t update primary account",
          message: err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        });
      }
    }
  };

  const handleDeleteAccount = async (account: FinanceAccount) => {
    if (deletingRef.current) return;
    if (isAuthenticated && isOffline) {
      showMessage({
        title: "Offline mode",
        message: "Internet connect hone par account delete karein.",
        variant: "warning",
      });
      return;
    }
    if (!isAuthenticated && accounts.length <= 1) {
      showMessage({
        title: "Cannot delete last account",
        message: "Kam se kam ek asset account hona zaroori hai.",
        variant: "warning",
      });
      return;
    }

    deletingRef.current = true;
    try {
      if (isAuthenticated) {
        if (account.primary) {
          const nextPrimary = accounts.find((a) => a.id !== account.id);
          if (nextPrimary) {
            await setPrimaryBackendAccount(nextPrimary.id);
          }
        }
        await deleteBackendAccount(account.id);
        await refreshAccounts();
      } else {
        removeLocalAccount(account.id);
      }
      if (mountedRef.current) {
        successHaptic();
        toast.success("Account delete ho gaya");
      }
    } catch (err) {
      if (mountedRef.current) {
        showMessage({
          title: "Couldn’t delete account",
          message: err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        });
      }
    } finally {
      deletingRef.current = false;
    }
  };

  const openTransfer = () => {
    if (accounts.length < 2 && liabilities.length === 0) {
      showMessage({
        title: "Transfer unavailable",
        message: "Transfer ke liye kam se kam 2 accounts chahiye.",
        variant: "info",
      });
      return;
    }
    const primaryId =
      accounts.find((a) => a.primary)?.id ?? accounts[0]?.id ?? "";
    setFromId(primaryId);
    setToId(
      accounts.find((a) => a.id !== primaryId)?.id ?? liabilities[0]?.id ?? "",
    );
    setTransferAmount("");
    setTransferDate(todayIso());
    setNote("");
    transferKeyRef.current = Crypto.randomUUID();
    setTransferOpen(true);
  };

  const tap = (fn: () => void) => () => {
    lightHaptic();
    fn();
  };

  return (
    <Screen
      refreshControl={
        isAuthenticated ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadScreen(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
    >
      <Title
        title="Accounts & wallets"
        right={
          <IconButton
            label={viewFilter === "wallets" ? "Add wallet" : "Add account"}
            onPress={() => openEditor(undefined, defaultNewKind)}
          >
            <Plus size={20} color={colors.primary} />
          </IconButton>
        }
      />

      {isOffline ? (
        <View style={ui.offlineBanner}>
          <WifiOff size={16} color={colors.warning} />
          <Text style={ui.offlineText}>
            You’re offline. Showing the last synced data.
          </Text>
        </View>
      ) : null}

      {/* Segmented filter: All / Accounts / Wallets */}
      <View style={ui.segment}>
        {(
          [
            { key: "all", label: "All" },
            { key: "accounts", label: "Accounts" },
            { key: "wallets", label: "Wallets" },
          ] as const
        ).map((tab) => {
          const active = viewFilter === tab.key;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              accessibilityLabel={`Show ${tab.label}`}
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) lightHaptic();
                setViewFilter(tab.key);
              }}
              style={ui.segmentItem}
            >
              {active ? (
                <LinearGradient
                  pointerEvents="none"
                  colors={gradients.primary}
                  {...gradientDirections.primary}
                  style={ui.segmentActiveBg}
                />
              ) : null}
              <Text
                style={[
                  ui.segmentText,
                  { color: active ? colors.onPrimary : colors.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Hero summary */}
      <HeroCard style={ui.heroCard}>
        <Text style={styles.summaryLabel}>{heroLabel}</Text>
        <Text style={ui.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
          {sessionChecked ? money(heroAmount) : "—"}
        </Text>

        <View style={ui.heroMetaRow}>
          <View style={ui.heroChip}>
            <Text style={ui.heroChipText}>
              {filteredAccounts.length}{" "}
              {viewFilter === "wallets"
                ? filteredAccounts.length === 1
                  ? "wallet"
                  : "wallets"
                : filteredAccounts.length === 1
                  ? "account"
                  : "accounts"}
            </Text>
          </View>
          {viewFilter === "all" && walletsSubtotal > 0 ? (
            <View style={ui.heroChip}>
              <Text style={ui.heroChipText}>
                Wallets {sessionChecked ? money(walletsSubtotal) : "—"}
              </Text>
            </View>
          ) : null}
          {primaryAccount ? (
            <View style={ui.heroChip}>
              <Star size={12} color={colors.primary} fill={colors.primary} />
              <Text
                style={[ui.heroChipText, ui.heroChipFlex]}
                numberOfLines={1}
              >
                {primaryAccount.name}
              </Text>
            </View>
          ) : null}
        </View>

        {allocation.length > 0 ? (
          <View style={ui.allocationWrap}>
            <View style={ui.allocationBar}>
              {allocation.map((seg, i) => (
                <View
                  key={seg.kind}
                  style={{
                    flex: seg.ratio,
                    height: "100%",
                    backgroundColor: colors.chart[i % colors.chart.length],
                    marginRight: i === allocation.length - 1 ? 0 : spacing.xxs,
                  }}
                />
              ))}
            </View>
            <View style={ui.legendRow}>
              {allocation.map((seg, i) => (
                <View key={seg.kind} style={ui.legendItem}>
                  <View
                    style={[
                      ui.legendDot,
                      {
                        backgroundColor: colors.chart[i % colors.chart.length],
                      },
                    ]}
                  />
                  <Text style={ui.legendText}>
                    {kindLabel(seg.kind)} {Math.round(seg.ratio * 100)}%
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={ui.quickRow}>
          <View style={ui.quickCell}>
            <Action
              title="Transfer"
              icon={<ArrowLeftRight size={16} color={colors.onPrimary} />}
              onPress={() => {
                lightHaptic();
                openTransfer();
              }}
              style={ui.quickAction}
            />
          </View>
          <View style={ui.quickCell}>
            <Action
              title={addLabel}
              secondary
              icon={<Plus size={16} color={colors.primary} />}
              onPress={tap(() => openEditor(undefined, defaultNewKind))}
              style={ui.quickAction}
            />
          </View>
        </View>
      </HeroCard>

      <SectionHeader
        title={
          viewFilter === "wallets"
            ? "Your wallets"
            : viewFilter === "accounts"
              ? "Your bank & cash"
              : "Your accounts"
        }
        right={
          <View style={ui.countPill}>
            <Text style={ui.countPillText}>{filteredAccounts.length}</Text>
          </View>
        }
      />

      {!sessionChecked ||
      (isAuthenticated && isLoadingAccounts && accounts.length === 0) ? (
        <View style={ui.list}>
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </View>
      ) : isAuthenticated && accountsError && accounts.length === 0 ? (
        <EmptyState
          title="Could not load accounts"
          detail={accountsError}
          action={
            <Action
              title="Retry"
              secondary
              onPress={() => void loadScreen(true)}
            />
          }
        />
      ) : filteredAccounts.length === 0 ? (
        <EmptyState
          title={
            viewFilter === "wallets" ? "No wallets yet" : "No accounts yet"
          }
          detail={
            viewFilter === "wallets"
              ? "Add a UPI or digital wallet to track its available balance."
              : "Add a cash, wallet, or bank account to track its balance."
          }
          action={
            <Action
              title={viewFilter === "wallets" ? "Add wallet" : "Add account"}
              onPress={() => openEditor(undefined, defaultNewKind)}
            />
          }
        />
      ) : (
        <View style={ui.list}>
          {filteredAccounts.map((account, index) => {
            const backendAcc = isAuthenticated
              ? backendAccounts.find((b) => b._id === account.id)
              : undefined;
            return (
              <Reveal key={account.id} trigger={viewFilter} index={index}>
                <AccountCard
                  account={account}
                  transactionCount={
                    accountTransactionCounts.get(account.id) ?? 0
                  }
                  formattedBalance={money(account.balance)}
                  verificationStatus={backendAcc?.verificationStatus}
                  onPressDetails={() => {
                    lightHaptic();
                    setDetails(account);
                  }}
                  onSetPrimary={() => void handleSetPrimary(account)}
                  onEdit={() => openEditor(account)}
                  onVerify={
                    isAuthenticated
                      ? () => setVerifyingAccount(account)
                      : undefined
                  }
                  onRemove={() => void handleDeleteAccount(account)}
                />
              </Reveal>
            );
          })}
        </View>
      )}

      <AccountLiabilitiesSection liabilities={liabilities} money={money} />

      <AccountEditorSheet
        visible={editorOpen}
        editing={editing}
        name={name}
        kind={kind}
        balance={balance}
        primary={primary}
        hideBalance={hideBalance}
        saving={isCreatingAccount || isUpdatingAccount}
        onChangeName={setName}
        onChangeKind={setKind}
        onChangeBalance={setBalance}
        onTogglePrimary={() => setPrimary((current) => !current)}
        onSave={saveAccount}
        onClose={() => setEditorOpen(false)}
      />
      <AccountTransferSheet
        visible={transferOpen}
        accounts={accounts}
        liabilities={liabilities}
        fromId={fromId}
        toId={toId}
        transferAmount={transferAmount}
        transferDate={transferDate}
        note={note}
        hideBalance={hideBalance}
        totalBalance={total}
        submitting={isTransferring}
        isOffline={isOffline}
        onSelectFrom={(value) => {
          setFromId(value);
          if (value === toId)
            setToId(accounts.find((a) => a.id !== value)?.id ?? "");
          transferKeyRef.current = Crypto.randomUUID();
        }}
        onSelectTo={(value) => {
          setToId(value);
          transferKeyRef.current = Crypto.randomUUID();
        }}
        onSwapAccounts={() => {
          if (accounts.some((a) => a.id === toId)) {
            const prevFrom = fromId;
            setFromId(toId);
            setToId(prevFrom);
            transferKeyRef.current = Crypto.randomUUID();
          }
        }}
        onChangeAmount={(value) => {
          setTransferAmount(value);
          transferKeyRef.current = Crypto.randomUUID();
        }}
        onChangeDate={(value) => {
          setTransferDate(value);
          transferKeyRef.current = Crypto.randomUUID();
        }}
        onChangeNote={(value) => {
          setNote(value);
          transferKeyRef.current = Crypto.randomUUID();
        }}
        onSave={saveTransfer}
        onClose={() => setTransferOpen(false)}
      />
      <AccountDetailsSheet
        details={details}
        openingBalance={
          details && isAuthenticated
            ? backendAccounts.find((a) => a._id === details.id)?.openingBalance
            : undefined
        }
        transactions={transactions}
        isAuthenticated={isAuthenticated}
        money={money}
        onAdjustBalance={() => {
          if (!details) return;
          const target = details;
          setDetails(null);
          setActualBalance(String(target.balance));
          setAdjustReason("");
          setAdjustTarget(target);
        }}
        onEdit={() => {
          if (!details) return;
          const target = details;
          setDetails(null);
          openEditor(target);
        }}
        onDelete={() => {
          if (!details) return;
          const target = details;
          setDetails(null);
          void handleDeleteAccount(target);
        }}
        onClose={() => setDetails(null)}
      />
      <AccountAdjustBalanceSheet
        account={adjustTarget}
        actualBalance={actualBalance}
        reason={adjustReason}
        hideBalance={hideBalance}
        saving={isUpdatingAccount}
        money={money}
        onChangeActualBalance={setActualBalance}
        onChangeReason={setAdjustReason}
        onConfirm={() => void handleConfirmAdjustBalance()}
        onClose={() => {
          setAdjustTarget(null);
          setAdjustReason("");
        }}
      />
      <AccountVerificationSheet
        account={verifyingAccount}
        onVerified={() => {
          void fetchAccounts();
          void fetchAccountsSummary();
        }}
        onClose={() => setVerifyingAccount(null)}
      />
    </Screen>
  );
}

const ui = StyleSheet.create({
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.warningSurface,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  offlineText: { color: colors.warning, ...typography.caption, flex: 1 },

  heroCard: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
  heroAmount: {
    color: colors.text,
    ...typography.numericLarge,
  },
  heroMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    maxWidth: "100%",
  },
  heroChipText: { color: colors.textSecondary, ...typography.chip },
  heroChipFlex: { flexShrink: 1 },

  allocationWrap: { marginTop: spacing.sm },
  allocationBar: {
    flexDirection: "row",
    height: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.cardElevated,
    overflow: "hidden",
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing.md,
    rowGap: spacing.xs,
    marginTop: spacing.sm,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  legendDot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radius.pill,
  },
  legendText: { color: colors.textSecondary, ...typography.caption },

  // Dono buttons barabar width, label kabhi 2 line me nahi tootega
  quickRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  quickCell: { flex: 1, minWidth: 0 },
  quickAction: { width: "100%" },

  countPill: {
    minWidth: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  countPillText: { color: colors.primary, ...typography.numericSmall },

  list: { gap: spacing.md },

  segment: {
    flexDirection: "row",
    padding: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentItem: {
    flex: 1,
    minHeight: sizes.touchTarget - spacing.sm,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  segmentActiveBg: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.full,
  },
  segmentText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
  },
});
