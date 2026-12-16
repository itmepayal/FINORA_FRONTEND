import { useCallback, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  EmptyState,
  Progress,
  Screen,
  Title,
} from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  formatCurrency,
  fromPaise,
  toPaise,
  useTransactions,
  type Investment,
  type Liability,
  type WealthAsset,
} from "../../../store/transactions";
import { useAccountsStore } from "../../../store/accounts/accounts.store";
import { useWealthStore } from "../../../store/wealth/wealth.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import type {
  LiabilityKind,
  WealthLiability,
  WealthRecord,
} from "../../../services/wealth/wealth.types";
import { colors, spacing } from "../../../theme";
import { formatFinancialAmount } from "../../../utils/financial-display";
import {
  dateLabel,
  parseMoney,
  styles,
  todayIso,
} from "../../../components/shared/FeatureScreenShared";
import { WealthItemRow } from "../components/WealthItemRow";
import { WealthEditorSheet } from "../components/WealthEditorSheet";
import {
  WealthLifecycleSheet,
  type WealthLifecycleMode,
} from "../components/WealthLifecycleSheet";

export function WealthDashboardScreen() {
  const hideBalance = useTransactions((state) => state.preferences.hideBalance);
  const money = (amount: number) =>
    formatFinancialAmount(amount, hideBalance, formatCurrency);

  // Local store (unauthenticated fallback)
  const localAccounts = useTransactions((state) => state.accounts);
  const localInvestments = useTransactions((state) => state.investments);
  const localAssets = useTransactions((state) => state.assets);
  const localLiabilities = useTransactions((state) => state.liabilities);
  const addLocalInvestment = useTransactions((state) => state.addInvestment);
  const addLocalAsset = useTransactions((state) => state.addAsset);
  const addLocalLiability = useTransactions((state) => state.addLiability);
  const updateLocalInvestment = useTransactions(
    (state) => state.updateInvestment,
  );
  const updateLocalAsset = useTransactions((state) => state.updateAsset);
  const updateLocalLiability = useTransactions(
    (state) => state.updateLiability,
  );
  const removeLocalInvestment = useTransactions(
    (state) => state.removeInvestment,
  );
  const removeLocalAsset = useTransactions((state) => state.removeAsset);
  const removeLocalLiability = useTransactions(
    (state) => state.removeLiability,
  );

  // Backend stores (authenticated mode)
  const backendAccounts = useAccountsStore((s) => s.accounts);
  const fetchBackendAccounts = useAccountsStore((s) => s.fetchAccounts);
  const summary = useWealthStore((s) => s.summary);
  const backendInvestments = useWealthStore((s) => s.investments);
  const backendAssets = useWealthStore((s) => s.assets);
  const backendLiabilities = useWealthStore((s) => s.liabilities);
  const isLoading = useWealthStore((s) => s.isLoading);
  const isRefreshing = useWealthStore((s) => s.isRefreshing);
  const isMutating = useWealthStore((s) => s.isMutating);
  const wealthError = useWealthStore((s) => s.error);
  const fetchSummary = useWealthStore((s) => s.fetchSummary);
  const addBackendInvestment = useWealthStore((s) => s.addInvestment);
  const editBackendInvestment = useWealthStore((s) => s.editInvestment);
  const removeBackendInvestment = useWealthStore((s) => s.removeInvestment);
  const addBackendAsset = useWealthStore((s) => s.addAsset);
  const editBackendAsset = useWealthStore((s) => s.editAsset);
  const removeBackendAsset = useWealthStore((s) => s.removeAsset);
  const addBackendLiability = useWealthStore((s) => s.addLiability);
  const editBackendLiability = useWealthStore((s) => s.editLiability);
  const removeBackendLiability = useWealthStore((s) => s.removeLiability);
  const sellBackendInvestment = useWealthStore((s) => s.sellInvestment);
  const disposeBackendAsset = useWealthStore((s) => s.disposeAsset);
  const repayBackendLiability = useWealthStore((s) => s.repayLiability);

  const { showConfirm, toast } = useFeedback();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [editor, setEditor] = useState<
    "investment" | "asset" | "liability" | null
  >(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [liabilityKind, setLiabilityKind] =
    useState<LiabilityKind>("credit_card");
  const [value, setValue] = useState("");
  const [emi, setEmi] = useState("");
  const [lender, setLender] = useState("");
  const [interestRatePct, setInterestRatePct] = useState("");
  const [termMonths, setTermMonths] = useState("");
  const [minDue, setMinDue] = useState("");
  const [disburseToAccountId, setDisburseToAccountId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [fundingAccountId, setFundingAccountId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [lifecycleMode, setLifecycleMode] = useState<WealthLifecycleMode>(null);
  const [lifecycleTarget, setLifecycleTarget] = useState<{
    id: string;
    name: string;
    availableQuantity?: number;
  } | null>(null);
  const [lifecycleAccountId, setLifecycleAccountId] = useState("");
  const [lifecycleAmount, setLifecycleAmount] = useState("");
  const [lifecycleQuantity, setLifecycleQuantity] = useState("");
  const [lifecycleInterest, setLifecycleInterest] = useState("");
  const [lifecycleFee, setLifecycleFee] = useState("");
  const [lifecycleNote, setLifecycleNote] = useState("");
  const [lifecycleError, setLifecycleError] = useState<string | null>(null);

  const openLifecycle = (
    mode: Exclude<WealthLifecycleMode, null>,
    id: string,
    itemName: string,
    defaultAmount: number,
    availableQuantity?: number,
  ) => {
    setLifecycleMode(mode);
    setLifecycleTarget({ id, name: itemName, availableQuantity });
    setLifecycleAccountId(
      mode === "dispose" ? "" : (backendAccounts[0]?._id ?? ""),
    );
    setLifecycleAmount(defaultAmount > 0 ? String(defaultAmount) : "");
    setLifecycleQuantity(
      availableQuantity !== undefined && availableQuantity > 0
        ? String(availableQuantity)
        : "",
    );
    setLifecycleInterest("");
    setLifecycleFee("");
    setLifecycleNote("");
    setLifecycleError(null);
  };

  const handleLifecycleSubmit = async () => {
    if (!lifecycleMode || !lifecycleTarget || isMutating) return;
    setLifecycleError(null);
    const amountNum = lifecycleAmount.trim() ? parseMoney(lifecycleAmount) : 0;
    const qtyNum = lifecycleQuantity.trim()
      ? Number(lifecycleQuantity.trim())
      : undefined;
    const interestNum = lifecycleInterest.trim()
      ? parseMoney(lifecycleInterest)
      : 0;
    const feeNum = lifecycleFee.trim() ? parseMoney(lifecycleFee) : 0;
    const noteTrimmed = lifecycleNote.trim() || undefined;
    const idempotencyKey = `wealth-${lifecycleMode}-${lifecycleTarget.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (
      (lifecycleMode === "sell" || lifecycleMode === "repay") &&
      !lifecycleAccountId
    ) {
      setLifecycleError("Please select an account first.");
      return;
    }

    if (lifecycleMode === "sell" && qtyNum !== undefined) {
      if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
        setLifecycleError("Units to sell must be greater than 0.");
        return;
      }
      if (
        lifecycleTarget.availableQuantity !== undefined &&
        lifecycleTarget.availableQuantity > 0 &&
        qtyNum > lifecycleTarget.availableQuantity
      ) {
        setLifecycleError(
          `Cannot sell more than available units (${lifecycleTarget.availableQuantity}).`,
        );
        return;
      }
    }

    try {
      if (lifecycleMode === "sell") {
        await sellBackendInvestment(lifecycleTarget.id, {
          accountId: lifecycleAccountId,
          proceeds: amountNum,
          quantity: qtyNum,
          note: noteTrimmed,
          idempotencyKey,
        });
        toast.success("Investment sold and proceeds credited.");
      } else if (lifecycleMode === "dispose") {
        await disposeBackendAsset(lifecycleTarget.id, {
          accountId: lifecycleAccountId || null,
          proceeds: amountNum,
          note: noteTrimmed,
          idempotencyKey,
        });
        toast.success("Asset disposed.");
      } else {
        if (amountNum + interestNum + feeNum <= 0) {
          setLifecycleError(
            "Enter principal, interest, or fee greater than 0.",
          );
          return;
        }
        await repayBackendLiability(lifecycleTarget.id, {
          accountId: lifecycleAccountId,
          principal: amountNum,
          interest: interestNum,
          fee: feeNum,
          note: noteTrimmed,
          idempotencyKey,
        });
        toast.success("Repayment recorded.");
      }
      setLifecycleMode(null);
      setLifecycleTarget(null);
    } catch (err) {
      setLifecycleError(
        err instanceof Error ? err.message : "Operation failed.",
      );
    }
  };

  const loadData = useCallback(
    async (refresh = false) => {
      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      setAuthChecked(true);
      if (authed) {
        await Promise.all([
          fetchSummary(refresh),
          fetchBackendAccounts().catch(() => {}),
        ]);
      }
    },
    [fetchBackendAccounts, fetchSummary],
  );

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData]),
  );

  // Authoritative backend totals when authenticated, local paise math otherwise
  const localCash = fromPaise(
    localAccounts.reduce((sum, account) => sum + toPaise(account.balance), 0),
  );
  const localInvTotal = fromPaise(
    localInvestments.reduce((sum, item) => sum + toPaise(item.value), 0),
  );
  const localAssetTotal = fromPaise(
    localAssets.reduce((sum, item) => sum + toPaise(item.value), 0),
  );
  const localLiabilityTotal = fromPaise(
    localLiabilities.reduce((sum, item) => sum + toPaise(item.balance), 0),
  );
  const localTotalAssets = fromPaise(
    toPaise(localCash) + toPaise(localInvTotal) + toPaise(localAssetTotal),
  );

  const cash = isAuthenticated ? (summary?.totals.cash ?? 0) : localCash;
  const investmentTotal = isAuthenticated
    ? (summary?.totals.investments ?? 0)
    : localInvTotal;
  const assetTotal = isAuthenticated
    ? (summary?.totals.assets ?? 0)
    : localAssetTotal;
  const goalsSaved = isAuthenticated ? (summary?.totals.goalsSaved ?? 0) : 0;
  const totalAssets = isAuthenticated
    ? (summary?.totals.totalAssets ?? 0)
    : localTotalAssets;
  const liabilityTotal = isAuthenticated
    ? (summary?.totals.liabilities ?? 0)
    : localLiabilityTotal;
  const netWorth = isAuthenticated
    ? (summary?.totals.netWorth ?? 0)
    : fromPaise(toPaise(localTotalAssets) - toPaise(localLiabilityTotal));

  const open = (kind: "investment" | "asset" | "liability") => {
    setEditingId(null);
    setName("");
    setType(
      kind === "investment"
        ? "Mutual fund"
        : kind === "asset"
          ? "Real Estate"
          : "Credit Card",
    );
    setLiabilityKind("credit_card");
    setValue("");
    setEmi("");
    setLender("");
    setInterestRatePct("");
    setTermMonths("");
    setMinDue("");
    setDisburseToAccountId("");
    setQuantity("");
    setCostBasis("");
    setFundingAccountId("");
    setFormError(null);
    setEditor(kind);
  };

  const editBackendItem = (
    kind: "investment" | "asset" | "liability",
    item: WealthRecord | WealthLiability,
  ) => {
    setEditingId(item._id);
    setName(item.name);
    if ("assetType" in item) {
      setType(item.assetType);
      setValue(String(item.value));
      setEmi("");
    } else {
      setLiabilityKind(item.type || "credit_card");
      setType(item.liabilityType);
      setValue(String(item.balance));
      setEmi(item.emi ? String(item.emi) : "");
    }
    setFormError(null);
    setEditor(kind);
  };

  const editLocalItem = (
    kind: "investment" | "asset" | "liability",
    item: Investment | WealthAsset | Liability,
  ) => {
    setEditingId(item.id);
    setName(item.name);
    setType(item.type);
    setLiabilityKind(
      item.type.toLowerCase().includes("card") ? "credit_card" : "loan",
    );
    setValue(String("value" in item ? item.value : item.balance));
    setEmi("emi" in item && item.emi ? String(item.emi) : "");
    setFormError(null);
    setEditor(kind);
  };

  const handleSave = async () => {
    if (!editor || isMutating) return;
    if (!name.trim()) {
      setFormError("Please enter a name.");
      return;
    }
    if (!type.trim()) {
      setFormError("Please enter a type.");
      return;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) {
      setFormError("Please enter a valid non-negative amount (up to 2 decimals).");
      return;
    }
    if (
      editor === "liability" &&
      emi.trim() !== "" &&
      !/^\d+(\.\d{1,2})?$/.test(emi.trim())
    ) {
      setFormError("Please enter a valid EMI amount.");
      return;
    }

    setFormError(null);
    const parsedValue = parseMoney(value.trim());
    const parsedEmi = emi.trim() ? parseMoney(emi.trim()) : undefined;
    const parsedMinDue = minDue.trim() ? parseMoney(minDue.trim()) : undefined;
    const parsedRate = interestRatePct.trim()
      ? Number(interestRatePct.trim())
      : undefined;
    const parsedTerm = termMonths.trim()
      ? parseInt(termMonths.trim(), 10)
      : undefined;

    if (!isAuthenticated) {
      const common = {
        name: name.trim(),
        type: type.trim(),
        value: parsedValue,
        updatedAt: todayIso(),
      };
      if (editor === "investment") {
        if (editingId) updateLocalInvestment(editingId, common);
        else addLocalInvestment(common);
      } else if (editor === "asset") {
        if (editingId) updateLocalAsset(editingId, common);
        else addLocalAsset(common);
      } else {
        const existing = editingId
          ? localLiabilities.find((item) => item.id === editingId)
          : undefined;
        const liability = {
          name: common.name,
          type: common.type,
          balance: common.value,
          updatedAt: common.updatedAt,
          emi: parsedEmi,
          dueDate: existing?.dueDate,
        };
        if (editingId) updateLocalLiability(editingId, liability);
        else addLocalLiability(liability);
      }
      setEditor(null);
      setEditingId(null);
      return;
    }

    try {
      const parsedQuantity = quantity.trim()
        ? Number(quantity.trim())
        : undefined;
      const parsedCostBasis = costBasis.trim()
        ? parseMoney(costBasis.trim())
        : undefined;

      if (editor === "investment") {
        const payload = {
          name: name.trim(),
          assetType: type.trim(),
          value: parsedValue,
          ...(!editingId &&
          parsedQuantity !== undefined &&
          Number.isFinite(parsedQuantity) &&
          parsedQuantity > 0
            ? { quantity: parsedQuantity }
            : {}),
          ...(!editingId && parsedCostBasis !== undefined
            ? { costBasis: parsedCostBasis }
            : {}),
          ...(!editingId && fundingAccountId
            ? { accountId: fundingAccountId }
            : {}),
        };
        if (editingId) await editBackendInvestment(editingId, payload);
        else await addBackendInvestment(payload);
      } else if (editor === "asset") {
        const payload = {
          name: name.trim(),
          assetType: type.trim(),
          value: parsedValue,
          ...(!editingId && parsedCostBasis !== undefined
            ? { costBasis: parsedCostBasis }
            : {}),
          ...(!editingId && fundingAccountId
            ? { accountId: fundingAccountId }
            : {}),
        };
        if (editingId) await editBackendAsset(editingId, payload);
        else await addBackendAsset(payload);
      } else {
        if (editingId) {
          await editBackendLiability(editingId, {
            type: liabilityKind,
            name: name.trim(),
            liabilityType: type.trim(),
            balance: parsedValue,
            emi: parsedEmi ?? null,
            minDue: parsedMinDue ?? null,
          });
        } else {
          await addBackendLiability({
            type: liabilityKind,
            name: name.trim(),
            liabilityType: type.trim(),
            balance: parsedValue,
            ...(parsedEmi !== undefined ? { emi: parsedEmi } : {}),
            ...(parsedMinDue !== undefined ? { minDue: parsedMinDue } : {}),
            ...(lender.trim() ? { lender: lender.trim() } : {}),
            ...(parsedRate !== undefined && Number.isFinite(parsedRate)
              ? { interestRatePct: parsedRate }
              : {}),
            ...(parsedTerm !== undefined &&
            Number.isInteger(parsedTerm) &&
            parsedTerm > 0
              ? { termMonths: parsedTerm }
              : {}),
            ...(liabilityKind === "loan" && disburseToAccountId
              ? { disburseToAccountId }
              : {}),
          });
        }
      }

      toast.success(editingId ? "Updated successfully" : "Saved successfully");
      setEditor(null);
      setEditingId(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save wealth record.",
      );
    }
  };

  const confirmRemove = (
    title: string,
    message: string,
    onConfirm: () => Promise<void> | void,
  ) =>
    showConfirm({
      title,
      message,
      confirmText: "Remove",
      destructive: true,
      variant: "error",
      onConfirm: () => {
        void Promise.resolve(onConfirm()).catch((err) => {
          toast.error(
            err instanceof Error ? err.message : "Could not remove record.",
          );
        });
      },
    });

  const allocationRows = [
    { label: "Bank + UPI + cash", amount: cash, color: colors.info },
    { label: "Investments", amount: investmentTotal, color: colors.primary },
    { label: "Other assets", amount: assetTotal, color: colors.warning },
    ...(goalsSaved > 0
      ? [{ label: "Savings goals", amount: goalsSaved, color: colors.income }]
      : []),
  ];

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadData(true)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <Title title="Wealth dashboard" back fallback="/(tabs)" />

      {isAuthenticated && wealthError && !summary ? (
        <Card style={{ gap: spacing.sm }}>
          <Text style={styles.sectionHeading}>Unable to load wealth</Text>
          <Text style={styles.caption}>{wealthError}</Text>
          <Action title="Retry" onPress={() => void loadData(true)} />
        </Card>
      ) : null}

      <View style={styles.wealthHero}>
        <Text style={styles.summaryLabel}>Net worth</Text>
        <Text style={styles.wealthAmount}>
          {!authChecked || (isAuthenticated && isLoading && !summary)
            ? "—"
            : money(netWorth)}
        </Text>
        <Text style={styles.summarySub}>
          Assets {money(totalAssets)} − liabilities {money(liabilityTotal)}
        </Text>
      </View>

      <View style={styles.twoColumn}>
        <Card style={styles.metricCard}>
          <Text style={styles.summaryLabel}>Assets</Text>
          <Text style={styles.metricAmount}>{money(totalAssets)}</Text>
          <Text style={styles.caption}>Cash + investments + goals</Text>
        </Card>
        <Card style={styles.metricCard}>
          <Text style={styles.summaryLabel}>Liabilities</Text>
          <Text style={[styles.metricAmount, { color: colors.expense }]}>
            {money(liabilityTotal)}
          </Text>
          <Text style={styles.caption}>Loans + card balances</Text>
        </Card>
      </View>

      <Card>
        <Text style={styles.sectionHeading}>Asset allocation</Text>
        {allocationRows.map((item) => (
          <View key={item.label} style={{ gap: spacing.xs }}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.caption}>{money(item.amount)}</Text>
            </View>
            <Progress
              value={totalAssets ? (item.amount / totalAssets) * 100 : 0}
              color={item.color}
            />
          </View>
        ))}
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionHeading}>Assets</Text>
          <Text style={styles.caption}>Current values</Text>
        </View>
        {isAuthenticated
          ? backendAccounts.map((item) => (
              <View key={item._id} style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.billAmount}>{money(item.balance)}</Text>
              </View>
            ))
          : localAccounts.map((item) => (
              <View key={item.id} style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.billAmount}>{money(item.balance)}</Text>
              </View>
            ))}

        {isAuthenticated
          ? backendInvestments.map((item) => (
              <WealthItemRow
                key={item._id}
                name={item.name}
                subtitle={`${item.assetType} · Updated ${dateLabel(item.updatedAt)}`}
                amountText={money(item.value)}
                actionLabel="Sell"
                onAction={() =>
                  openLifecycle(
                    "sell",
                    item._id,
                    item.name,
                    item.value,
                    item.quantity,
                  )
                }
                onEdit={() => editBackendItem("investment", item)}
                onRemove={() =>
                  confirmRemove(
                    "Remove investment?",
                    "This removes the value from your wealth summary.",
                    () => removeBackendInvestment(item._id),
                  )
                }
              />
            ))
          : localInvestments.map((item) => (
              <WealthItemRow
                key={item.id}
                name={item.name}
                subtitle={`${item.type} · Manual entry · Updated ${dateLabel(item.updatedAt)}`}
                amountText={money(item.value)}
                onEdit={() => editLocalItem("investment", item)}
                onRemove={() =>
                  confirmRemove(
                    "Remove investment?",
                    "This removes the value from your wealth summary.",
                    () => removeLocalInvestment(item.id),
                  )
                }
              />
            ))}

        {isAuthenticated
          ? backendAssets.map((item) => (
              <WealthItemRow
                key={item._id}
                name={item.name}
                subtitle={`${item.assetType} · Updated ${dateLabel(item.updatedAt)}`}
                amountText={money(item.value)}
                actionLabel="Dispose"
                onAction={() =>
                  openLifecycle("dispose", item._id, item.name, item.value)
                }
                onEdit={() => editBackendItem("asset", item)}
                onRemove={() =>
                  confirmRemove(
                    "Remove asset?",
                    "This removes the value from your wealth summary.",
                    () => removeBackendAsset(item._id),
                  )
                }
              />
            ))
          : localAssets.map((item) => (
              <WealthItemRow
                key={item.id}
                name={item.name}
                subtitle={`${item.type} · Manual entry · Updated ${dateLabel(item.updatedAt)}`}
                amountText={money(item.value)}
                onEdit={() => editLocalItem("asset", item)}
                onRemove={() =>
                  confirmRemove(
                    "Remove asset?",
                    "This removes the value from your wealth summary.",
                    () => removeLocalAsset(item.id),
                  )
                }
              />
            ))}

        <Action
          title="Add investment"
          secondary
          onPress={() => open("investment")}
        />
        <Action
          title="Add other asset"
          secondary
          onPress={() => open("asset")}
        />
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionHeading}>Liabilities</Text>
          <Text style={[styles.billAmount, { color: colors.expense }]}>
            {money(liabilityTotal)}
          </Text>
        </View>
        {isAuthenticated
          ? backendLiabilities.map((item) => (
              <WealthItemRow
                key={item._id}
                name={item.name}
                subtitle={`${item.liabilityType}${item.emi ? ` · EMI ${money(item.emi)}` : ""} · Updated ${dateLabel(item.updatedAt)}`}
                amountText={money(item.balance)}
                amountColor={colors.expense}
                actionLabel="Repay"
                onAction={() =>
                  openLifecycle(
                    "repay",
                    item._id,
                    item.name,
                    item.emi ?? item.balance,
                  )
                }
                onEdit={() => editBackendItem("liability", item)}
                onRemove={() =>
                  confirmRemove(
                    "Remove liability?",
                    "This removes the balance from your wealth summary.",
                    () => removeBackendLiability(item._id),
                  )
                }
              />
            ))
          : localLiabilities.map((item) => (
              <WealthItemRow
                key={item.id}
                name={item.name}
                subtitle={`${item.type}${item.emi ? ` · EMI ${money(item.emi)}` : ""} · Updated ${dateLabel(item.updatedAt)}`}
                amountText={money(item.balance)}
                amountColor={colors.expense}
                onEdit={() => editLocalItem("liability", item)}
                onRemove={() =>
                  confirmRemove(
                    "Remove liability?",
                    "This removes the balance from your wealth summary.",
                    () => removeLocalLiability(item.id),
                  )
                }
              />
            ))}
        <Action
          title="Add liability"
          secondary
          onPress={() => open("liability")}
        />
      </Card>

      <Card>
        <Text style={styles.sectionHeading}>Net worth summary</Text>
        <EmptyState
          title={
            isAuthenticated
              ? "Live wealth sync active"
              : "Local wealth mode"
          }
          detail={
            isAuthenticated
              ? "Your net worth is calculated live from your Finora accounts, investments, assets, goals, and liabilities."
              : "Sign in to sync your investments, assets, and liabilities across devices."
          }
        />
      </Card>

      <WealthEditorSheet
        editor={editor}
        editingId={editingId}
        name={name}
        type={type}
        liabilityKind={liabilityKind}
        value={value}
        emi={emi}
        lender={lender}
        interestRatePct={interestRatePct}
        termMonths={termMonths}
        minDue={minDue}
        disburseToAccountId={disburseToAccountId}
        quantity={quantity}
        costBasis={costBasis}
        fundingAccountId={fundingAccountId}
        accounts={backendAccounts}
        hideBalance={hideBalance}
        saving={isMutating}
        errorText={formError}
        onChangeName={setName}
        onChangeType={setType}
        onChangeLiabilityKind={setLiabilityKind}
        onChangeValue={setValue}
        onChangeEmi={setEmi}
        onChangeLender={setLender}
        onChangeInterestRatePct={setInterestRatePct}
        onChangeTermMonths={setTermMonths}
        onChangeMinDue={setMinDue}
        onSelectDisburseAccount={setDisburseToAccountId}
        onChangeQuantity={setQuantity}
        onChangeCostBasis={setCostBasis}
        onSelectFundingAccount={setFundingAccountId}
        onSave={() => void handleSave()}
        onClose={() => {
          setEditor(null);
          setEditingId(null);
          setFormError(null);
        }}
      />

      <WealthLifecycleSheet
        mode={lifecycleMode}
        itemName={lifecycleTarget?.name ?? ""}
        accounts={backendAccounts}
        accountId={lifecycleAccountId}
        amount={lifecycleAmount}
        quantity={lifecycleQuantity}
        availableQuantity={lifecycleTarget?.availableQuantity}
        interest={lifecycleInterest}
        fee={lifecycleFee}
        note={lifecycleNote}
        saving={isMutating}
        errorText={lifecycleError}
        onSelectAccount={setLifecycleAccountId}
        onChangeAmount={setLifecycleAmount}
        onChangeQuantity={setLifecycleQuantity}
        onChangeInterest={setLifecycleInterest}
        onChangeFee={setLifecycleFee}
        onChangeNote={setLifecycleNote}
        onSubmit={() => void handleLifecycleSubmit()}
        onClose={() => {
          setLifecycleMode(null);
          setLifecycleTarget(null);
          setLifecycleError(null);
        }}
      />
    </Screen>
  );
}
